// Marqit link-preview worker.
// Runs ONLY for the homepage (see run_worker_first in wrangler.jsonc). It fetches the page
// as usual, then swaps the og:/twitter: title and description for today's three calls, so a
// link shared in iMessage, X, LinkedIn, WhatsApp or Slack previews the real questions.
// Any failure returns the untouched page, so the worst case is today's generic preview.

const SUPABASE_URL = 'https://ivapcztkasjfetntkzxy.supabase.co';
const ANON_KEY = 'sb_publishable_S1DZQXDDpffETdJh2xJONQ_QSNjnunn'; // public key, same one the site ships in attribution.js
const CACHE_SECONDS = 300;

export function easternDate(now = new Date()) {
  // en-CA formats as YYYY-MM-DD
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York' }).format(now);
}

export function clip(s, n) {
  s = String(s || '').replace(/\s+/g, ' ').trim();
  return s.length > n ? s.slice(0, n - 1).trimEnd() + '…' : s;
}

export function buildPreview(questions) {
  const qs = (questions || []).filter(q => q && q.question_text && !q.voided).slice(0, 3);
  if (qs.length < 3) return null;
  const lines = qs.map((q, i) => (i + 1) + ') ' + clip(q.question_text, 64));
  return {
    title: 'Today\'s 3 calls on Marqit. Free to play, no sign-up.',
    description: lines.join('  ') + '  Tap to make your calls.',
  };
}

async function todaysQuestions(ctx, request) {
  const date = easternDate();
  const url = SUPABASE_URL + '/rest/v1/daily_questions?select=slot,question_text,voided&question_date=eq.' + date + '&order=slot.asc';
  const cache = caches.default;
  const key = new Request('https://playmarqit.com/__preview/' + date);
  const hit = await cache.match(key);
  if (hit) return hit.json();
  const res = await fetch(url, { headers: { apikey: ANON_KEY, Accept: 'application/json' }, cf: { cacheTtl: CACHE_SECONDS } });
  if (!res.ok) throw new Error('supabase ' + res.status);
  const data = await res.json();
  const out = new Response(JSON.stringify(data), { headers: { 'Cache-Control': 'public, max-age=' + CACHE_SECONDS, 'Content-Type': 'application/json' } });
  ctx.waitUntil(cache.put(key, out.clone()));
  return data;
}

function tag(res, note) {
  const h = new Headers(res.headers);
  h.set('X-Preview', note);
  return new Response(res.body, { status: res.status, headers: h });
}

export default {
  async fetch(request, env, ctx) {
    const original = await env.ASSETS.fetch(request);
    try {
      if (request.method !== 'GET') return original;
      const type = original.headers.get('content-type') || '';
      if (!type.includes('text/html')) return original;
      const preview = buildPreview(await todaysQuestions(ctx, request));
      if (!preview) return tag(original, 'no-preview');
      const setContent = (value) => ({ element(el) { el.setAttribute('content', value); } });
      const rewritten = new HTMLRewriter()
        .on('meta[property="og:title"]', setContent(preview.title))
        .on('meta[name="twitter:title"]', setContent(preview.title))
        .on('meta[property="og:description"]', setContent(preview.description))
        .on('meta[name="twitter:description"]', setContent(preview.description))
        .transform(original);
      const headers = new Headers(rewritten.headers);
      headers.set('Cache-Control', 'public, max-age=60');
      headers.set('X-Preview', 'ok');
      return new Response(rewritten.body, { status: rewritten.status, headers });
    } catch (e) {
      return tag(original, 'error: ' + String(e && e.message || e).slice(0, 120));
    }
  },
};
