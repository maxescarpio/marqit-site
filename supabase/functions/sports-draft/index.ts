// sports-draft
// Writes the History & lean for a SPORTS question with plain code (no AI, $0) from Marqit's saved ESPN results
// (sports_games) and, for NBA player questions, the player's ESPN game log.
// Handles: "Will X defeat Y" (NBA/NFL/NHL/MLB teams) and NBA/NFL player stat lines (points, assists, rebounds, yards, touchdowns...).
// Anything else returns {skip} and draft-insights falls back to Gemini.
// AUTH: service role key only. Body: {question_id, debug?}.
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.4';

const HDR = { 'user-agent': 'curl/8.5.0', accept: 'application/json' };
const JSONH = { 'content-type': 'application/json' };
const LG: Record<string, { hfa: number; sigma: number }> = {
  nba: { hfa: 2.5, sigma: 12 }, nfl: { hfa: 2, sigma: 13.5 }, nhl: { hfa: 0.2, sigma: 2.3 }, mlb: { hfa: 0.3, sigma: 4.2 }
};

function erf(x: number): number {
  const s = x < 0 ? -1 : 1; x = Math.abs(x);
  const t = 1 / (1 + 0.3275911 * x);
  const y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x);
  return s * y;
}
const cdf = (z: number) => 0.5 * (1 + erf(z / Math.SQRT2));
const f1 = (n: number) => n.toFixed(1);
const sg = (n: number) => (n >= 0 ? '+' : '') + n.toFixed(1);
const days = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / 86400000);
const etDate = (iso: string) => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(iso));
const clampPct = (p: number, lo = 22, hi = 78) => Math.max(lo, Math.min(hi, Math.round(p * 100)));
function dir(v: number, thr: number): string { return v >= thr ? 'This helps YES.' : v <= -thr ? 'This hurts YES.' : 'This is neutral.'; }

async function teamForm(admin: any, league: string, id: string, qd: string) {
  const { data } = await admin.from('sports_games')
    .select('game_date,home_id,away_id,home_score,away_score,home_short,away_short')
    .eq('league', league).or(`home_id.eq.${id},away_id.eq.${id}`).lt('game_date', qd).eq('completed', true)
    .not('home_score', 'is', null).not('away_score', 'is', null).order('game_date', { ascending: false }).limit(10);
  const g = ((data || []) as any[]).map((r) => {
    const home = r.home_id === id;
    return { date: r.game_date as string, home, pf: Number(home ? r.home_score : r.away_score), pa: Number(home ? r.away_score : r.home_score), short: String(home ? r.home_short : r.away_short || ''), opp: String(home ? r.away_short : r.home_short) };
  });
  if (!g.length) return null;
  const n = g.length, avg = (f: (x: any) => number, a = g) => a.reduce((s, x) => s + f(x), 0) / a.length;
  const g5 = g.slice(0, 5);
  const hg = g.filter((x) => x.home), ag = g.filter((x) => !x.home);
  return {
    n, short: g[0].short, scored: avg((x) => x.pf), allowed: avg((x) => x.pa), margin: avg((x) => x.pf - x.pa),
    margin5: avg((x) => x.pf - x.pa, g5), rest: days(g[0].date, qd),
    hw: hg.filter((x) => x.pf > x.pa).length, hn: hg.length, aw: ag.filter((x) => x.pf > x.pa).length, an: ag.length,
    m5min: Math.min(...g5.map((x) => x.pf - x.pa)), m5max: Math.max(...g5.map((x) => x.pf - x.pa))
  };
}

// The scheduled game on (or next to) the question date between these team ids.
async function findGame(admin: any, league: string, ids: string[], qd: string) {
  const lo = new Date(Date.parse(qd) - 86400000).toISOString().slice(0, 10), hi = new Date(Date.parse(qd) + 86400000).toISOString().slice(0, 10);
  const { data } = await admin.from('sports_games').select('game_date,home_id,away_id,home_short,away_short').eq('league', league).gte('game_date', lo).lte('game_date', hi).in('home_id', ids).in('away_id', ids);
  const rows = (data || []) as any[];
  return rows.find((r) => r.game_date === qd) || rows[0] || null;
}

async function leagueAllowed(admin: any, league: string, qd: string): Promise<number | null> {
  const from = new Date(Date.parse(qd) - 30 * 86400000).toISOString().slice(0, 10);
  const { data } = await admin.from('sports_games').select('home_score,away_score').eq('league', league).eq('completed', true).gte('game_date', from).lt('game_date', qd).not('home_score', 'is', null).limit(400);
  const r = (data || []) as any[];
  if (r.length < 20) return null;
  return r.reduce((s, x) => s + Number(x.home_score) + Number(x.away_score), 0) / (2 * r.length);
}

// Teams named in the question, accepted only when the full name, the city or "the <nickname>" appears (keeps college teams out).
function accepted(qt: string, t: any): boolean {
  const lq = qt.toLowerCase(), name = String(t.name).toLowerCase(), parts = name.split(' ');
  const city = parts.slice(0, -1).join(' '), nick = parts[parts.length - 1];
  return lq.includes(name) || (city.length > 2 && lq.includes(city)) || lq.includes('the ' + nick);
}
function textPos(qt: string, name: string): number {
  const lq = qt.toLowerCase(), p = name.toLowerCase().split(' ');
  const c = [lq.indexOf(name.toLowerCase()), lq.indexOf(p.slice(0, -1).join(' ')), lq.indexOf(p[p.length - 1])].filter((i) => i >= 0);
  return c.length ? Math.min(...c) : 9999;
}

async function teamWin(admin: any, qt: string, qd: string, teams: any[]) {
  const league = teams[0].league;
  if (!LG[league]) return { skip: 'league not supported' };
  const ord = teams.slice(0, 2).sort((a, b) => textPos(qt, a.name) - textPos(qt, b.name));
  const [S, O] = ord;
  const [fs, fo] = await Promise.all([teamForm(admin, league, S.team_id, qd), teamForm(admin, league, O.team_id, qd)]);
  if (!fs || !fo || fs.n < 5 || fo.n < 5) return { skip: 'not enough games' };
  const nS = fs.short || S.name, nO = fo.short || O.name;
  const thr = LG[league].sigma * 0.1;
  const expS = (fs.scored + fo.allowed) / 2, expO = (fo.scored + fs.allowed) / 2;
  const game = await findGame(admin, league, [S.team_id, O.team_id], qd);
  const sHome = game ? game.home_id === S.team_id : null;
  const hfa = sHome === null ? 0 : sHome ? LG[league].hfa : -LG[league].hfa;
  const pred = expS - expO + hfa;
  const cand: string[] = [];
  cand.push(`Over their last ${fs.n} games the ${nS} average a ${sg(fs.margin)} scoring margin and the ${nO} a ${sg(fo.margin)}. ${dir(fs.margin - fo.margin, thr)}`);
  cand.push(`The ${nS} score ${f1(fs.scored)} and allow ${f1(fs.allowed)} a game; the ${nO} score ${f1(fo.scored)} and allow ${f1(fo.allowed)}. Blending each offense with the other defense points to about ${f1(expS)} to ${f1(expO)}. ${dir(expS - expO, thr)}`);
  if (sHome !== null) {
    if (sHome && fs.hn >= 2) cand.push(`The ${nS} are ${fs.hw}-${fs.hn - fs.hw} at home in their last ${fs.n} and this game is at home. ${dir(fs.hw / fs.hn - 0.5, 0.1)}`);
    else if (!sHome && fs.an >= 2) cand.push(`The ${nS} are ${fs.aw}-${fs.an - fs.aw} on the road in their last ${fs.n} and this game is away. ${dir(fs.aw / fs.an - 0.5, 0.1)}`);
    else cand.push(`The ${nS} are ${sHome ? 'at home' : 'on the road'} for this game, where the home side has a built-in edge worth roughly ${f1(LG[league].hfa)} points. ${sHome ? 'This helps YES slightly.' : 'This hurts YES slightly.'}`);
  }
  cand.push(`The ${nS} have had ${fs.rest} day${fs.rest === 1 ? '' : 's'} since their last game and the ${nO} ${fo.rest}. ${dir(fs.rest - fo.rest >= 2 ? 1 : fo.rest - fs.rest >= 2 ? -1 : 0, 1)}`);
  cand.push(`Over their last 5, the ${nS} have a ${sg(fs.margin5)} margin and the ${nO} ${sg(fo.margin5)}. ${dir(fs.margin5 - fo.margin5, thr)}`);
  cand.push(`The ${nS} margins in their last 5 ranged from ${sg(fs.m5min)} to ${sg(fs.m5max)}, so results swing a lot game to game. This keeps the call closer to a toss-up.`);
  const bullets = cand.slice(0, 5);
  const p = 0.5 + 0.8 * (cdf(pred / LG[league].sigma) - 0.5);
  const basis = `Marqit estimate: blended scoring puts the ${nS} at ${f1(expS)} to ${f1(expO)} for the ${nO}${sHome === null ? '' : sHome ? ', with home edge' : ', on the road'}.`.slice(0, 200);
  return { bullets, lean_yes_pct: clampPct(p), lean_basis: basis, kind: 'team' };
}

type Stat = { cols: string[]; label: string; vol?: string; td?: boolean };
const NBA_STATS: { re: RegExp; stat: Stat }[] = [
  { re: /\bpoints?\b/i, stat: { cols: ['points'], label: 'points' } },
  { re: /\bassists?\b/i, stat: { cols: ['assists'], label: 'assists' } },
  { re: /\brebounds?\b/i, stat: { cols: ['totalRebounds'], label: 'rebounds' } },
  { re: /\b(3-pointers?|three-pointers?|threes)\b/i, stat: { cols: ['threePointFieldGoalsMade-threePointFieldGoalsAttempted'], label: 'threes' } },
  { re: /\bsteals?\b/i, stat: { cols: ['steals'], label: 'steals' } },
  { re: /\bblocks?\b/i, stat: { cols: ['blocks'], label: 'blocks' } }
];
function nflStat(qt: string): Stat | null {
  if (/touchdown passes|passing touchdowns|touchdown pass/i.test(qt)) return { cols: ['passingTouchdowns'], label: 'touchdown passes', vol: 'passingAttempts' };
  if (/passing yards|throw for|throws for|\bthrow\b.*\byards\b/i.test(qt)) return { cols: ['passingYards'], label: 'passing yards', vol: 'passingAttempts' };
  if (/rushing yards|rush for|\brush\b.*\byards\b/i.test(qt)) return { cols: ['rushingYards'], label: 'rushing yards', vol: 'rushingAttempts' };
  if (/receiving yards|catch for|\bcatch\b.*\byards\b|receptions? for/i.test(qt)) return { cols: ['receivingYards'], label: 'receiving yards', vol: 'receivingTargets' };
  if (/\breceptions?\b|\bcatches\b/i.test(qt)) return { cols: ['receptions'], label: 'receptions', vol: 'receivingTargets' };
  if (/touchdown/i.test(qt)) return { cols: ['receivingTouchdowns', 'rushingTouchdowns'], label: 'touchdowns', vol: 'receivingTargets', td: true };
  return null;
}

async function player(admin: any, qt: string, qd: string, teams: any[]) {
  const lg = teams[0].league as string;
  if (lg !== 'nba' && lg !== 'nfl') return { skip: 'league not supported for players' };
  if (/\bcombine/i.test(qt)) return { skip: 'combined players' };
  const m = qt.match(/^Will\s+([A-Z][\p{L}'.\-]+(?:\s+[A-Z][\p{L}'.\-]+){1,3}?)\s+(?:score|record|have|get|tally|post|notch|make|hit|reach|dish|grab|throw|rush|catch|run|pass|total|finish)\b/u);
  if (!m) return { skip: 'no player name' };
  const pname = m[1];
  const nfl = lg === 'nfl';
  const st: Stat | null = nfl ? nflStat(qt) : (NBA_STATS.find((x) => x.re.test(qt))?.stat || null);
  if (!st) return { skip: 'stat not supported' };
  let need: number | null = null;
  const mo = qt.match(/over\s+(\d+(?:\.\d+)?)/i), mp = qt.match(/(\d+)\+/), ml = qt.match(/at least\s+(\d+)/i);
  if (mo) { const x = Number(mo[1]); need = Number.isInteger(x) ? x + 1 : Math.ceil(x); } else if (mp) need = Number(mp[1]); else if (ml) need = Number(ml[1]);
  else if (st.td && /\ba touchdown\b/i.test(qt)) need = 1;
  if (need === null) return { skip: 'no line' };
  const opp = teams[0];
  let ownId: string | null = null;
  {
    const lo = new Date(Date.parse(qd) - 86400000).toISOString().slice(0, 10), hi = new Date(Date.parse(qd) + 86400000).toISOString().slice(0, 10);
    const { data } = await admin.from('sports_games').select('game_date,home_id,away_id').eq('league', lg).gte('game_date', lo).lte('game_date', hi).or(`home_id.eq.${opp.team_id},away_id.eq.${opp.team_id}`);
    const r = ((data || []) as any[]).find((x) => x.game_date === qd) || (data || [])[0];
    if (r) ownId = r.home_id === opp.team_id ? r.away_id : r.home_id;
  }
  const path = nfl ? 'football/nfl' : 'basketball/nba';
  const sr = await fetch(`https://site.web.api.espn.com/apis/common/v3/search?query=${encodeURIComponent(pname)}&limit=5&type=player`, { headers: HDR });
  if (!sr.ok) return { skip: 'player search ' + sr.status };
  const sj = await sr.json();
  const item = (sj.items || []).find((i: any) => i.league === lg && i.type === 'player');
  if (!item) return { skip: 'player not found' };
  const gr = await fetch(`https://site.web.api.espn.com/apis/common/v3/sports/${path}/athletes/${item.id}/gamelog`, { headers: HDR });
  if (!gr.ok) return { skip: 'gamelog ' + gr.status };
  const gj = await gr.json();
  const names: string[] = gj.names || [];
  const idx = st.cols.map((c) => names.indexOf(c));
  if (idx.some((i) => i < 0)) return { skip: 'stat column missing' };
  const mi = names.indexOf('minutes'), vi = st.vol ? names.indexOf(st.vol) : -1;
  const evInfo = gj.events || {};
  const rows: { date: string; v: number; min: number; vol: number }[] = [];
  const seen = new Set<string>();
  for (const stype of gj.seasonTypes || []) for (const cat of stype.categories || []) for (const e of cat.events || []) {
    const id = String(e.eventId);
    if (seen.has(id) || !evInfo[id] || !Array.isArray(e.stats)) continue;
    const date = etDate(evInfo[id].gameDate);
    if (date >= qd) continue;
    const v = idx.reduce((sum, i) => sum + (Number(String(e.stats[i] ?? '').split('-')[0]) || 0), 0);
    const min = mi >= 0 ? Number(e.stats[mi]) : NaN;
    const vol = vi >= 0 ? Number(e.stats[vi]) : NaN;
    const played = nfl ? (e.stats as any[]).some((x) => Number(x) > 0) : (mi >= 0 && min > 0);
    if (!played) continue;
    seen.add(id);
    rows.push({ date, v, min, vol });
  }
  rows.sort((a, b) => (a.date < b.date ? 1 : -1));
  const L = rows.slice(0, nfl ? 8 : 10);
  if (L.length < (nfl ? 5 : 6)) return { skip: 'not enough player games' };
  const L5 = L.slice(0, 5);
  const avg = (a: number[]) => a.reduce((s, x) => s + x, 0) / a.length;
  const hits = L.filter((r) => r.v >= need!).length, hits5 = L5.filter((r) => r.v >= need!).length;
  const a10 = avg(L.map((r) => r.v)), a5 = avg(L5.map((r) => r.v));
  const sd = Math.sqrt(avg(L.map((r) => (r.v - a10) ** 2))) || 1;
  const last = L5.map((r) => r.v).join(', ');
  const nm = pname.split(' ').slice(-1)[0];
  const lineTxt = st.td ? 'a touchdown' : `${need}+ ${st.label}`;
  const cand: string[] = [];
  cand.push(`${nm} reached ${lineTxt} in ${hits} of his last ${L.length} games, and in ${hits5} of the last 5 (${last}). ${dir(hits / L.length - 0.5, 0.1)}`);
  cand.push(st.td
    ? `He is averaging ${a10.toFixed(2)} touchdowns a game over his last ${L.length} and ${a5.toFixed(2)} over the last 5. ${dir(a10 - 0.5, 0.15)}`
    : `He averages ${f1(a10)} ${st.label} over his last ${L.length} and ${f1(a5)} over the last 5, against the ${need} needed, a gap of ${sg(a10 - need)}. ${dir(a10 - need + 0.5, Math.max(nfl ? 3 : 0.5, sd * 0.25))}`);
  if (!nfl) {
    const mins = L.map((r) => r.min).filter((x) => isFinite(x));
    if (mins.length >= 6) {
      const m5 = avg(mins.slice(0, 5)), m10 = avg(mins);
      cand.push(`He is playing ${f1(m5)} minutes a night over his last 5 versus ${f1(m10)} over his last ${mins.length}. ${dir(m5 - m10, 1.5)}`);
    }
  } else if (vi >= 0) {
    const vols = L.map((r) => r.vol).filter((x) => isFinite(x));
    if (vols.length >= 5) {
      const v3 = avg(vols.slice(0, 3)), vall = avg(vols);
      const word = st.vol === 'receivingTargets' ? 'targets' : st.vol === 'rushingAttempts' ? 'carries' : 'pass attempts';
      cand.push(`His workload is ${f1(v3)} ${word} a game over the last 3 versus ${f1(vall)} over his last ${vols.length}. ${dir((v3 - vall) / (vall || 1), 0.12)}`);
    }
  }
  const [fo, lavg] = await Promise.all([teamForm(admin, lg, opp.team_id, qd), leagueAllowed(admin, lg, qd)]);
  const own = ownId ? await teamForm(admin, lg, ownId, qd) : null;
  const nO = fo?.short || opp.name;
  if (fo && lavg) cand.push(`${nO} allow ${f1(fo.allowed)} points a game over their last ${fo.n}, against a league average of ${f1(lavg)} over the last 30 days. ${dir(fo.allowed - lavg, nfl ? 2.5 : 2)}`);
  if (fo && own) {
    const gap = own.margin - fo.margin, big = nfl ? 7 : 8;
    const txt = `${own.short || 'His team'} average a ${sg(own.margin)} margin and ${nO} ${sg(fo.margin)} over the last ${fo.n}. `;
    if (nfl) cand.push(txt + (Math.abs(gap) >= big ? (gap > 0 ? 'A big favorite leans on the run late, which helps rushing and hurts passing volume.' : 'A team that trails throws more, which helps passing and receiving volume.') + ' This is neutral for a touchdown call.' : 'A close game script keeps every position involved. This is neutral.'));
    else if (st.label === 'points' || st.label === 'assists' || st.label === 'threes') cand.push(txt + (gap >= big ? 'A gap that wide raises blowout risk, which can cut his late minutes. This hurts YES.' : 'That keeps the game competitive, so his starters should play full minutes. This helps YES.'));
  } else if (fo) {
    cand.push(`${nO} have had ${fo.rest} day${fo.rest === 1 ? '' : 's'} since their last game, and their margin over the last ${fo.n} is ${sg(fo.margin)}. ${fo.margin >= 3 ? 'A strong opponent hurts YES.' : fo.margin <= -3 ? 'A struggling opponent helps YES.' : 'This is neutral.'}`);
  }
  cand.push(st.td
    ? `He has scored in ${hits} of ${L.length}, so a single game is close to a coin flip around his scoring rate. This keeps the call closer to a toss-up.`
    : `His ${st.label} over the last ${L.length} ranged from ${Math.min(...L.map((r) => r.v))} to ${Math.max(...L.map((r) => r.v))}, so a single game can land well off his average. This keeps the call closer to a toss-up.`);
  const bullets = cand.slice(0, 5);
  let p = st.td ? (hits + 1) / (L.length + 2) : 0.5 * ((hits + 1) / (L.length + 2)) + 0.5 * cdf((a10 - (need - 0.5)) / sd);
  if (fo && lavg) p += Math.max(-0.04, Math.min(0.04, (fo.allowed - lavg) * (nfl ? 0.006 : 0.008)));
  if (!nfl && fo && own && own.margin - fo.margin >= 8) p -= 0.03;
  const basis = (st.td ? `Marqit estimate: scored in ${hits} of last ${L.length}, ${a10.toFixed(2)} touchdowns a game.` : `Marqit estimate: cleared ${need} ${st.label} in ${hits} of last ${L.length}, averaging ${f1(a10)} against ${need} needed.`).slice(0, 200);
  return { bullets, lean_yes_pct: clampPct(p, 20, 80), lean_basis: basis, kind: 'player' };
}

Deno.serve(async (req) => {
  const token = (req.headers.get('Authorization') || '').replace('Bearer ', '');
  const key = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
  if (token !== key) return new Response(JSON.stringify({ error: 'Unauthorized.' }), { status: 401, headers: JSONH });
  try {
    const b = await req.json().catch(() => ({}));
    if (typeof b.question_id !== 'string' || !/^[0-9a-f-]{36}$/i.test(b.question_id)) return new Response(JSON.stringify({ skip: 'no question_id' }), { headers: JSONH });
    const admin = createClient(Deno.env.get('SUPABASE_URL')!, key);
    const { data: q } = await admin.from('daily_questions').select('id,question_text,category,question_date').eq('id', b.question_id).maybeSingle();
    if (!q || q.category !== 'sports') return new Response(JSON.stringify({ skip: 'not a sports question' }), { headers: JSONH });
    const { data: tm } = await admin.rpc('sports_matched_teams', { p_question_id: q.id });
    const teams = ((tm || []) as any[]).filter((t) => accepted(q.question_text, t));
    if (!teams.length) return new Response(JSON.stringify({ skip: 'no team match' }), { headers: JSONH });
    const text: string = q.question_text;
    let out: any = { skip: 'question type not supported' };
    if (/^Will\s+(the\s+)?.+\b(defeat|beat)\b/i.test(text) && teams.length >= 2) out = await teamWin(admin, text, q.question_date, teams);
    else if (/^Will\s+[A-Z]/.test(text) && !/^Will\s+the\s/i.test(text)) out = await player(admin, text, q.question_date, teams);
    return new Response(JSON.stringify(out), { headers: JSONH });
  } catch (e) {
    return new Response(JSON.stringify({ skip: 'error: ' + String(e).slice(0, 200) }), { headers: JSONH });
  }
});
