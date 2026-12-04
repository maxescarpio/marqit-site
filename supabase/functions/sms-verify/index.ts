// sms-verify
// Player-facing: sign up for text reminders with a confirmation code (double opt-in), check status, or stop.
// Body: {"action":"status"} | {"action":"start","phone":"305-555-0100","consent":true} | {"action":"confirm","code":"123456"} | {"action":"stop"}
// AUTH: the player's own sign-in token (verify_jwt on). Phone numbers are stored in private tables only.
// OFF SWITCH: sms_config.enabled (admin Growth tab). SECRETS: TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN and
// either TWILIO_FROM (a number like +13055550100) or TWILIO_MESSAGING_SERVICE_SID.

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.4';

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS'
};

const CONSENT_TEXT =
  'Text me game lock reminders from Marqit about an hour before the day\'s questions lock (up to 1 text a day), plus a one-time verification code. Msg & data rates may apply. ' +
  'Reply STOP to cancel, HELP for help. Consent is not required to play Marqit or for any prize.';

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });
}

function normalizeUS(p: string): string | null {
  const d = String(p || '').replace(/\D/g, '');
  if (d.length === 10) return '+1' + d;
  if (d.length === 11 && d[0] === '1') return '+' + d;
  return null;
}

async function sha(s: string): Promise<string> {
  const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
  return Array.from(new Uint8Array(b)).map((x) => x.toString(16).padStart(2, '0')).join('');
}

async function sendText(to: string, body: string): Promise<{ ok: boolean; notConfigured?: boolean; code?: number; msg?: string }> {
  const sid = Deno.env.get('TWILIO_ACCOUNT_SID');
  const tok = Deno.env.get('TWILIO_AUTH_TOKEN');
  const from = Deno.env.get('TWILIO_FROM');
  const svc = Deno.env.get('TWILIO_MESSAGING_SERVICE_SID');
  if (!sid || !tok || (!from && !svc)) return { ok: false, notConfigured: true };
  const form = new URLSearchParams({ To: to, Body: body });
  if (svc) form.set('MessagingServiceSid', svc); else form.set('From', from!);
  const res = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`, {
    method: 'POST',
    headers: { Authorization: 'Basic ' + btoa(`${sid}:${tok}`), 'Content-Type': 'application/x-www-form-urlencoded' },
    body: form
  });
  const j = await res.json().catch(() => ({}));
  return { ok: res.ok, code: j.code, msg: j.message };
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);

  const token = (req.headers.get('Authorization') || '').replace('Bearer ', '');
  const { data: u } = await admin.auth.getUser(token);
  const user = u && u.user;
  if (!user) return json({ error: 'Please sign in.' }, 401);

  const body = await req.json().catch(() => ({}));
  const action = String(body.action || '');
  const { data: cfg } = await admin.from('sms_config').select('enabled, daily_cap').eq('id', 1).maybeSingle();

  if (action === 'status') {
    const { data: c } = await admin.from('sms_contacts').select('phone, verified_at, opted_out_at').eq('user_id', user.id).maybeSingle();
    return json({
      available: !!(cfg && cfg.enabled),
      consent_text: CONSENT_TEXT,
      subscribed: !!(c && c.verified_at && !c.opted_out_at),
      last4: c && c.phone ? c.phone.slice(-4) : null
    });
  }

  if (action === 'stop') {
    await admin.from('sms_contacts').update({ opted_out_at: new Date().toISOString() }).eq('user_id', user.id);
    return json({ ok: true });
  }

  if (!cfg || !cfg.enabled) return json({ error: 'Text reminders are not available yet.' }, 503);

  if (action === 'start') {
    if (body.consent !== true) return json({ error: 'Please agree to receive texts first.' }, 400);
    const phone = normalizeUS(body.phone);
    if (!phone) return json({ error: 'Enter a 10-digit US phone number.' }, 400);

    const since = new Date(Date.now() - 3600 * 1000).toISOString();
    const { count: recent } = await admin.from('sms_log').select('id', { count: 'exact', head: true })
      .eq('user_id', user.id).eq('kind', 'code').gt('sent_at', since);
    if ((recent || 0) >= 3) return json({ error: 'Too many codes. Try again in an hour.' }, 429);
    const since24 = new Date(Date.now() - 86400 * 1000).toISOString();
    const { count: day } = await admin.from('sms_log').select('id', { count: 'exact', head: true }).eq('ok', true).gt('sent_at', since24);
    if ((day || 0) >= cfg.daily_cap) return json({ error: 'Text reminders are busy. Try again tomorrow.' }, 503);

    const { data: taken } = await admin.from('sms_contacts').select('user_id').eq('phone', phone)
      .not('verified_at', 'is', null).is('opted_out_at', null).neq('user_id', user.id).maybeSingle();
    if (taken) return json({ error: 'That number can\'t be used.' }, 400);

    const code = String(100000 + (crypto.getRandomValues(new Uint32Array(1))[0] % 900000));
    await admin.from('sms_codes').upsert({
      user_id: user.id, phone, code_hash: await sha(user.id + code),
      expires_at: new Date(Date.now() + 10 * 60000).toISOString(), attempts: 0
    });
    const r = await sendText(phone, `Marqit code: ${code}. It expires in 10 minutes. Reply STOP to opt out.`);
    await admin.from('sms_log').insert({ user_id: user.id, kind: 'code', ok: r.ok, error: r.ok ? null : (r.msg || (r.notConfigured ? 'not configured' : 'error')) });
    if (r.notConfigured) return json({ error: 'Text reminders are not set up yet.' }, 503);
    if (!r.ok) return json({ error: 'Could not send the text. Check the number and try again.' }, 400);
    return json({ ok: true });
  }

  if (action === 'confirm') {
    const code = String(body.code || '').replace(/\D/g, '');
    const { data: row } = await admin.from('sms_codes').select('*').eq('user_id', user.id).maybeSingle();
    if (!row || new Date(row.expires_at).getTime() < Date.now() || row.attempts >= 5) {
      return json({ error: 'That code expired. Request a new one.' }, 400);
    }
    if (row.code_hash !== (await sha(user.id + code))) {
      await admin.from('sms_codes').update({ attempts: row.attempts + 1 }).eq('user_id', user.id);
      return json({ error: 'That code is not right.' }, 400);
    }
    const now = new Date().toISOString();
    const { error } = await admin.from('sms_contacts').upsert({
      user_id: user.id, phone: row.phone, verified_at: now, opted_out_at: null, consent_text: CONSENT_TEXT, consent_at: now
    });
    if (error) return json({ error: 'That number can\'t be used.' }, 400);
    await admin.from('sms_codes').delete().eq('user_id', user.id);
    const r = await sendText(row.phone, 'Marqit: you\'re signed up for lock reminders (1 text a day max). Reply STOP to opt out, HELP for help.');
    await admin.from('sms_log').insert({ user_id: user.id, kind: 'confirm', ok: r.ok, error: r.ok ? null : (r.msg || 'error') });
    return json({ ok: true });
  }

  return json({ error: 'Unknown action.' }, 400);
});
