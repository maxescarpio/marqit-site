/* Marqit signup attribution. Plain script, no build step. Never throws and never blocks the page.
 *
 * 1. On landing, remember where the visitor came from (first real touch wins, kept 30 days):
 *    a shared-card link (?ref=...), an ambassador or widget link, ?utm_source= / ?src=, or the
 *    referring site (X, Instagram, TikTok, Reddit, search, ...).
 * 2. After sign-in, tell the database once, for brand-new accounts only, through
 *    claim_signup_attribution(). It stores profiles.landing_channel and, when the
 *    'referral_credit' flag is on, who referred the player.
 *
 * Why this exists: the database creates the profile the moment an account exists, so the old
 * browser-side referral write never landed.
 */
(function(){
  var SUPABASE_URL = 'https://ivapcztkasjfetntkzxy.supabase.co';
  var ANON_KEY = 'sb_publishable_S1DZQXDDpffETdJh2xJONQ_QSNjnunn';
  var AUTH_KEY = 'sb-ivapcztkasjfetntkzxy-auth-token';
  var REC_KEY = 'mq_attr_v1';
  var DONE_PREFIX = 'mq_attr_done_';
  var KEEP_MS = 30 * 86400000;
  var UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  var TAG_RE = /^[a-z_]{1,32}$/;

  function get(k){ try{ return localStorage.getItem(k); }catch(e){ return null; } }
  function set(k, v){ try{ localStorage.setItem(k, v); }catch(e){} }
  function del(k){ try{ localStorage.removeItem(k); }catch(e){} }

  function clean(s){
    s = String(s || '').toLowerCase().replace(/[^a-z0-9_.:-]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 40);
    return s || null;
  }

  var HOSTS = [
    ['t.co', 'x'], ['twitter.com', 'x'], ['x.com', 'x'],
    ['instagram.com', 'instagram'], ['facebook.com', 'facebook'], ['fb.com', 'facebook'],
    ['tiktok.com', 'tiktok'], ['reddit.com', 'reddit'], ['youtube.com', 'youtube'], ['youtu.be', 'youtube'],
    ['discord.com', 'discord'], ['snapchat.com', 'snapchat'], ['linkedin.com', 'linkedin'], ['lnkd.in', 'linkedin'],
    ['threads.net', 'threads'], ['whatsapp.com', 'whatsapp'], ['news.ycombinator.com', 'hackernews'],
    ['producthunt.com', 'producthunt'], ['fazier.com', 'fazier'],
    ['bing.com', 'search'], ['duckduckgo.com', 'search'], ['yahoo.com', 'search']
  ];
  function channelFromHost(host){
    host = String(host || '').toLowerCase().replace(/^www\./, '');
    if(!host || host === String(location.hostname).toLowerCase().replace(/^www\./, '')) return null;
    if(/(^|\.)google\.[a-z.]+$/.test(host)) return 'search';
    for(var i = 0; i < HOSTS.length; i++){
      var d = HOSTS[i][0];
      if(host === d || host.slice(-(d.length + 1)) === '.' + d) return HOSTS[i][1];
    }
    return clean('site:' + host);
  }

  // Same two link shapes app.js writes: ?ref=<22 chars>.d|.p  and  ?ref=<uuid>~<card>~<trigger>
  function parseRef(ref){
    var sm = /^([A-Za-z0-9_-]{22})\.([dp])$/.exec(ref);
    if(sm){
      var raw = atob(sm[1].replace(/-/g, '+').replace(/_/g, '/')), h = '';
      for(var k = 0; k < raw.length; k++) h += ('0' + raw.charCodeAt(k).toString(16)).slice(-2);
      var id = h.slice(0, 8) + '-' + h.slice(8, 12) + '-' + h.slice(12, 16) + '-' + h.slice(16, 20) + '-' + h.slice(20);
      return UUID_RE.test(id) ? { ch: 'share', ref: { u: id.toLowerCase(), c: sm[2] === 'd' ? 'daily_results' : 'pre_result', t: null } } : null;
    }
    var p = ref.split('~');
    if(p.length < 2) return null;
    if(p[0] === 'amb') return { ch: 'ambassador', ref: null };
    if(p[0] === 'widget') return { ch: 'widget', ref: null };
    if(p[0] === 'guest') return { ch: 'share_guest', ref: null };
    if(!UUID_RE.test(p[0])) return null;
    return { ch: 'share', ref: {
      u: p[0].toLowerCase(),
      c: TAG_RE.test(p[1]) ? p[1] : null,
      t: (p[2] && p[2] !== 'none' && TAG_RE.test(p[2])) ? p[2] : null
    } };
  }

  function readRec(){
    try{
      var r = JSON.parse(get(REC_KEY) || 'null');
      if(!r || !r.ch || !r.at || (Date.now() - r.at) > KEEP_MS){ del(REC_KEY); return null; }
      return r;
    }catch(e){ del(REC_KEY); return null; }
  }

  function capture(){
    var found = null;
    try{
      var q = new URLSearchParams(location.search);
      var ref = q.get('ref');
      if(ref) found = parseRef(ref);
      if(!found){
        var u = clean(q.get('utm_source') || q.get('src'));
        if(u) found = { ch: u, ref: null };
      }
      if(!found){
        var host = ''; try{ host = new URL(document.referrer).hostname; }catch(e){}
        var c = channelFromHost(host);
        if(c) found = { ch: c, ref: null };
      }
    }catch(e){}
    var cur = readRec();
    if(found){
      // First touch wins, except a "direct" placeholder can be upgraded by a real source.
      if(!cur || cur.ch === 'direct') set(REC_KEY, JSON.stringify({ ch: found.ch, ref: found.ref, at: Date.now() }));
    }else if(!cur){
      set(REC_KEY, JSON.stringify({ ch: 'direct', ref: null, at: Date.now() }));
    }
  }

  function readSession(){
    try{
      var s = JSON.parse(get(AUTH_KEY) || 'null');
      if(!s) return null;
      var token = s.access_token || (s.currentSession && s.currentSession.access_token);
      var uid = (s.user && s.user.id) || (s.currentSession && s.currentSession.user && s.currentSession.user.id);
      if(!token || !uid) return null;
      return { token: token, uid: uid, exp: s.expires_at || null };
    }catch(e){ return null; }
  }

  var inflight = false;
  // Returns true when there is nothing more to do (so the timer can stop).
  function tryClaim(){
    var rec = readRec();
    if(!rec) return true;
    var s = readSession();
    if(!s) return false;
    if(get(DONE_PREFIX + s.uid)) return true;
    if(s.exp && s.exp * 1000 < Date.now() + 5000) return false; // wait for the app to refresh the token
    if(inflight) return false;
    inflight = true;
    fetch(SUPABASE_URL + '/rest/v1/rpc/claim_signup_attribution', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'apikey': ANON_KEY, 'Authorization': 'Bearer ' + s.token },
      body: JSON.stringify({
        p_referrer: rec.ref ? rec.ref.u : null,
        p_card_type: rec.ref ? rec.ref.c : null,
        p_trigger: rec.ref ? rec.ref.t : null,
        p_channel: rec.ch
      })
    }).then(function(r){ return r.ok ? r.json() : null; }).then(function(j){
      inflight = false;
      if(j && (j.ok === true || j.reason === 'not_new')){
        set(DONE_PREFIX + s.uid, '1');
        if(j.ok === true) del(REC_KEY); // a new account used it up; the next visitor on this browser starts fresh
      }
    }).catch(function(){ inflight = false; });
    return false;
  }

  try{
    capture();
    if(!tryClaim()){
      var n = 0, t = setInterval(function(){
        n++;
        var finished = false;
        try{ finished = tryClaim(); }catch(e){ finished = true; }
        if(finished || n > 400) clearInterval(t); // about 20 minutes at 3s
      }, 3000);
    }
  }catch(e){ /* attribution must never affect the game */ }
})();
