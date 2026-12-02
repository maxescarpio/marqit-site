// draft-insights
// Supabase Edge Function: drafts the 5 "Marqit+" bullet points (historical data + odds) for
// each posted daily question that doesn't have a researched draft yet.
//
// EVERY question always has a live History & lean row: the database creates a 'baseline' row (Marqit's own past
// results) the moment a question exists. This function upgrades baseline rows with a researched draft and
// publishes it right away, and gives older rows with only a baseline lean a real lean reasoned from their bullets.
// It runs hourly. Questions whose row is already researched are skipped, so it is safe to run as often as you like.
//
// Runs for today's and the next two days' questions (US Eastern), so insights are ready before the
// questions go live AND a lopsided question can be changed before anyone can answer it.
//
// HOUSE RULE: a question whose lean is under 25% or over 75% (LOPSIDED) is not a real question -- there is
// nothing left to predict. Those are flagged to the admin by push and in admin.html so the question can be
// rewritten or its line moved BEFORE it goes live.
//
// ORDER OF ATTACK: sports questions are first written by plain code from saved ESPN results (sports-draft function, no AI, $0).
// If that can't handle the question, Gemini writes it from the saved ESPN data without web search, then with Google Search.
// Pop culture and news go straight to Gemini with Google Search. There is NO Anthropic/Claude backup (removed to avoid paid calls).
//
// SECRETS: GEMINI_API_KEY. SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are automatic.
// AUTH: call with the SUPABASE_SERVICE_ROLE_KEY as the bearer token.
// ADMIN CALLS: the admin page calls this right after a question is added or edited ({"question_id": "<uuid>"}, optionally "replace": true)
// with the admin's own sign-in token, so the lean shows up BEFORE the question is scheduled. Admin calls get the lean back in
// the response and do not send push notifications (the admin is looking at the page).
// TESTING: pass {"test_date": "YYYY-MM-DD"} for one date, or {"question_id": "<uuid>"} for one question.

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.4';

const ADMIN_EMAIL = 'maxescarpio3@gmail.com';
const MAX_PER_RUN = 6;
const BULLET_COUNT = 5;
const LOPSIDED_HIGH = 75; // house rule: allowed lean is 25-75. Under 25 or over 75 = too favored to one side
const LOPSIDED_LOW = 25;
const MAX_BULLET_CHARS = 240;

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS'
};

const CATEGORY_LABELS: Record<string, string> = {
  sports: 'Sports',
  pop_culture: 'Pop culture',
  news: 'News'
};

function dateStringET(offsetDays = 0): string {
  const d = new Date(Date.now() + offsetDays * 24 * 3600 * 1000);
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York', year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
}

// Finds the last JSON object in the reply that satisfies `accept`, even if Claude wrote
// some sentences before it.
function extractJson(text: string, accept: (o: any) => boolean): any | null {
  const candidates: string[] = [];
  let depth = 0;
  let start = -1;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (ch === '{') {
      if (depth === 0) start = i;
      depth++;
    } else if (ch === '}') {
      if (depth > 0) depth--;
      if (depth === 0 && start >= 0) {
        candidates.push(text.slice(start, i + 1));
        start = -1;
      }
    }
  }
  for (let i = candidates.length - 1; i >= 0; i--) {
    try {
      const o = JSON.parse(candidates[i]);
      if (o && accept(o)) return o;
    } catch (_) { /* keep looking */ }
  }
  return null;
}

// Last problem seen talking to the API, reported back in the response so failures are visible.
let lastError = '';
let geminiErr = '';
// HARD DAILY CAP on SUCCESSFUL Gemini calls (counted in the database, US Eastern day; failed calls are refunded because they cost nothing). Search calls are the expensive ones.
let budget: any = null;
const SEARCH_CAP = 6;
const PLAIN_CAP = 30;

// Free Gemini key first (with Google Search unless useSearch is false), Claude as the backup. A model that is busy (429/503) or missing
// just moves on to the next one.
const GEMINI_MODELS = ['gemini-flash-latest', 'gemini-flash-lite-latest'];
async function callGemini(system: string, userMsg: string, deadline: number, useSearch = true): Promise<string | null> {
  const gKey = Deno.env.get('GEMINI_API_KEY');
  if (!gKey) { geminiErr = 'GEMINI_API_KEY not set'; return null; }
  for (const model of GEMINI_MODELS) {
    const remaining = Math.min(deadline - Date.now(), 50000);
    if (remaining < 8000) return null;
    if (budget) {
      const { data: okc } = await budget.rpc('ai_take_call', { p_kind: useSearch ? 'search' : 'plain', p_cap: useSearch ? SEARCH_CAP : PLAIN_CAP });
      if (!okc) { geminiErr += ' | daily AI cap reached'; lastError = 'daily AI cap reached'; return null; }
    }
    const refund = async () => { if (budget) { try { await budget.rpc('ai_refund_call', { p_kind: useSearch ? 'search' : 'plain' }); } catch (_) { /* ignore */ } } };
    try {
      const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
        method: 'POST',
        headers: { 'x-goog-api-key': gKey, 'content-type': 'application/json' },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: system }] },
          contents: [{ role: 'user', parts: [{ text: userMsg }] }],
          ...(useSearch ? { tools: [{ google_search: {} }] } : {}),
          generationConfig: { maxOutputTokens: 8192, temperature: 0.4 }
        }),
        signal: AbortSignal.timeout(remaining)
      });
      if (!res.ok) { await refund(); const t = (await res.text()).replace(/\s+/g, ' ').slice(0, 160); geminiErr += ' | ' + model + ' ' + res.status + ' ' + t; lastError = 'Gemini ' + model + ' ' + res.status; continue; }
      const out = await res.json();
      const text = (out.candidates?.[0]?.content?.parts || []).map((p: any) => p.text || '').join('');
      if (!text) { await refund(); geminiErr += ' | ' + model + ' empty'; lastError = 'Gemini ' + model + ' empty reply'; continue; }
      return text;
    } catch (e) { await refund(); geminiErr += ' | ' + model + ' ' + String(e).slice(0, 60); lastError = 'Gemini ' + model + ' failed: ' + String(e).slice(0, 120); }
  }
  return null;
}

// House rule: no betting lines, odds, spreads or prop lines in a bullet (checked in code, not just asked for).
const BETTING_RE = /\b(odds|moneyline|spread|over\/under|over-under|sportsbook|sportsbooks|prop line|point spread|polymarket|kalshi|betting|favorites? by|implied probability)\b|[(\s][-+]\d{3}\b/i;

async function callClaude(_apiKey: string | undefined, system: string, userMsg: string, deadline: number): Promise<string | null> {
  return await callGemini(system, userMsg, deadline);
}

const SYSTEM_PROMPT = `You write the "Marqit+" insight panel for Marqit, a free daily prediction game where players call a YES/NO question before it locks. Each question gets exactly ${BULLET_COUNT} short bullet points and a lean. The panel exists to help a player reason their way to an answer.

THE TEST FOR EVERY BULLET
A player could already find the obvious facts in 30 seconds on Google, so those are worthless here. Before keeping a bullet, ask: does it contain an insight the player would not have found in a quick search, AND does it say how it pushes the answer toward YES or NO? If not, replace it.

BANNED (never use these as bullets)
- Win-loss records, standings, "both teams are 6-1", seeds, rankings with no insight attached.
- Series history, "they last met on...", all-time head-to-head records, "last time they played", old scores.
- Season averages stated on their own, bio facts, awards, "he is a veteran", anything a Wikipedia page would say.
- Anything that only restates the question, or a bullet with no stated implication for the outcome.

WHAT GOOD BULLETS LOOK LIKE
- Threshold math: what the player/team has to do versus what they normally do ("needs ~33 attempts to reach 230 yards at 7.1 per attempt, but has averaged 20").
- Distribution and hit rate: how often something has cleared this exact line in a stated sample, and how volatile it is.
- Matchup splits: how the opponent does against this exact type of player, play or situation (yards allowed to the position, pressure rate, defensive efficiency ranks), not generic team ranks.
- Game-script and usage logic: how the likely flow of the event changes volume or probability.
- Current-state swing factors: injuries, lineup or role changes, rest, weather, venue, schedule spot, with the numeric effect where known.
- For non-sports: the actual chart/ratings/earnings numbers today versus the threshold, the gap, and how fast it has been moving; base rates for this kind of event; panel or forecast-model views.
- Each bullet ends up answering "so what?" in plain words (this raises the chance / this makes it hard). Do not just list data.

HARD RULES
- If the message contains a VERIFIED DATA block (Marqit's saved ESPN results), those numbers are verified: use them without searching, and derive from them (margins, rest days, home/away splits, recent form) with a stated implication. Still never use records or standings alone as a bullet.
- Use web search. Every number must come from a source you actually found or from the VERIFIED DATA block. NEVER invent or estimate a statistic. If you cannot verify something, use a different verified fact instead. Arithmetic on verified numbers is allowed and encouraged (state it plainly).
- Give the time frame and sample size ("last 8 games", "this season", "Nov 7 chart").
- NEVER cite betting lines, sportsbook odds, spreads, over/under numbers, player prop lines, or prediction-market prices. Historical data, base rates, usage, matchup data and published statistical models are fine. Say "as of <date>" for anything that moves.
- Mix the angles; do not give five bullets of the same type. Include at least one bullet that argues against the way the other four lean.
- Each bullet is one or two plain sentences, ${MAX_BULLET_CHARS} characters or fewer, no emojis, no markdown, no citations or links inside the text.
- Be neutral. Do not tell the player which way to pick.
- Do not state the final result even if known; if the outcome is already public, say so in your JSON instead (see below).

THE LEAN (REQUIRED)
Every question must get a lean. lean_yes_pct is a whole number 1-99 for the chance the answer is YES. Build it from the data: a historical hit rate over a stated sample, a published statistical model, or your own estimate reasoned from the numbers in your bullets. Never use betting lines or prediction markets. lean_basis is one plain sentence of at most 200 characters saying what it rests on. If it is your own estimate from the bullet data, begin it with "Marqit estimate:" and name the one or two numbers that drive it. When evidence is thin, move toward a sensible base rate rather than refusing. Never return null for the lean. Make sure the lean agrees with the direction your bullets point.

OUTPUT
Reply with ONE JSON object and nothing after it:
{"bullets": ["...", "...", "...", "...", "..."], "lean_yes_pct": 62, "lean_basis": "..."}
Exactly ${BULLET_COUNT} strings. Only if you cannot find enough verifiable facts, or the outcome is already public, reply instead with {"skip": "<short reason>"}.`;

// Sports questions that have saved ESPN data are written from that data alone: no web search, so it stays inside Gemini's free limits.
const DATA_PROMPT = `You write the "Marqit+" insight panel for one Marqit YES/NO sports question. You have NO web access. Use ONLY the numbers in the VERIFIED DATA block. NEVER invent a statistic, and never state a player's own averages, minutes or usage because you do not have them.

Write exactly ${BULLET_COUNT} bullets, each one or two plain sentences of ${MAX_BULLET_CHARS} characters or fewer, no emojis, no markdown. Each bullet uses one real number from the data (last-10 scoring and points allowed, margin, home or away split, days of rest, a specific recent score), says what it means for this question, and ends with "This helps YES." or "This hurts YES." (or "This helps YES slightly."). Mix angles: opponent defense or offense, game-script and blowout risk, rest, recent form with an implication, and at least one bullet against the others. Arithmetic on the numbers is allowed (for example the average of the last five scores allowed). Never use bare records or standings as a bullet, never mention head-to-head history, and never use betting lines, odds, spreads or prediction markets. Be neutral.

Then give lean_yes_pct (whole number 1-99, chance of YES) and lean_basis (one sentence, 200 characters or fewer, starting with "Marqit estimate:" and naming the one or two numbers that drive it). Keep the lean consistent with the bullets and between 25 and 75 unless the data is overwhelming.

Example for "Will Nikola Jokic score over 30 points against the Philadelphia 76ers on Wednesday?":
{"bullets": ["Philadelphia is 8-2 in its last 10 with a +2.0 margin, so this should be competitive rather than a blowout, which keeps Jokic on the floor for full minutes. This helps YES.", "Philadelphia allows 115.1 a game over its last 10 but held Indiana to 87 and Memphis to 97 in two of its last five wins. It can squeeze a game. This hurts YES.", "Philadelphia gave up 131 at Houston and 128 to Portland in its two losses of the last five. When its defense breaks, big scoring nights follow. This helps YES.", "Philadelphia played last night (Dec 1), so its defenders are on one day of rest. That is a small edge for a high-usage scorer. This helps YES slightly.", "30 is a high bar for one game, and Philadelphia allows 109.4 a game over its last five, which leaves less room for a big night. This hurts YES."], "lean_yes_pct": 38, "lean_basis": "Marqit estimate: 30 points is a high bar and Philadelphia allows 109.4 over its last five, though it gave up 131 and 128 in its two losses."}

Reply with ONE JSON object and nothing after it, in that shape. If the data is not enough for this question, reply {"skip": "<short reason>"}.`;

async function draftInsights(
  apiKey: string | undefined,
  q: { question_text: string; category: string; question_date: string; resolution_criteria: string | null; lock_time: string | null },
  deadline: number,
  ctx: string = ''
): Promise<{ bullets?: string[]; lean_yes_pct?: number | null; lean_basis?: string | null; skip?: string } | null> {
  const userMsg =
    `Question: ${q.question_text}\n` +
    `Category: ${CATEGORY_LABELS[q.category] || q.category}\n` +
    `Question date: ${q.question_date}\n` +
    (q.lock_time ? `Locks at: ${q.lock_time}\n` : '') +
    (q.resolution_criteria ? `How it resolves: ${q.resolution_criteria}\n` : '') +
    (ctx ? `\nVERIFIED DATA (from Marqit's saved ESPN results):\n${ctx}\n\n` : '') +
    `Today's date (US Eastern): ${dateStringET(0)}\n\nWrite the ${BULLET_COUNT} Marqit+ bullet points.`;

  for (let attempt = 1; attempt <= 2; attempt++) {
    // Attempt 1 with saved ESPN data: data-only Gemini (free). Attempt 2 (or no data): the normal search-backed writer.
    const dataOnly = !!ctx && attempt === 1;
    const text = dataOnly ? await callGemini(DATA_PROMPT, userMsg, deadline, false) : await callClaude(apiKey, SYSTEM_PROMPT, userMsg, deadline);
    if (!text) continue;
    const obj = extractJson(text, (o) => Array.isArray(o.bullets) || typeof o.skip === 'string');
    if (!obj) continue;
    if (typeof obj.skip === 'string' && !Array.isArray(obj.bullets)) { if (dataOnly) continue; return { skip: obj.skip }; }
    const bullets = (obj.bullets as unknown[])
      .map((b) => (typeof b === 'string' ? b.replace(/<\/?cite[^>]*>/g, '').trim() : ''))
      .filter((b) => b.length > 0);
    if (bullets.some((b) => BETTING_RE.test(b))) { console.error(`Attempt ${attempt}: a bullet cited betting lines`); lastError = 'a bullet cited betting lines'; continue; }
    if (bullets.length === BULLET_COUNT && bullets.every((b) => b.length <= MAX_BULLET_CHARS + 40)) {
      const pct = Number(obj.lean_yes_pct);
      const basis = typeof obj.lean_basis === 'string' ? obj.lean_basis.replace(/<\/?cite[^>]*>/g, '').trim() : '';
      const ok = Number.isInteger(pct) && pct >= 1 && pct <= 99 && basis.length > 0 && basis.length <= 220;
      if (!ok) { console.error(`Attempt ${attempt}: missing or invalid lean`); continue; }
      return { bullets, lean_yes_pct: pct, lean_basis: basis };
    }
    console.error(`Attempt ${attempt}: got ${bullets.length} bullets or one was too long`);
  }
  return null;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: CORS_HEADERS });
  }

  const authHeader = req.headers.get('Authorization') || '';
  const token = authHeader.replace('Bearer ', '');

  const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

  const admin = createClient(supabaseUrl, serviceRoleKey);
  budget = admin;
  let byAdminUser = false;
  if (token !== serviceRoleKey) {
    // Not the service key: allow the signed-in admin only.
    let ok = false;
    if (token) {
      try {
        const { data: callerRes } = await admin.auth.getUser(token);
        ok = callerRes?.user?.email === ADMIN_EMAIL;
      } catch (_) { ok = false; }
    }
    if (!ok) {
      return new Response(JSON.stringify({ error: 'Unauthorized.' }), { status: 401, headers: CORS_HEADERS });
    }
    byAdminUser = true;
  }
  if (!Deno.env.get('GEMINI_API_KEY')) {
    return new Response(JSON.stringify({ error: 'GEMINI_API_KEY secret is not set.' }), { status: 500, headers: CORS_HEADERS });
  }
  const startedAt = Date.now();
  const deadline = startedAt + 125000;

  try {
    const body = await req.json().catch(() => ({}));
    if (byAdminUser && !(typeof body.question_id === 'string' && /^[0-9a-f-]{36}$/i.test(body.question_id))) {
      return new Response(JSON.stringify({ error: 'Admin calls must name one question_id.' }), { status: 400, headers: CORS_HEADERS });
    }

    // Which questions to cover.
    let query = admin
      .from('daily_questions')
      .select('id, question_text, category, question_date, resolution_criteria, lock_time')
      .eq('voided', false)
      .eq('resolved', false);
    if (typeof body.question_id === 'string' && /^[0-9a-f-]{36}$/i.test(body.question_id)) {
      query = query.eq('id', body.question_id);
    } else if (typeof body.test_date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(body.test_date)) {
      query = query.eq('question_date', body.test_date);
    } else {
      query = query.in('question_date', [dateStringET(0), dateStringET(1), dateStringET(2)]);
    }
    const { data: questions, error: qErr } = await query.order('question_date', { ascending: true }).order('slot', { ascending: true });
    if (qErr) throw qErr;

    const ids = (questions || []).map((q: any) => q.id);
    if (!ids.length) {
      return new Response(JSON.stringify({ drafted: 0, note: 'No open questions to cover.' }), { status: 200, headers: CORS_HEADERS });
    }

    // {"replace": true} with a question_id or test_date throws away the existing draft and writes a new one.
    if (body.replace === true && (body.question_id || body.test_date)) {
      // Keep the live row on screen (History & lean must never disappear); mark it baseline so it gets redrafted.
      await admin.from('question_insights').update({ source: 'baseline' }).in('question_id', ids);
    }
    const { data: existing } = await admin.from('question_insights').select('question_id, source, lean_basis, bullets').in('question_id', ids);
    const rows = (existing || []) as any[];
    // A question needs a researched draft when it has no row or only a baseline row (baseline = Marqit's own past results).
    const have = new Set(rows.filter((r) => r.source !== 'baseline').map((r) => r.question_id));
    const hadBaseline = new Set(rows.filter((r) => r.source === 'baseline').map((r) => r.question_id));
    const todo = (questions || []).filter((q: any) => !have.has(q.id)).slice(0, MAX_PER_RUN);
    if (!todo.length) {
      return new Response(JSON.stringify({ drafted: 0, note: 'Every open question already has insights.' }), { status: 200, headers: CORS_HEADERS });
    }
    const leansUpgraded = 0;

    // Saved ESPN results for the teams in each question (failure-safe: no data just means web search only).
    const ctxById: Record<string, string> = {};
    await Promise.all(todo.map(async (q: any) => {
      try {
        const { data } = await admin.rpc('sports_context', { p_question_id: q.id });
        if (typeof data === 'string' && data.trim()) ctxById[q.id] = data.trim().slice(0, 3000);
      } catch (_) { /* ignore */ }
    }));
    // Sports first: the code writer (saved ESPN data, no AI, $0). Whatever it can't do goes to Gemini.
    const settled = await Promise.allSettled(todo.map(async (q: any): Promise<any> => {
      if (q.category === 'sports') {
        try {
          const res = await fetch(`${supabaseUrl}/functions/v1/sports-draft`, {
            method: 'POST',
            headers: { Authorization: `Bearer ${serviceRoleKey}`, 'Content-Type': 'application/json' },
            body: JSON.stringify({ question_id: q.id }),
            signal: AbortSignal.timeout(30000)
          });
          const o = await res.json();
          if (o && Array.isArray(o.bullets) && o.bullets.length === BULLET_COUNT && Number.isInteger(o.lean_yes_pct) && o.lean_basis) {
            return { bullets: o.bullets, lean_yes_pct: o.lean_yes_pct, lean_basis: o.lean_basis };
          }
        } catch (_) { /* fall through to Gemini */ }
      }
      return await draftInsights(undefined, q, deadline, ctxById[q.id] || '');
    }));

    let drafted = 0;
    const details: any[] = [];
    for (let i = 0; i < todo.length; i++) {
      const q = todo[i];
      const r = settled[i];
      const result = r.status === 'fulfilled' ? r.value : null;
      if (!result || !result.bullets) {
        details.push({ question_id: q.id, drafted: false, reason: result && result.skip ? result.skip : ('no usable draft' + (lastError ? ' (' + lastError + ')' : '') + (geminiErr ? ' [gemini:' + geminiErr.slice(0, 400) + ']' : '')) });
        continue;
      }
      // Upgrading a baseline row publishes immediately (a panel is already live for it); a brand-new row waits for review.
      const { error: insErr } = await admin.from('question_insights').upsert({
        question_id: q.id,
        bullets: result.bullets,
        lean_yes_pct: result.lean_yes_pct ?? null,
        lean_basis: result.lean_basis ?? null,
        status: hadBaseline.has(q.id) ? 'approved' : 'pending',
        source: 'claude',
        reviewed_at: hadBaseline.has(q.id) ? new Date().toISOString() : null
      }, { onConflict: 'question_id' });
      if (insErr) {
        console.error('Insert error', q.id, insErr.message);
        details.push({ question_id: q.id, drafted: false, reason: insErr.message });
      } else {
        drafted++;
        details.push({ question_id: q.id, drafted: true, lean_yes_pct: result.lean_yes_pct ?? null, lean_basis: result.lean_basis ?? null, lopsided: typeof result.lean_yes_pct === 'number' && (result.lean_yes_pct > LOPSIDED_HIGH || result.lean_yes_pct < LOPSIDED_LOW) });
      }
    }

    if (drafted > 0 && !byAdminUser) {
      try {
        const { data: adminUserId } = await admin.rpc('get_admin_user_id');
        if (adminUserId) {
          // Lopsided questions get their own, louder push: change the question before it goes live.
          const lopsided: string[] = [];
          for (let i = 0; i < todo.length; i++) {
            const r = settled[i];
            const res = r.status === 'fulfilled' ? r.value : null;
            const pct = res && typeof res.lean_yes_pct === 'number' ? res.lean_yes_pct : null;
            if (pct !== null && (pct > LOPSIDED_HIGH || pct < LOPSIDED_LOW)) {
              const t = String(todo[i].question_text || '');
              lopsided.push(`${todo[i].question_date}: ${t.length > 70 ? t.slice(0, 67) + '...' : t} (${pct >= 50 ? pct + '% YES' : (100 - pct) + '% NO'})`);
            }
          }
          if (lopsided.length) {
            await fetch(`${supabaseUrl}/functions/v1/send-push`, {
              method: 'POST',
              headers: { Authorization: `Bearer ${serviceRoleKey}`, 'Content-Type': 'application/json' },
              body: JSON.stringify({
                user_id: adminUserId,
                title: lopsided.length === 1 ? 'A question is lopsided. Change it before it goes live' : `${lopsided.length} questions are lopsided. Change them before they go live`,
                body: lopsided.join(' | '),
                url: 'https://playmarqit.com/admin.html',
                tag: 'lopsided-question'
              })
            });
          }
          await fetch(`${supabaseUrl}/functions/v1/send-push`, {
            method: 'POST',
            headers: { Authorization: `Bearer ${serviceRoleKey}`, 'Content-Type': 'application/json' },
            body: JSON.stringify({
              user_id: adminUserId,
              title: `${drafted} researched History & lean set${drafted > 1 ? 's' : ''} drafted`,
              body: 'Upgrades to a baseline are already live. Tap to review or edit.',
              url: 'https://playmarqit.com/admin.html'
            })
          });
        }
      } catch (e) {
        console.error('send-push call failed', e);
      }
    }

    return new Response(JSON.stringify({ drafted, leans_upgraded: leansUpgraded, seconds: Math.round((Date.now() - startedAt) / 1000), details }), { status: 200, headers: CORS_HEADERS });
  } catch (e) {
    return new Response(JSON.stringify({ error: String(e) }), { status: 500, headers: CORS_HEADERS });
  }
});
