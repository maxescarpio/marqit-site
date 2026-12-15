// Writes daily/today.html: a tiny share page whose link preview (og:/twitter: tags) shows today's
// three calls. People who open it are sent straight to the game, keeping any ?v=1:y vote tag.
// Link crawlers (iMessage, X, LinkedIn, WhatsApp) read the tags and do not run the redirect.
// Runs from gen-daily.mjs in the daily GitHub workflow. If today's slate is not complete it leaves the old page alone.
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SB = process.env.SUPABASE_URL || 'https://ivapcztkasjfetntkzxy.supabase.co';
const KEY = process.env.SUPABASE_PUBLISHABLE_KEY || 'sb_publishable_S1DZQXDDpffETdJh2xJONQ_QSNjnunn';
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clip = (s, n) => { s = String(s || '').replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n - 1).trimEnd() + '…' : s; };

const date = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York' }).format(new Date());
const r = await fetch(`${SB}/rest/v1/daily_questions?select=slot,question_text,voided&question_date=eq.${date}&order=slot.asc`, { headers: { apikey: KEY } });
if (!r.ok) throw new Error('today slate ' + r.status);
const qs = (await r.json()).filter((q) => q.question_text && !q.voided).slice(0, 3);
if (qs.length < 3) { console.log('today.html: slate incomplete, left as is'); process.exit(0); }

const title = "Today's 3 calls on Marqit. Free to play, no sign-up.";
const desc = qs.map((q, i) => `${i + 1}) ${clip(q.question_text, 64)}`).join('  ') + '  Tap to make your calls.';
const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="robots" content="noindex, nofollow">
<link rel="canonical" href="https://playmarqit.com/">
<meta name="description" content="${esc(desc)}">
<meta property="og:site_name" content="Marqit">
<meta property="og:type" content="website">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="https://playmarqit.com/daily/today">
<meta property="og:image" content="https://playmarqit.com/og-image.png?v=3">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:site" content="@playmarqit">
<meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:description" content="${esc(desc)}">
<meta name="twitter:image" content="https://playmarqit.com/og-image.png?v=3">
<meta name="theme-color" content="#17191D">
<script>location.replace('/' + location.search + location.hash);</script>
<noscript><meta http-equiv="refresh" content="0; url=/"></noscript>
</head>
<body style="background:#17191D;color:#fff;font-family:sans-serif;padding:24px">
<p>Opening today's Marqit calls&hellip; <a href="/" style="color:#8FD6B1">Tap here if nothing happens</a>.</p>
</body>
</html>
`;
mkdirSync(join(ROOT, 'daily'), { recursive: true });
writeFileSync(join(ROOT, 'daily', 'today.html'), html);
console.log('today.html written for ' + date);
