// weekly-recap: "your week on Marqit" email (and app/browser push) every Monday morning for the week that just ended.
// Triggered by Supabase Cron, which sends the service role key as the Authorization header.
// Secrets: RESEND_API_KEY. Counts only real correct/incorrect calls on resolved questions.
// Email goes to players with notify_on_resolve; push goes to players with notify_push (send-push reaches browsers and the app).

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

    const authHeader = req.headers.get('Authorization') || '';
    const providedToken = authHeader.replace('Bearer ', '');
    if (providedToken !== serviceRoleKey) {
      return new Response(JSON.stringify({ error: 'Not authorized.' }), { status: 401 });
    }
    if (!resendApiKey) {
      return new Response(JSON.stringify({ error: 'RESEND_API_KEY secret is not set.' }), { status: 500 });
    }

    const admin = createClient(supabaseUrl, serviceRoleKey);

    // Last Monday through last Sunday, using UTC date math.
    const now = new Date();
    const today = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
    const dayOfWeek = today.getUTCDay();
    const daysSinceMonday = dayOfWeek === 0 ? 6 : dayOfWeek - 1;
    const thisMonday = new Date(today);
    thisMonday.setUTCDate(today.getUTCDate() - daysSinceMonday);
    const lastMonday = new Date(thisMonday);
    lastMonday.setUTCDate(thisMonday.getUTCDate() - 7);
    const lastSunday = new Date(thisMonday);
    lastSunday.setUTCDate(thisMonday.getUTCDate() - 1);

    const startDate = lastMonday.toISOString().slice(0, 10);
    const endDate = lastSunday.toISOString().slice(0, 10);

    const { data: profiles, error: profilesError } = await admin
      .from('profiles')
      .select('id, username, notify_on_resolve, notify_push')
      .or('notify_on_resolve.eq.true,notify_push.eq.true');

    if (profilesError) {
      return new Response(JSON.stringify({ error: profilesError.message }), { status: 500 });
    }
    if (!profiles || profiles.length === 0) {
      return new Response(JSON.stringify({ sent: 0, failed: 0, pushed: 0 }), { status: 200 });
    }

    let sent = 0;
    let failed = 0;
    let pushed = 0;

    for (const profile of profiles) {
      const { data: preds } = await admin
        .from('predictions')
        .select('choice, daily_questions!inner(question_date, correct_answer, resolved)')
        .eq('user_id', profile.id)
        .gte('daily_questions.question_date', startDate)
        .lte('daily_questions.question_date', endDate);

      const rows = (preds || []) as any[];
      const total = rows.length;
      const correct = rows.filter((p) => p.daily_questions.resolved && p.choice === p.daily_questions.correct_answer).length;

      // Nothing to recap if they didn't play that week.
      if (total === 0) continue;

      const { data: streakRow } = await admin
        .from('streaks')
        .select('current_streak, total_points')
        .eq('user_id', profile.id)
        .maybeSingle();

      // Push (app and browsers).
      if (profile.notify_push) {
        const streak = streakRow ? streakRow.current_streak : 0;
        const pts = streakRow ? streakRow.total_points.toLocaleString() : '0';
        const body = (streak > 1 ? streak + '-day streak · ' : '') + pts + ' pts. A new week of calls starts today.';
        if (await sendPush(supabaseUrl, serviceRoleKey, profile.id, correct + '/' + total + ' correct last week', body, 'weekly-recap-' + endDate)) pushed++;
      }

      // Email.
      if (!profile.notify_on_resolve) continue;
      const { data: userRes } = await admin.auth.admin.getUserById(profile.id);
      const email = userRes?.user?.email;
      if (!email) { failed++; continue; }

      const unsubscribeUrl = await buildUnsubscribeUrl(admin, profile.id);

      const html = `
        <p>Hey${profile.username ? ' ' + profile.username : ''} — here's your week on Marqit.</p>
        <div style="max-width:360px; background:#F4F4F1; border:1px solid #E4E3DD; border-radius:14px; padding:20px; margin:16px 0;">
          <div style="font-family:sans-serif; font-weight:700; font-size:18px; color:#17191D;">${correct}/${total} correct this week</div>
          <div style="margin-top:8px; font-size:13px; color:#4B4E55;">🔥 ${streakRow ? streakRow.current_streak : 0}-day streak · ${streakRow ? streakRow.total_points.toLocaleString() : 0} total points</div>
        </div>
        <p><a href="https://playmarqit.com">Make today's call</a></p>
        <p style="margin-top:24px; font-size:12px; color:#8B8D93;"><a href="${unsubscribeUrl}" style="color:#8B8D93;">Unsubscribe from these emails</a></p>
      `;

      const emailRes = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${resendApiKey}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          from: FROM_ADDRESS,
          to: email,
          subject: 'Your week on Marqit',
          html: html
        })
      });

      if (emailRes.ok) sent++; else failed++;
    }

    return new Response(JSON.stringify({ sent, failed, pushed, startDate, endDate }), { status: 200 });
  } catch (e) {
    return new Response(JSON.stringify({ error: String(e) }), { status: 500 });
  }
});
