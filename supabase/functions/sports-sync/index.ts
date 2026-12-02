// sports-sync
// Cron (every 3 hours). Saves real game results from ESPN's public scoreboards into sports_games, so Marqit builds its own
// history and History & lean can use verified team numbers (see sports_context in the database).
// Leagues: NFL, NBA, MLB, NHL. One ESPN request per league per day (ESPN rejects long date ranges).
// AUTH: the service role key. BODY: {"days_back": 3, "days_ahead": 3} by default; {"days_back": 60, "days_ahead": 0} to backfill history.

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.4';

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS'
};
const J = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...CORS, 'Content-Type': 'application/json' } });

const LEAGUES: Record<string, string> = {
  nfl: 'football/nfl',
  nba: 'basketball/nba',
  mlb: 'baseball/mlb',
  nhl: 'hockey/nhl'
};

function etDate(iso: string): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(iso));
}

async function fetchDay(league: string, path: string, day: string): Promise<{ rows: any[]; err: string }> {
  try {
    const res = await fetch(`https://site.api.espn.com/apis/site/v2/sports/${path}/scoreboard?dates=${day.replace(/-/g, '')}`, {
      headers: { 'user-agent': 'curl/8.5.0', accept: 'application/json' },
      signal: AbortSignal.timeout(15000)
    });
    if (!res.ok) return { rows: [], err: 'http ' + res.status };
    const data = await res.json();
    const rows: any[] = [];
    for (const ev of data.events || []) {
      const comp = (ev.competitions || [])[0];
      if (!comp) continue;
      const home = (comp.competitors || []).find((c: any) => c.homeAway === 'home');
      const away = (comp.competitors || []).find((c: any) => c.homeAway === 'away');
      if (!home || !away || !home.team || !away.team) continue;
      const completed = !!(ev.status && ev.status.type && ev.status.type.completed);
      const rec = (c: any) => {
        const r = (c.records || []).find((x: any) => x.type === 'total') || (c.records || [])[0];
        return r ? r.summary : null;
      };
      const sc = (c: any) => (completed && c.score !== undefined && c.score !== '' ? parseInt(c.score, 10) : null);
      rows.push({
        league, game_id: String(ev.id), game_date: etDate(ev.date), start_time: ev.date, completed,
        home_id: String(home.team.id), home_name: home.team.displayName, home_short: home.team.shortDisplayName || home.team.name,
        home_score: sc(home), home_record: rec(home),
        away_id: String(away.team.id), away_name: away.team.displayName, away_short: away.team.shortDisplayName || away.team.name,
        away_score: sc(away), away_record: rec(away),
        updated_at: new Date().toISOString()
      });
    }
    return { rows, err: '' };
  } catch (e) {
    return { rows: [], err: 'error ' + String(e).slice(0, 60) };
  }
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  const token = (req.headers.get('Authorization') || '').replace('Bearer ', '');
  const key = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
  if (token !== key) return J({ error: 'Unauthorized.' }, 401);
  const admin = createClient(Deno.env.get('SUPABASE_URL')!, key);

  const body = await req.json().catch(() => ({}));
  const back = Math.min(Math.max(Number(body.days_back ?? 3), 0), 120);
  const ahead = Math.min(Math.max(Number(body.days_ahead ?? 3), 0), 10);
  const days: string[] = [];
  for (let i = -back; i <= ahead; i++) days.push(etDate(new Date(Date.now() + i * 86400000).toISOString()));

  const jobs: Array<{ league: string; path: string; day: string }> = [];
  for (const [league, path] of Object.entries(LEAGUES)) for (const day of days) jobs.push({ league, path, day });

  const saved: Record<string, number> = {};
  const errs: Record<string, number> = {};
  const BATCH = 20;
  for (let i = 0; i < jobs.length; i += BATCH) {
    const out = await Promise.all(jobs.slice(i, i + BATCH).map((j) => fetchDay(j.league, j.path, j.day).then((r) => ({ j, r }))));
    const rows = out.flatMap((o) => o.r.rows);
    for (const o of out) if (o.r.err) errs[o.j.league] = (errs[o.j.league] || 0) + 1;
    if (rows.length) {
      const { error } = await admin.from('sports_games').upsert(rows, { onConflict: 'league,game_id' });
      if (error) { errs['db'] = (errs['db'] || 0) + 1; continue; }
      for (const r of rows) saved[r.league] = (saved[r.league] || 0) + 1;
    }
  }
  return J({ days: days.length, saved, errors: errs });
});
