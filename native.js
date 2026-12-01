/* Native app helpers. Does nothing in a normal browser; runs only inside the Marqit iOS/Android app (Capacitor). */
(function(){
  var C = window.Capacitor || {};
  // In the Marqit iOS app (WKWebView) the user agent has no "Safari" token and the page is not a home-screen web app.
  var uaApp = false;
  try{ uaApp = /iPhone|iPad|iPod/.test(navigator.userAgent) && !/Safari|CriOS|FxiOS/.test(navigator.userAgent) && !navigator.standalone && !window.matchMedia('(display-mode: standalone)').matches; }catch(e){}
  var capApp = false;
  try{ capApp = !!(C.isNativePlatform && C.isNativePlatform()); }catch(e){}
  if(!capApp && !uaApp) return;
  window.__mqInApp = true;
  document.documentElement.classList.add('mq-in-app');
  var P = C.Plugins || {};

  // App-store rules: no web-paid subscription (Marqit+), no Google sign-in, no "bets" wording inside the app.
  var st = document.createElement('style');
  st.textContent = '#google-auth-btn, #hamburger-plus-btn, .pagenav-tab[data-page="plus"], #page-plus, #hamburger-handshake-btn { display:none !important; } details.cmt .cmt-body, details.cmt .cmt-chev, details.cmt .cmt-sum > span:first-child { display:none !important; }';
  document.head.appendChild(st);

  // No third-party images in the app: drop real team logos (ESPN) and posters (TMDB); the made-up letter badges show instead.
  // Push notifications are not part of v1, so the "Turn on push notifications" row is hidden too.
  function stripThirdParty(){
    document.querySelectorAll('img.mq-tlg, img[src*="espncdn.com"], img[src*="image.tmdb.org"]').forEach(function(im){
      var p = im.parentNode; im.remove();
      if(p && p.classList) p.classList.remove('has-logo');
    });
    var pb = document.getElementById('notify-push-btn');
    if(pb && pb.style.display !== 'none'){
      var prev = pb.previousElementSibling;
      if(prev && /^\s*notifications\s*$/i.test(prev.textContent || '')) prev.style.display = 'none';
      pb.style.display = 'none';
    }
  }
  try{ new MutationObserver(stripThirdParty).observe(document.documentElement, { childList: true, subtree: true }); }catch(e){}
  stripThirdParty();

  // Glossy made-up team badges in place of team logos (real logos are trademarks).
  var st2 = document.createElement('style');
  st2.textContent =
    '.mq-lg-host{background-image:linear-gradient(145deg,rgba(255,255,255,.26),rgba(0,0,0,.26)) !important;box-shadow:inset 0 0 0 1.5px rgba(255,255,255,.32) !important;}' +
    '.sched-today{padding-top:0 !important;}.q-heart{display:none !important;}' +
    '.mq-lg-host u{font-weight:800;text-shadow:0 1px 1px rgba(0,0,0,.35);}';
  document.head.appendChild(st2);
  // People photos in the app come only from Wikimedia Commons (free licenses, credited under Menu > Photo credits).
  // The website stores its own photo per question; when that photo is not from Commons, look the person up on Wikipedia.
  var wikiNames = {}, wikiBusy = false, wikiTimer = null;
  function wikiCacheGet(name){ try{ var v = JSON.parse(localStorage.getItem('mqWiki:' + name) || 'null'); if(v && v.t > Date.now() - 7 * 864e5) return v; }catch(e){} return null; }
  function wikiCacheSet(name, url){ try{ localStorage.setItem('mqWiki:' + name, JSON.stringify({ u: url, t: Date.now() })); }catch(e){} }
  async function wikiPhoto(name){
    var c = wikiCacheGet(name); if(c) return c.u;
    var url = '';
    try{
      var r = await fetch('https://en.wikipedia.org/w/api.php?action=query&redirects=1&prop=pageimages&piprop=thumbnail&pithumbsize=240&format=json&origin=*&titles=' + encodeURIComponent(name));
      var j = await r.json();
      var pages = j && j.query && j.query.pages; var pg = pages && pages[Object.keys(pages)[0]];
      var src = pg && pg.thumbnail && pg.thumbnail.source;
      // Only freely licensed Commons files (Wikipedia's own logos and posters are not free).
      if(src && /^https:\/\/(?:upload|thumb)\.wikimedia\.org\/wikipedia\/commons\//i.test(src)) url = src;
    }catch(e){ return ''; }
    if(!url){
      try{
        var r2 = await fetch('https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrnamespace=6&gsrlimit=6&gsrsearch=' + encodeURIComponent(name + ' filetype:bitmap') + '&prop=imageinfo&iiprop=url|mime&iiurlwidth=500&format=json&origin=*');
        var j2 = await r2.json(), pgs = j2 && j2.query && j2.query.pages || {};
        var last = name.split(/\s+/).pop().toLowerCase();
        var best = Object.keys(pgs).map(function(k){ return pgs[k]; }).sort(function(a, b){ return a.index - b.index; }).filter(function(p){
          var ii = p.imageinfo && p.imageinfo[0]; return ii && /jpeg/.test(ii.mime || '') && (p.title || '').toLowerCase().indexOf(last) >= 0 && !/(logo|signature|autograph|stats|card)/i.test(p.title);
        })[0];
        if(best) url = best.imageinfo[0].thumburl || '';
      }catch(e){}
    }
    wikiCacheSet(name, url);
    return url;
  }
  async function applyWikiPhotos(){
    if(wikiBusy) return;
    wikiBusy = true;
    try{
      var sb = window.mqSb; if(!sb) return;
      var cards = [].slice.call(document.querySelectorAll('.predict-card[data-question-id]')).filter(function(c){
        var r = c.querySelector('.mq-qrow'); return r && !r.querySelector('.mq-photo') && !r.getAttribute('data-wiki') && !c.querySelector('.mq-matchup');
      });
      if(!cards.length) return;
      var need = cards.map(function(c){ return c.getAttribute('data-question-id'); }).filter(function(id){ return !(id in wikiNames); });
      if(need.length){
        var res = await sb.rpc('get_question_visuals', { p_ids: need });
        need.forEach(function(id){ wikiNames[id] = null; });
        if(res && res.data) res.data.forEach(function(v){ wikiNames[v.question_id] = v.subject_name || null; });
      }
      for(var i = 0; i < cards.length; i++){
        var card = cards[i], row = card.querySelector('.mq-qrow');
        var name = wikiNames[card.getAttribute('data-question-id')];
        if(!row || !name || row.querySelector('.mq-photo')) continue;
        row.setAttribute('data-wiki', '1');
        var url = await wikiPhoto(name);
        if(!url || row.querySelector('.mq-photo')) continue;
        var tile = row.querySelector('.mq-tile');
        var d = document.createElement('div');
        d.className = 'mq-photo is-left';
        d.innerHTML = '<div class="mq-photo-img"><img alt="" loading="lazy" referrerpolicy="no-referrer"></div>';
        var im = d.querySelector('img');
        im.addEventListener('error', function(){ var p = this.closest('.mq-photo'); if(p){ var t = p.parentNode && p.parentNode.querySelector('.mq-tile'); if(t) t.style.display = ''; p.remove(); } });
        im.src = url;
        if(tile) tile.style.display = 'none';
        row.insertBefore(d, row.firstChild);
      }
    }catch(e){} finally { wikiBusy = false; }
  }
  function queueWiki(){ clearTimeout(wikiTimer); wikiTimer = setTimeout(applyWikiPhotos, 400); }
  try{ new MutationObserver(queueWiki).observe(document.documentElement, { childList: true, subtree: true }); }catch(e){}
  queueWiki();

  // Team matchups: a photo strip of each team's home city (free Wikimedia Commons photos) above the team badges.
  var CITY = {
    'Hawks':'Atlanta','Falcons':'Atlanta','Braves':'Atlanta','Celtics':'Boston','Bruins':'Boston','Red Sox':'Boston','Patriots':'Boston',
    'Nets':'Brooklyn','Hornets':'Charlotte, North Carolina','Bulls':'Chicago','Bears':'Chicago','Blackhawks':'Chicago','Cubs':'Chicago','White Sox':'Chicago',
    'Cavaliers':'Cleveland','Cavs':'Cleveland','Browns':'Cleveland','Guardians':'Cleveland','Mavericks':'Dallas','Mavs':'Dallas','Cowboys':'Dallas','Stars':'Dallas','Rangers':'Arlington, Texas',
    'Nuggets':'Denver','Broncos':'Denver','Avalanche':'Denver','Rockies':'Denver','Pistons':'Detroit','Lions':'Detroit','Red Wings':'Detroit','Tigers':'Detroit',
    'Warriors':'San Francisco','49ers':'San Francisco','Sharks':'San Jose, California','Rockets':'Houston','Texans':'Houston','Astros':'Houston',
    'Pacers':'Indianapolis','Colts':'Indianapolis','Clippers':'Los Angeles','Lakers':'Los Angeles','Rams':'Los Angeles','Chargers':'Los Angeles','Dodgers':'Los Angeles','Angels':'Anaheim, California','Ducks':'Anaheim, California',
    'Grizzlies':'Memphis, Tennessee','Heat':'Miami','Dolphins':'Miami','Marlins':'Miami','Bucks':'Milwaukee','Brewers':'Milwaukee',
    'Timberwolves':'Minneapolis','Wolves':'Minneapolis','Vikings':'Minneapolis','Twins':'Minneapolis','Wild':'Saint Paul, Minnesota',
    'Pelicans':'New Orleans','Saints':'New Orleans','Knicks':'New York City','Islanders':'New York City','Mets':'New York City','Yankees':'New York City',
    'Thunder':'Oklahoma City','Magic':'Orlando, Florida','76ers':'Philadelphia','Sixers':'Philadelphia','Eagles':'Philadelphia','Flyers':'Philadelphia','Phillies':'Philadelphia',
    'Suns':'Phoenix, Arizona','Diamondbacks':'Phoenix, Arizona','Trail Blazers':'Portland, Oregon','Blazers':'Portland, Oregon','Spurs':'San Antonio','Padres':'San Diego',
    'Raptors':'Toronto','Maple Leafs':'Toronto','Blue Jays':'Toronto','Jazz':'Salt Lake City','Mammoth':'Salt Lake City','Wizards':'Washington, D.C.','Commanders':'Washington, D.C.','Capitals':'Washington, D.C.','Nationals':'Washington, D.C.',
    'Ravens':'Baltimore','Orioles':'Baltimore','Bills':'Buffalo, New York','Sabres':'Buffalo, New York','Bengals':'Cincinnati','Reds':'Cincinnati','Packers':'Green Bay, Wisconsin',
    'Jaguars':'Jacksonville, Florida','Chiefs':'Kansas City, Missouri','Royals':'Kansas City, Missouri','Raiders':'Las Vegas','Golden Knights':'Las Vegas','Steelers':'Pittsburgh','Penguins':'Pittsburgh','Pirates':'Pittsburgh',
    'Seahawks':'Seattle','Kraken':'Seattle','Mariners':'Seattle','Buccaneers':'Tampa, Florida','Bucs':'Tampa, Florida','Lightning':'Tampa, Florida','Titans':'Nashville, Tennessee','Predators':'Nashville, Tennessee',
    'Flames':'Calgary','Oilers':'Edmonton','Canadiens':'Montreal','Senators':'Ottawa','Canucks':'Vancouver','Jets':'','Blues':'St. Louis','Hurricanes':'Raleigh, North Carolina','Blue Jackets':'Columbus, Ohio','Devils':'Newark, New Jersey'
  };
  CITY['Jets'] = ''; // New York Jets vs Winnipeg Jets: skip rather than guess
  var cityBusy = false, cityTimer = null;
  function cityCacheGet(c){ try{ var v = JSON.parse(localStorage.getItem('mqCity:' + c) || 'null'); if(v && v.t > Date.now() - 14 * 864e5) return v; }catch(e){} return null; }
  async function cityPhotos(cities){
    var out = {}, need = [];
    cities.forEach(function(c){ var v = cityCacheGet(c); if(v) out[c] = v.u; else need.push(c); });
    if(need.length){
      try{
        var r = await fetch('https://en.wikipedia.org/w/api.php?action=query&redirects=1&prop=pageimages&piprop=thumbnail&pithumbsize=520&format=json&origin=*&titles=' + encodeURIComponent(need.join('|')));
        var j = await r.json(), q = j && j.query || {};
        var back = {}; (q.normalized || []).forEach(function(n){ back[n.to] = n.from; });
        var red = {}; (q.redirects || []).forEach(function(n){ red[n.to] = n.from; });
        Object.keys(q.pages || {}).forEach(function(k){
          var pg = q.pages[k], src = pg.thumbnail && pg.thumbnail.source, orig = red[pg.title] || pg.title; orig = back[orig] || orig;
          var ok = src && /^https:\/\/(?:upload|thumb)\.wikimedia\.org\/wikipedia\/commons\//i.test(src) && !/(map|flag|seal|logo|location|coat|emblem|locator|icon)/i.test(src.split('/').pop());
          var c = need.indexOf(orig) >= 0 ? orig : need.filter(function(n){ return n.toLowerCase() === (orig || '').toLowerCase(); })[0];
          if(c){ out[c] = ok ? src : ''; try{ localStorage.setItem('mqCity:' + c, JSON.stringify({ u: out[c], t: Date.now() })); }catch(e){} }
        });
      }catch(e){}
    }
    return out;
  }
  var st3 = document.createElement('style');
  st3.textContent =
    '.mq-hero{display:flex;height:84px;border-radius:12px;overflow:hidden;margin:0 0 10px;position:relative;background:#0f141b}' +
    '.mq-hero>div{flex:1;background-size:cover;background-position:center;position:relative;min-width:0}' +
    '.mq-hero>div+div{border-left:2px solid rgba(0,0,0,.55)}' +
    '.mq-hero:after{content:"";position:absolute;inset:0;background:linear-gradient(180deg,rgba(8,12,18,.05),rgba(8,12,18,.55))}';
  document.head.appendChild(st3);
  async function applyCityHeroes(){
    if(cityBusy) return; cityBusy = true;
    try{
      var ms = [].slice.call(document.querySelectorAll('.mq-matchup')).filter(function(m){ return !m.previousElementSibling || !m.previousElementSibling.classList.contains('mq-hero'); }).filter(function(m){ return !m.getAttribute('data-hero'); });
      if(!ms.length) return;
      var want = {};
      ms.forEach(function(m){ [].slice.call(m.querySelectorAll('.mq-team span')).forEach(function(sp){ var c = CITY[(sp.textContent || '').trim()]; if(c) want[c] = 1; }); });
      var photos = await cityPhotos(Object.keys(want));
      ms.forEach(function(m){
        m.setAttribute('data-hero', '1');
        var urls = [].slice.call(m.querySelectorAll('.mq-team span')).map(function(sp){ var c = CITY[(sp.textContent || '').trim()]; return c && photos[c] || ''; });
        var have = urls.filter(Boolean); if(!have.length) return;
        if(have.length === 1) urls = [have[0], have[0]];
        var h = document.createElement('div'); h.className = 'mq-hero';
        urls.forEach(function(u){ var d = document.createElement('div'); d.style.backgroundImage = 'url("' + u + '")'; h.appendChild(d); });
        m.parentNode.insertBefore(h, m);
      });
    }catch(e){} finally { cityBusy = false; }
  }
  function queueCity(){ clearTimeout(cityTimer); cityTimer = setTimeout(applyCityHeroes, 400); }
  try{ new MutationObserver(queueCity).observe(document.documentElement, { childList: true, subtree: true }); }catch(e){}
  queueCity();

  // Guard against doubled top spacing on iPhone: the ticker should sit just under the status bar.
  function fixTopGap(){
    try{
      var t = document.getElementById('sched-today') || document.querySelector('.sched-today');
      if(!t) return;
      t.style.marginTop = '0px';
      var top = t.getBoundingClientRect().top + (window.scrollY || 0);
      if(top > 66) t.style.marginTop = (-(top - 56)) + 'px';
    }catch(e){}
  }
  window.addEventListener('load', function(){ setTimeout(fixTopGap, 300); setTimeout(fixTopGap, 1500); });
  window.addEventListener('orientationchange', function(){ setTimeout(fixTopGap, 400); });

  // Self-update: when the app comes back to the front, reload if the site has newer scripts or styles.
  (function(){
    var NAMES = ['native.js', 'app.min.js', 'style.css', 'refresh.css'];
    function versions(text){
      var o = {};
      NAMES.forEach(function(n){
        var i = text.indexOf('/' + n + '?v=');
        if(i < 0) return;
        var rest = text.slice(i + n.length + 4);
        o[n] = rest.split(/["'&\s]/)[0];
      });
      return o;
    }
    var loaded = versions(document.documentElement.outerHTML), busy = false;
    async function check(){
      if(busy) return; busy = true;
      try{
        var r = await fetch('/?cb=' + Date.now(), { cache: 'no-store' });
        var now = versions(await r.text());
        var changed = Object.keys(loaded).some(function(k){ return now[k] && now[k] !== loaded[k]; });
        if(changed) location.reload();
      }catch(e){} finally { busy = false; }
    }
    document.addEventListener('visibilitychange', function(){ if(document.visibilityState === 'visible') check(); });
    window.addEventListener('pageshow', function(){ check(); });
    setTimeout(check, 2500);
  })();

  // The "peek" teaser under each question is a Marqit+ upsell. Hide the whole teaser block (the card's direct child holding the peek button).
  function hideUpsells(){
    document.querySelectorAll('.mqp-peek-btn').forEach(function(b){
      var el = b;
      while(el.parentElement && !(el.parentElement.classList && el.parentElement.classList.contains('predict-card'))) el = el.parentElement;
      if(el !== b || el.parentElement) el.style.display = 'none';
    });
  }
  try{ new MutationObserver(hideUpsells).observe(document.documentElement, { childList: true, subtree: true }); }catch(e){}
  hideUpsells();

  // Delete account (required by Apple 5.1.1(v)). Shown in the menu only when signed in.
  function addDeleteButton(){
    var menu = document.getElementById('hamburger-menu');
    var sb = window.mqSb;
    if(!menu || !sb || document.getElementById('delete-account-btn')) return;
    var btn = document.createElement('button');
    btn.type = 'button'; btn.id = 'delete-account-btn'; btn.textContent = 'Delete account';
    btn.style.cssText = 'display:none; width:100%; text-align:left; background:none; border:none; padding:10px; font-size:14px; font-weight:600; color:#c0392b; cursor:pointer; border-radius:8px;';
    menu.appendChild(btn);
    var show = function(){ sb.auth.getSession().then(function(r){ btn.style.display = (r.data && r.data.session) ? 'block' : 'none'; }); };
    var toggle = document.getElementById('hamburger-btn');
    document.addEventListener('click', function(){ setTimeout(show, 0); }, true);
    show();
    btn.addEventListener('click', async function(){
      if(!confirm('Delete your Marqit account? This permanently removes your account, picks and streak. It cannot be undone.')) return;
      btn.disabled = true; btn.textContent = 'Deleting…';
      var res = await sb.functions.invoke('delete-account');
      if(res.error || (res.data && res.data.error)){
        btn.disabled = false; btn.textContent = 'Delete account';
        alert('Could not delete your account. Please try again or email help@playmarqit.com.');
        return;
      }
      try{ await sb.auth.signOut(); }catch(e){}
      try{ localStorage.clear(); }catch(e){}
      location.href = '/';
    });
  }
  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function(){ setTimeout(addDeleteButton, 500); });
  else setTimeout(addDeleteButton, 500);

  // Photo credits (Wikimedia Commons photos are freely licensed; most ask for a credit and a link to the file page).
  function commonsFile(src){
    var CC = { 'cc-josh-hart-2023.jpg': 'Josh Hart - 52977163784 (cropped).jpg' };
    var cm = /\/question-photos\/(cc-[a-z0-9-]+\.jpg)/i.exec(src || '');
    if(cm && CC[cm[1].toLowerCase()]){ var nm = CC[cm[1].toLowerCase()]; return { name: nm + ' (cropped; CC BY 2.0)', url: 'https://commons.wikimedia.org/wiki/File:' + encodeURIComponent(nm.replace(/ /g, '_')) }; }
    var m = /^https:\/\/(?:upload|thumb)\.wikimedia\.org\/wikipedia\/commons\/(?:thumb\/)?[0-9a-f]\/[0-9a-f]{2}\/([^\/?#]+)/i.exec(src || '');
    if(!m) return null;
    var name; try{ name = decodeURIComponent(m[1]); }catch(e){ name = m[1]; }
    return { name: name.replace(/_/g, ' '), url: 'https://commons.wikimedia.org/wiki/File:' + encodeURIComponent(name.replace(/ /g, '_')) };
  }
  function openCredits(){
    if(document.getElementById('mq-credits')) return;
    var seen = {}, items = [];
    document.querySelectorAll('.mq-photo img').forEach(function(im){
      var f = commonsFile(im.getAttribute('src')); if(f && !seen[f.url]){ seen[f.url] = 1; items.push(f); }
    });
    var ov = document.createElement('div'); ov.id = 'mq-credits';
    ov.style.cssText = 'position:fixed;inset:0;z-index:99999;background:rgba(0,0,0,.72);display:flex;align-items:center;justify-content:center;padding:20px;';
    var box = document.createElement('div');
    box.style.cssText = 'background:#1B1E24;color:#E4E7EC;border-radius:16px;max-width:420px;width:100%;max-height:80vh;overflow:auto;padding:20px;font:500 14px/1.45 Barlow,system-ui,sans-serif;';
    var h = document.createElement('div'); h.textContent = 'Photo credits'; h.style.cssText = 'font-weight:700;font-size:18px;margin-bottom:8px;';
    var p = document.createElement('p'); p.style.cssText = 'margin:0 0 12px;color:#9AA1AD;';
    p.textContent = 'Photos of people come from Wikimedia Commons and are shared under free licenses. Tap a photo for its author and license.';
    box.appendChild(h); box.appendChild(p);
    if(!items.length){ var none = document.createElement('p'); none.textContent = 'No photos on this screen right now.'; none.style.color = '#9AA1AD'; box.appendChild(none); }
    items.forEach(function(f){
      var a = document.createElement('a'); a.href = f.url; a.target = '_blank'; a.rel = 'noopener'; a.textContent = f.name;
      a.style.cssText = 'display:block;padding:8px 0;color:#F6C430;text-decoration:none;border-top:1px solid #2B3140;word-break:break-word;';
      box.appendChild(a);
    });
    var close = document.createElement('button'); close.type = 'button'; close.textContent = 'Close';
    close.style.cssText = 'margin-top:14px;width:100%;padding:11px;border-radius:10px;border:1px solid #3A4152;background:#262A31;color:#E4E7EC;font-weight:600;font-size:15px;';
    close.addEventListener('click', function(){ ov.remove(); });
    ov.addEventListener('click', function(e){ if(e.target === ov) ov.remove(); });
    box.appendChild(close); ov.appendChild(box); document.body.appendChild(ov);
  }
  function addCreditsButton(){
    var menu = document.getElementById('hamburger-menu');
    if(!menu || document.getElementById('photo-credits-btn')) return;
    var b = document.createElement('button');
    b.type = 'button'; b.id = 'photo-credits-btn'; b.textContent = 'Photo credits';
    b.style.cssText = 'display:block; width:100%; text-align:left; background:none; border:none; padding:10px; font-size:14px; font-weight:600; color:inherit; cursor:pointer; border-radius:8px;';
    b.addEventListener('click', function(){ openCredits(); });
    menu.appendChild(b);
  }
  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function(){ setTimeout(addCreditsButton, 600); });
  else setTimeout(addCreditsButton, 600);

  // Native share sheet (the Android WebView has no navigator.share).
  if(P.Share){
    navigator.canShare = function(d){ return !!d && !d.files; }; // text/link only
    navigator.share = function(d){
      d = d || {};
      return P.Share.share({ title: d.title, text: d.text, url: d.url, dialogTitle: d.title || 'Share' });
    };
  }

  // Light haptic tap on prediction/answer buttons, stronger on a lock-in.
  if(P.Haptics){
    document.addEventListener('click', function(e){
      var b = e.target.closest && e.target.closest('.predict-card button, .mq-share-btn, [data-haptic]');
      if(!b) return;
      try{ P.Haptics.impact({ style: 'LIGHT' }); }catch(err){}
    }, true);
  }
})();
