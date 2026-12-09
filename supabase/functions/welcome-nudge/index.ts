// welcome-nudge: ONE friendly email (and app/browser push) to players who signed up 1-7 days ago and never made a pick.
// Runs daily from Supabase Cron. Email respects notify_on_resolve, push respects notify_push; records nudge_sent_at
// once either one has gone out, so nobody gets the nudge twice.

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const FROM_ADDRESS = 'Marqit <noreply@playmarqit.com>';

async function buildUnsubscribeUrl(admin: ReturnType<typeof createClient>, userId: string): Promise<string> {
  const { data: token, error } = await admin.rpc('generate_unsubscribe_token', { p_user_id: userId });
  if (error || !token) {
    console.error('generate_unsubscribe_token failed for', userId, error?.message);
    return `https://playmarqit.com/unsubscribe.html?uid=${userId}`;
  }
  return `https://playmarqit.com/unsubscribe.html?uid=${userId}&token=${token}`;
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
    if (token !== serviceRoleKey) {
      return new Response(JSON.stringify({ error: 'Not authorized.' }), { status: 401 });
    }
    if (!resendApiKey) {
      return new Response(JSON.stringify({ error: 'RESEND_API_KEY secret is not set.' }), { status: 500 });
    }

    const admin = createClient(supabaseUrl, serviceRoleKey);
    const now = Date.now();
    const oldest = new Date(now - 7 * 86400000).toISOString();
    const newest = new Date(now - 1 * 86400000).toISOString();

    const { data: candidates, error } = await admin
      .from('profiles')
      .select('id, username, notify_on_resolve, notify_push')
      .or('notify_on_resolve.eq.true,notify_push.eq.true')
      .is('nudge_sent_at', null)
      .gte('created_at', oldest)
      .lte('created_at', newest);
    if (error) {
      return new Response(JSON.stringify({ error: error.message }), { status: 500 });
    }

    let sent = 0;
    let failed = 0;
    let skipped = 0;
    let pushed = 0;

    for (const p of candidates || []) {
      const { count } = await admin
        .from('predictions')
        .select('id', { count: 'exact', head: true })
        .eq('user_id', p.id);
      if (count && count > 0) { skipped++; continue; }

      let delivered = false;

      // Push (app and browsers).
      if (p.notify_push) {
        if (await sendPush(supabaseUrl, serviceRoleKey, p.id, 'Your first Marqit call is waiting', 'Three Yes/No calls a day, free to play. Make your picks before they lock tonight and start your streak.', 'welcome-nudge')) {
          pushed++;
          delivered = true;
        }
      }

      // Email.
      if (p.notify_on_resolve) {
        const { data: userRes } = await admin.auth.admin.getUserById(p.id);
        const email = userRes?.user?.email;
        if (!email) {
          failed++;
        } else {
          const unsubscribeUrl = await buildUnsubscribeUrl(admin, p.id);

          const html = `
        <div style="background:#F6F6F2; padding:24px 12px;">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:400px; margin:0 auto;">
            <tr><td>
              <p style="font-family:sans-serif; font-size:16px; color:#17191D; margin:0 0 12px;">Hey${p.username ? ' ' + p.username : ''} — your first Marqit call is waiting.</p>
              <p style="font-family:sans-serif; font-size:14px; line-height:1.5; color:#17191D; margin:0 0 20px;">Three Yes/No predictions a day, free to play. Make your picks before 8 PM ET and start your streak.</p>
              <p style="text-align:center; margin:0;">
                <a href="https://playmarqit.com" style="display:inline-block; font-family:sans-serif; font-weight:700; font-size:14px; color:#FFFFFF; background:#4A6CFA; padding:10px 20px; border-radius:999px; text-decoration:none;">Make your first calls</a>
              </p>
              <p style="margin-top:28px; font-family:sans-serif; font-size:12px; color:#8B8D93; text-align:center;"><a href="${unsubscribeUrl}" style="color:#8B8D93;">Unsubscribe from these emails</a></p>
            </td></tr>
          </table>
        </div>`;

          const emailRes = await fetch('https://api.resend.com/emails', {
            method: 'POST',
            headers: { 'Authorization': `Bearer ${resendApiKey}`, 'Content-Type': 'application/json' },
            body: JSON.stringify({
              from: FROM_ADDRESS,
              to: email,
              subject: 'Your first Marqit call is waiting',
              html
            })
          });

          if (emailRes.ok) {
            sent++;
            delivered = true;
          } else {
            failed++;
          }
        }
      }

      if (delivered) {
        await admin.from('profiles').update({ nudge_sent_at: new Date().toISOString() }).eq('id', p.id);
      }
    }

    return new Response(JSON.stringify({ sent, failed, skipped, pushed }), { status: 200 });
  } catch (e) {
    return new Response(JSON.stringify({ error: String(e) }), { status: 500 });
  }
});
