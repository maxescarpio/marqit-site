// sms-send
// Cron (every 10 minutes). About 1 hour before a question locks, texts each opted-in player who has not made that call yet.
// At most one text per player per run; each question is texted about at most once per player (sms_sent).
// Only between 8am and 9pm Eastern. Does nothing unless sms_config.enabled is true. Stops at sms_config.daily_cap texts a day.
// AUTH: the service role key (cron reads it from Vault). TESTING: {"dry_run": true, "as_of": "2026-12-03T22:30:00Z"}.
// A number that has replied STOP (Twilio error 21610) is marked opted out automatically.

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.4';

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS'
};
const J = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...CORS, 'Content-Type': 'application/json' } });

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  const token = (req.headers.get('Authorization') || '').replace('Bearer ', '');
  const url = Deno.env.get('SUPABASE_URL')!;
  const key = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
  if (token !== key) return J({ error: 'Unauthorized.' }, 401);
  const admin = createClient(url, key);

  const body = await req.json().catch(() => ({}));
  const dryRun = body.dry_run === true;
  const now = (typeof body.as_of === 'string' && !isNaN(Date.parse(body.as_of))) ? new Date(body.as_of) : new Date();

  const { data: cfg } = await admin.from('sms_config').select('enabled, daily_cap').eq('id', 1).maybeSingle();
  if (!cfg || !cfg.enabled) return J({ sent: 0, note: 'Text reminders are switched off.' });

  const etHour = new Date(now.toLocaleString('en-US', { timeZone: 'America/New_York' })).getHours();
  if (etHour < 8 || etHour >= 21) return J({ sent: 0, note: 'Quiet hours (8am-9pm Eastern only).' });

  const sid = Deno.env.get('TWILIO_ACCOUNT_SID');
  const tok = Deno.env.get('TWILIO_AUTH_TOKEN');
  const from = Deno.env.get('TWILIO_FROM');
  const svc = Deno.env.get('TWILIO_MESSAGING_SERVICE_SID');
  if (!dryRun && (!sid || !tok || (!from && !svc))) return J({ sent: 0, note: 'Twilio is not set up.' });

  const before = 60, windowMin = 10;
  const lo = new Date(now.getTime() + (before - windowMin) * 60000);
  const hi = new Date(now.getTime() + before * 60000);
  const { data: questions } = await admin.from('daily_questions').select('id, lock_time')
    .gt('lock_time', lo.toISOString()).lte('lock_time', hi.toISOString());
  if (!questions || questions.length === 0) return J({ sent: 0, note: 'No question locks in that window.' });
  const qIds = questions.map((q: any) => q.id);

  const { data: contacts } = await admin.from('sms_contacts').select('user_id, phone')
    .not('verified_at', 'is', null).is('opted_out_at', null);
  const since24 = new Date(now.getTime() - 86400 * 1000).toISOString();
  const { count: sentToday } = await admin.from('sms_log').select('id', { count: 'exact', head: true }).eq('ok', true).gt('sent_at', since24);
  let budget = Math.max(0, cfg.daily_cap - (sentToday || 0));

  let sent = 0, failed = 0;
  const would: string[] = [];
  for (const c of contacts || []) {
    if (budget <= 0) break;
    const { data: banned } = await admin.from('profiles').select('banned').eq('id', c.user_id).maybeSingle();
    if (banned && banned.banned) continue;
    const { data: mine } = await admin.from('predictions').select('question_id').eq('user_id', c.user_id).in('question_id', qIds);
    const answered = new Set((mine || []).map((m: any) => m.question_id));
    let missing = qIds.filter((id: string) => !answered.has(id));
    if (missing.length === 0) continue;
    const { data: already } = await admin.from('sms_sent').select('question_id').eq('user_id', c.user_id).in('question_id', missing);
    const done = new Set((already || []).map((a: any) => a.question_id));
    missing = missing.filter((id: string) => !done.has(id));
    if (missing.length === 0) continue;

    if (dryRun) { would.push(c.user_id); continue; }

    const text = `Marqit: ${missing.length === 1 ? 'a call locks' : 'your calls lock'} in about an hour. Make ${missing.length === 1 ? 'it' : 'them'}: https://playmarqit.com Reply STOP to opt out.`;
    const form = new URLSearchParams({ To: c.phone, Body: text });
    if (svc) form.set('MessagingServiceSid', svc); else form.set('From', from!);
    const res = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`, {
      method: 'POST',
      headers: { Authorization: 'Basic ' + btoa(`${sid}:${tok}`), 'Content-Type': 'application/x-www-form-urlencoded' },
      body: form
    });
    const j = await res.json().catch(() => ({}));
    await admin.from('sms_log').insert({ user_id: c.user_id, kind: 'reminder', ok: res.ok, error: res.ok ? null : (j.message || 'error') });
    if (res.ok) {
      sent++; budget--;
      await admin.from('sms_sent').upsert(missing.map((id: string) => ({ user_id: c.user_id, question_id: id })));
    } else {
      failed++;
      if (j.code === 21610) await admin.from('sms_contacts').update({ opted_out_at: new Date().toISOString() }).eq('user_id', c.user_id);
    }
  }
  return J(dryRun ? { dry_run: true, would_text: would.length } : { sent, failed });
});
