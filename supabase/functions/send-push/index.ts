// send-push
// Supabase Edge Function: sends a push notification to every device a given user has.
//   - Browsers / home-screen web app: Web Push (VAPID), rows in push_subscriptions.
//   - The Marqit iPhone app: Apple Push (APNs), rows in push_tokens (platform 'ios').
// Every other push function (push-results, lock-reminder, streak-reminder, friend-activity-push,
// push-nudge, ...) calls this one, so teaching it a new delivery route reaches all of them.
//
// SECRETS (Edge Functions -> Secrets in Supabase):
//   VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY   -- web push; never rotate without updating the public key in index.html.
//   APNS_KEY_P8      -- contents of the Apple push key file (AuthKey_XXXX.p8), BEGIN/END lines included.
//   APNS_KEY_ID      -- the 10 character Key ID shown next to that key in Apple Developer.
//   APNS_TEAM_ID     -- the 10 character Team ID (Apple Developer, Membership).
//   APNS_BUNDLE_ID   -- optional, defaults to com.playmarqit.app
//   APNS_ENV         -- optional, 'production' (default, App Store and TestFlight) or 'sandbox' (Xcode debug builds).
//   If the APNS_* secrets are not set, app tokens are skipped (reported as app_skipped) and web push still works.
// SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are provided automatically.
//
// AUTH: callable two ways --
//   1. With the SUPABASE_SERVICE_ROLE_KEY as the bearer token (cron jobs, other edge functions, DB triggers).
//   2. Signed in as the admin account, for manual use from admin.html.
// Any other caller gets 401.
//
// Body: { user_id, title, body?, url?, tag? }

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import webpush from 'npm:web-push@3.6.7';

const ADMIN_EMAIL = 'maxescarpio3@gmail.com';
const VAPID_SUBJECT = 'mailto:maxescarpio3@gmail.com';

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS'
};

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: CORS_HEADERS });
}

// ---------- Apple push (APNs) ----------
function b64url(bytes: Uint8Array): string {
  let s = '';
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function pemToDer(pem: string): Uint8Array {
  // Secrets are often pasted with literal "\n"; accept both.
  const clean = pem.replace(/\\n/g, '\n').replace(/-----BEGIN [A-Z ]+-----/, '').replace(/-----END [A-Z ]+-----/, '').replace(/\s+/g, '');
  const bin = atob(clean);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

let cachedJwt: { token: string; at: number } | null = null;

async function apnsJwt(keyP8: string, keyId: string, teamId: string): Promise<string> {
  const now = Math.floor(Date.now() / 1000);
  // Apple wants a fresh token at most every 60 min and at least every 20 min; reuse for 40.
  if (cachedJwt && now - cachedJwt.at < 40 * 60) return cachedJwt.token;
  const enc = new TextEncoder();
  const header = b64url(enc.encode(JSON.stringify({ alg: 'ES256', kid: keyId })));
  const claims = b64url(enc.encode(JSON.stringify({ iss: teamId, iat: now })));
  const key = await crypto.subtle.importKey('pkcs8', pemToDer(keyP8), { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  // WebCrypto returns the raw r||s signature, which is exactly what a JWT ES256 signature is.
  const sig = new Uint8Array(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, enc.encode(header + '.' + claims)));
  const token = header + '.' + claims + '.' + b64url(sig);
  cachedJwt = { token, at: now };
  return token;
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS_HEADERS });

  const authHeader = req.headers.get('Authorization') || '';
  const token = authHeader.replace('Bearer ', '');

  const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
  const vapidPublicKey = Deno.env.get('VAPID_PUBLIC_KEY');
  const vapidPrivateKey = Deno.env.get('VAPID_PRIVATE_KEY');

  const apnsKey = Deno.env.get('APNS_KEY_P8');
  const apnsKeyId = Deno.env.get('APNS_KEY_ID');
  const apnsTeamId = Deno.env.get('APNS_TEAM_ID');
  const apnsBundle = Deno.env.get('APNS_BUNDLE_ID') || 'com.playmarqit.app';
  const apnsHost = (Deno.env.get('APNS_ENV') || 'production') === 'sandbox' ? 'api.sandbox.push.apple.com' : 'api.push.apple.com';
  const apnsReady = !!(apnsKey && apnsKeyId && apnsTeamId);

  if ((!vapidPublicKey || !vapidPrivateKey) && !apnsReady) {
    return json({ error: 'Neither the VAPID (web) nor the APNS (app) secrets are set.' }, 500);
  }

  const admin = createClient(supabaseUrl, serviceRoleKey);

  try {
    let authorized = false;
    if (token === serviceRoleKey) {
      authorized = true;
    } else {
      const { data: callerRes } = await admin.auth.getUser(token);
      if (callerRes?.user?.email === ADMIN_EMAIL) authorized = true;
    }
    if (!authorized) return json({ error: 'Unauthorized.' }, 401);

    const body = await req.json().catch(() => ({}));
    const { user_id, title, body: msgBody, url, tag } = body;
    if (!user_id || !title) return json({ error: 'user_id and title are required.' }, 400);

    const { data: subs, error: subsError } = await admin
      .from('push_subscriptions')
      .select('id, endpoint, p256dh, auth')
      .eq('user_id', user_id);
    if (subsError) return json({ error: subsError.message }, 500);

    const { data: tokens } = await admin
      .from('push_tokens')
      .select('id, platform, token')
      .eq('user_id', user_id)
      .eq('platform', 'ios');

    if ((!subs || subs.length === 0) && (!tokens || tokens.length === 0)) {
      return json({ sent: 0, failed: 0, note: 'No push subscriptions for this user.' });
    }

    let sent = 0;
    let failed = 0;
    let appSent = 0;
    let appSkipped = 0;

    // --- Browsers ---
    if (subs && subs.length > 0 && vapidPublicKey && vapidPrivateKey) {
      webpush.setVapidDetails(VAPID_SUBJECT, vapidPublicKey, vapidPrivateKey);
      const payload = JSON.stringify({ title: title, body: msgBody || '', url: url || '/', tag: tag || undefined });
      for (const sub of subs) {
        try {
          await webpush.sendNotification({ endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } }, payload);
          sent++;
        } catch (err: any) {
          failed++;
          // 404/410: the browser/OS permanently dropped this subscription. Clean it up.
          if (err && (err.statusCode === 404 || err.statusCode === 410)) {
            await admin.from('push_subscriptions').delete().eq('id', sub.id);
          }
        }
      }
    }

    // --- The iPhone app ---
    if (tokens && tokens.length > 0) {
      if (!apnsReady) {
        appSkipped = tokens.length;
      } else {
        let jwt: string | null = null;
        try { jwt = await apnsJwt(apnsKey!, apnsKeyId!, apnsTeamId!); } catch (_e) { jwt = null; }
        if (!jwt) {
          failed += tokens.length;
        } else {
          const apsBody = JSON.stringify({
            aps: { alert: { title: title, body: msgBody || '' }, sound: 'default', 'thread-id': tag || undefined },
            url: url || 'https://playmarqit.com/'
          });
          for (const t of tokens) {
            try {
              const res = await fetch('https://' + apnsHost + '/3/device/' + t.token, {
                method: 'POST',
                headers: {
                  authorization: 'bearer ' + jwt,
                  'apns-topic': apnsBundle,
                  'apns-push-type': 'alert',
                  'apns-priority': '10'
                },
                body: apsBody
              });
              if (res.ok) {
                sent++;
                appSent++;
              } else {
                failed++;
                const detail = await res.json().catch(() => ({} as any));
                // Token is dead (app deleted, push turned off, wrong environment): stop sending to it.
                if (res.status === 410 || detail?.reason === 'BadDeviceToken' || detail?.reason === 'Unregistered') {
                  await admin.from('push_tokens').delete().eq('id', t.id);
                }
              }
            } catch (_e) {
              failed++;
            }
          }
        }
      }
    }

    return json({ sent, failed, app_sent: appSent, app_skipped: appSkipped });
  } catch (e) {
    return json({ error: String(e) }, 500);
  }
});
