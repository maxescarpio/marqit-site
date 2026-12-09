// morning-brief: Marqit+ daily email (and app/browser push) with the history for today's questions.
// Triggered by Supabase Cron (service role key as the Authorization header).
// Secrets: RESEND_API_KEY. Opt-in only (profiles.notify_morning_brief). Sends nothing when
// today has no admin-approved insights. Optional body: { "test_email": "you@example.com" } sends only to that address
// (and no pushes).
//
// Sent only to paying members (the same statuses as is_marqit_plus() in the database). Payments are live.
// Personalised: questions that mention a team or topic the member follows (user_follows) come first with a
// "Your team" tag; then their favourite category (profiles.favorite_category); then the usual order.
// Push: members with notifications on (profiles.notify_push) also get a short push with their top question and the lean.

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const FROM_ADDRESS = 'Marqit <noreply@playmarqit.com>';
const LABELS: Record<string, string> = { sports: 'Sports', pop_culture: 'Pop culture', news: 'News' };

function esc(s: string): string {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

// Sends through send-push (browsers and the iPhone app). True only if at least one device got it.
async function sendPush(supabaseUrl: string, key: string, userId: string, title: string, body: string, tag: string): Promise<boolean> {
  const res = await fetch(supabaseUrl + '/functions/v1/send-push', {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' },
    body: JSON.stringify({ user_id: userId, title, body, url: 'https://playmarqit.com/', tag })
  }).catch(() => null);
  if (!res || !res.ok) return false;
  const j = await res.json().catch(() => ({} as any));
  return (j.sent || 0) > 0;
}

Deno.serve(async (req: Request) => {
  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const resendApiKey = Deno.env.get('RESEND_API_KEY');
    const token = (req.headers.get('Authorization') || '').replace('Bearer ', '');
    if (token !== serviceRoleKey) return new Response(JSON.stringify({ error: 'Not authorized.' }), { status: 401 });
    if (!resendApiKey) return new Response(JSON.stringify({ error: 'RESEND_API_KEY secret is not set.' }), { status: 500 });

    let testEmail: string | null = null;
    try { const b = await req.json(); if (b && typeof b.test_email === 'string') testEmail = b.test_email.toLowerCase(); } catch (_) { /* no body */ }

    const admin = createClient(supabaseUrl, serviceRoleKey);
    const todayET = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York' }).format(new Date());

    const { data: qs } = await admin.from('daily_questions')
      .select('id, category, question_text, slot, lock_time')
      .eq('question_date', todayET).order('slot', { ascending: true });
    const ids = (qs || []).map((q: any) => q.id);
    if (!ids.length) return new Response(JSON.stringify({ sent: 0, reason: 'no questions today' }), { status: 200 });

    const { data: ins } = await admin.from('question_insights')
      .select('question_id, bullets, lean_yes_pct, lean_basis').eq('status', 'approved').in('question_id', ids);
    const byQ: Record<string, any> = {};
    (ins || []).forEach((r: any) => { byQ[r.question_id] = r; });
    const items = (qs || []).filter((q: any) => byQ[q.id]);
    if (!items.length) return new Response(JSON.stringify({ sent: 0, reason: 'no approved insights today' }), { status: 200 });

    const leanText = (r: any): string => {
      if (!r || !r.lean_yes_pct || !r.lean_basis) return '';
      const yes = r.lean_yes_pct;
      return yes === 50 ? 'Toss-up' : (yes > 50 ? 'YES ' + yes : 'NO ' + (100 - yes)) + '%';
    };

    const renderBlock = (q: any, i: number, total: number, tag: string | null) => {
      const r = byQ[q.id];
      let lean = '';
      if (r.lean_yes_pct && r.lean_basis) {
        const side = leanText(r);
        lean = `<p style="margin:8px 0 0;font-size:13px;"><b>Lean: ${esc(side)}</b> <span style="color:#4B4E55;">${esc(r.lean_basis)}</span></p>`;
      }
      const lis = (r.bullets || []).map((b: string) => `<li style="margin:4px 0;">${esc(b)}</li>`).join('');
      const tagHtml = tag ? ` <span style="background:#F5E7B0;color:#5A4500;border-radius:6px;padding:1px 6px;font-weight:700;">Your team: ${esc(tag)}</span>` : '';
      return `<div style="border:1px solid #E4E3DD;border-radius:12px;padding:14px 16px;margin:14px 0;background:#fff;">
        <div style="font-size:12px;color:#8B8D93;">${i + 1} of ${total} · ${esc(LABELS[q.category] || q.category)}${tagHtml}</div>
        <div style="font-weight:700;font-size:16px;margin:4px 0 8px;color:#17191D;">${esc(q.question_text)}</div>
        <ul style="margin:0;padding-left:18px;font-size:14px;line-height:1.45;color:#17191D;">${lis}</ul>${lean}</div>`;
    };

    const { data: allOptIn, error: pErr } = await admin.from('profiles').select('id, username, favorite_category, notify_push').eq('notify_morning_brief', true);
    if (pErr) return new Response(JSON.stringify({ error: pErr.message }), { status: 500 });
    const optInIds = (allOptIn || []).map((p: any) => p.id);
    const payingIds = new Set<string>();
    const followsBy: Record<string, string[]> = {};
    if (optInIds.length) {
      const { data: subs, error: sErr } = await admin.from('marqit_plus_subscriptions').select('user_id').in('user_id', optInIds).in('status', ['active', 'trialing', 'past_due']);
      if (sErr) return new Response(JSON.stringify({ error: sErr.message }), { status: 500 });
      (subs || []).forEach((r: any) => payingIds.add(r.user_id));
      const { data: fol } = await admin.from('user_follows').select('user_id, name').in('user_id', optInIds);
      (fol || []).forEach((r: any) => { (followsBy[r.user_id] = followsBy[r.user_id] || []).push(String(r.name)); });
    }
    const profiles = (allOptIn || []).filter((p: any) => payingIds.has(p.id));

    let sent = 0, failed = 0, pushed = 0;
    for (const p of profiles || []) {
      // Personalise: followed teams/topics first, then the favourite category, then the usual order.
      const myFollows = followsBy[p.id] || [];
      const scored = items.map((q: any, idx: number) => {
        const text = String(q.question_text || '').toLowerCase();
        const hit = myFollows.find((f) => f && text.indexOf(f.toLowerCase()) !== -1) || null;
        return { q, idx, hit, fav: p.favorite_category && q.category === p.favorite_category ? 1 : 0 };
      }).sort((x: any, y: any) => (y.hit ? 1 : 0) - (x.hit ? 1 : 0) || y.fav - x.fav || x.idx - y.idx);

      // Push (app and browsers): their top question and the lean. Not sent in test mode.
      if (!testEmail && p.notify_push) {
        const top = scored[0].q;
        const lean = leanText(byQ[top.id]);
        const text = String(top.question_text || '');
        const body = (text.length > 90 ? text.slice(0, 87) + '...' : text) + (lean ? ' Lean: ' + lean + '.' : '');
        if (await sendPush(supabaseUrl, serviceRoleKey, p.id, 'Your Marqit morning brief', body, 'morning-brief-' + todayET)) pushed++;
      }

      const { data: u } = await admin.auth.admin.getUserById(p.id);
      const email = u?.user?.email;
      if (!email) { failed++; continue; }
      if (testEmail && email.toLowerCase() !== testEmail) continue;
      const { data: tok } = await admin.rpc('generate_unsubscribe_token', { p_user_id: p.id });
      const unsub = `https://playmarqit.com/unsubscribe.html?uid=${p.id}&token=${tok || ''}&kind=brief`;
      const blocks = scored.map((x: any, i: number) => renderBlock(x.q, i, scored.length, x.hit)).join('');
      const nHits = scored.filter((x: any) => x.hit).length;
      const subject = nHits ? 'Your Marqit morning brief: ' + String(scored[0].hit).replace(/[\r\n]+/g, ' ').slice(0, 40) + (nHits > 1 ? ' and more' : '') : 'Your Marqit morning brief';
      const intro = nHits ? 'Calls that mention your teams and topics are first.' : 'Here is the history behind today&rsquo;s calls.';
      const html = `<div style="font-family:sans-serif;max-width:520px;margin:0 auto;color:#17191D;">
        <p>Good morning${p.username ? ' ' + esc(p.username) : ''}. ${intro}</p>${blocks}
        <p><a href="https://playmarqit.com">Make today&rsquo;s calls</a></p>
        <p style="font-size:12px;color:#8B8D93;">Based on historical data, not betting lines. For information only, not betting or financial advice.</p>
        <p style="margin-top:20px;font-size:12px;color:#8B8D93;"><a href="${unsub}" style="color:#8B8D93;">Unsubscribe from the morning brief</a></p></div>`;
      const r = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${resendApiKey}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ from: FROM_ADDRESS, to: email, subject, html })
      });
      if (r.ok) sent++; else failed++;
    }
    return new Response(JSON.stringify({ sent, failed, pushed, date: todayET }), { status: 200 });
  } catch (e) {
    return new Response(JSON.stringify({ error: String(e) }), { status: 500 });
  }
});
