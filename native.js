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

  // Builds with the SocialLogin plugin sign in natively (auth.js), so Google can show there.
  var nativeAuth = false;
  try{ nativeAuth = capApp && C.isPluginAvailable('SocialLogin'); }catch(e){}
  if(nativeAuth) document.documentElement.classList.add('mq-native-auth');

  // App-store rules: no web-paid subscription (Marqit+), no web Google sign-in, no "bets" wording inside the app.
  var st = document.createElement('style');
  st.textContent = 'html:not(.mq-native-auth) #google-auth-btn, #hamburger-plus-btn, .pagenav-tab[data-page="plus"], #page-plus { display:none !important; } details.cmt .cmt-body, details.cmt .cmt-chev, details.cmt .cmt-sum > span:first-child { display:none !important; }';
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
    // The app shell (contentInset: always) already pads for the status bar, so the page must not add the safe area again.
    '.sched-today{padding-top:0 !important;margin-top:0 !important;}details.cmt,.cmt{display:none !important;}nav{padding-top:6px !important;}.q-heart{display:none !important;}' +
    'body::before{display:none !important;}.pagenav{top:0 !important;}.thread-top{padding-top:12px !important;}#mq-nudge-banner{top:12px !important;}.mq-ptr{top:8px !important;}' +
    '.mq-lg-host u{font-weight:800;text-shadow:0 1px 1px rgba(0,0,0,.35);}';
  document.head.appendChild(st2);
  // People photos in the app come only from Wikimedia Commons (free licenses, credited under Menu > Photo credits).
  // The website stores its own photo per question; when that photo is not from Commons, look the person up on Wikipedia.
  var wikiNames = {}, wikiHas = {}, wikiBusy = false, wikiTimer = null;
  function wikiCacheGet(name){ try{ var v = JSON.parse(localStorage.getItem('mqWiki2:' + name) || 'null'); if(v && v.t > Date.now() - 7 * 864e5) return v; }catch(e){} return null; }
  function wikiCacheSet(name, url){ try{ localStorage.setItem('mqWiki2:' + name, JSON.stringify({ u: url, t: Date.now() })); }catch(e){} }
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
        if(res && res.data) res.data.forEach(function(v){ wikiNames[v.question_id] = v.subject_name || null; wikiHas[v.question_id] = /^https:\/\/((upload|thumb)\.wikimedia\.org\/|playmarqit\.com\/question-photos\/)/i.test(v.subject_image_url || ''); });
      }
      for(var i = 0; i < cards.length; i++){
        var card = cards[i], row = card.querySelector('.mq-qrow');
        var name = wikiNames[card.getAttribute('data-question-id')];
        if(wikiHas[card.getAttribute('data-question-id')]) continue;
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


  // Older app builds: Google is hidden, so email is the only way in. Make it the main button and fix the "No password with Google" note.
  function polishAppSignup(){
    if(nativeAuth) return;
    try{
      var b = document.getElementById('show-email-form-btn');
      if(b && !b.getAttribute('data-app')){
        b.setAttribute('data-app', '1');
        b.textContent = 'Continue with email';
      }
      var n = document.querySelector('.auth-time');
      if(n && !n.getAttribute('data-app')){
        n.setAttribute('data-app', '1');
        n.innerHTML = '<strong>Under 20 seconds.</strong> Just your email. We send a code, no password.<br>By continuing you confirm you&rsquo;re 18+.';
      }
    }catch(e){}
  }
  try{ new MutationObserver(polishAppSignup).observe(document.documentElement, { childList: true, subtree: true }); }catch(e){}
  polishAppSignup();

  // Guard against doubled top spacing on iPhone: the ticker should sit just under the status bar.
  function fixTopGap(){
    try{
      if(document.documentElement.classList.contains('mq-inset-web')) return;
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

  // Three steps before an account is deleted: what you lose, then a final warning, then type DELETE.
  function askDeleteSteps(){
    return new Promise(function(resolve){
      var ov = document.createElement('div');
      ov.style.cssText = 'position:fixed;inset:0;z-index:100002;background:rgba(0,0,0,.78);display:flex;align-items:center;justify-content:center;padding:20px;';
      var box = document.createElement('div');
      box.style.cssText = 'background:#1B1E24;color:#E4E7EC;border:1px solid #2a2e37;border-radius:16px;max-width:380px;width:100%;padding:22px 20px 14px;font:500 15px/1.45 Barlow,system-ui,sans-serif;';
      ov.appendChild(box); document.body.appendChild(ov);
      function done(v){ ov.remove(); resolve(v); }
      function btn(label, kind, fn){
        var b = document.createElement('button'); b.type = 'button'; b.textContent = label;
        var base = 'display:block;width:100%;border:0;border-radius:10px;padding:14px;margin-top:10px;font:700 16px Barlow,system-ui,sans-serif;cursor:pointer;';
        b.style.cssText = base + (kind === 'keep' ? 'background:#1F9D55;color:#fff;' : kind === 'danger' ? 'background:none;color:#e5646a;border:1px solid #5a2a2d;' : 'background:none;color:#8d929d;');
        b.addEventListener('click', fn); box.appendChild(b); return b;
      }
      function head(t, body){
        box.innerHTML = '';
        var h = document.createElement('div'); h.textContent = t; h.style.cssText = "font:800 26px/1.05 'Big Shoulders Display',sans-serif;text-transform:uppercase;color:#fff;margin-bottom:10px;"; box.appendChild(h);
        var p = document.createElement('div'); p.innerHTML = body; p.style.cssText = 'color:#a3a8b2;'; box.appendChild(p);
      }
      function step1(){
        head('Leave Marqit?', 'You will lose your <b style="color:#fff">streak</b>, your <b style="color:#fff">points and rank</b>, your <b style="color:#fff">history of picks</b> and your <b style="color:#fff">giveaway entries</b>.');
        btn('Keep my account', 'keep', function(){ done(false); });
        btn('Continue', 'quiet', step2);
      }
      function step2(){
        head('This cannot be undone', 'Everything is erased for good. We cannot restore it. A new account starts again at zero, with no streak and no points.<br><br>Just need a break? Turn off notifications instead and keep everything.');
        btn('Keep my account', 'keep', function(){ done(false); });
        btn('I still want to delete', 'quiet', step3);
      }
      function step3(){
        head('Last step', 'Type <b style="color:#fff">DELETE</b> to permanently delete your account.');
        var inp = document.createElement('input'); inp.type = 'text'; inp.autocapitalize = 'characters'; inp.autocomplete = 'off'; inp.placeholder = 'DELETE';
        inp.style.cssText = 'width:100%;box-sizing:border-box;margin-top:12px;padding:13px;font:600 16px Barlow,system-ui,sans-serif;background:#14161b;color:#fff;border:1px solid #343944;border-radius:10px;';
        box.appendChild(inp);
        btn('Keep my account', 'keep', function(){ done(false); });
        var del = btn('Delete forever', 'danger', function(){ if(inp.value.trim().toUpperCase() === 'DELETE') done(true); });
        del.disabled = true; del.style.opacity = '.45';
        inp.addEventListener('input', function(){ var ok = inp.value.trim().toUpperCase() === 'DELETE'; del.disabled = !ok; del.style.opacity = ok ? '1' : '.45'; });
      }
      step1();
    });
  }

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
      if(!(await askDeleteSteps())) return;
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
    var CC = { 'cc-josh-hart-2023.jpg': 'Josh Hart - 52977163784 (cropped).jpg', 'cc-ceedee-lamb-2026-12-27.jpg': 'CeeDee Lamb (51786759428) (1).jpg', 'cc-derrick-white-2026-12-28.jpg': 'Celtics at Wizards 2024-12-036 (White).jpg', 'cc-neemias-queta-2026-12-28.jpg': 'Celtics at Wizards 2024-12-022 (cropped).jpg' };
    var cm = /\/question-photos\/(cc-[a-z0-9-]+\.jpg)/i.exec(src || '');
    if(cm && CC[cm[1].toLowerCase()]){ var nm = CC[cm[1].toLowerCase()]; return { name: nm + (/ceedee/.test(cm[1]) ? ' (cropped; CC BY-SA 2.0)' : /white|queta/.test(cm[1]) ? ' (cropped; CC BY-SA 4.0)' : ' (cropped; CC BY 2.0)'), url: 'https://commons.wikimedia.org/wiki/File:' + encodeURIComponent(nm.replace(/ /g, '_')) }; }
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
      a.style.cssText = 'display:block;padding:8px 0;color:#5DC998;text-decoration:none;border-top:1px solid #2B3140;word-break:break-word;';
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
    var vl = document.createElement('div'); vl.id = 'mq-ver';
    var vm = /native\.js\?v=([^&"']+)/.exec(document.documentElement.innerHTML);
    vl.textContent = 'App version ' + (vm ? vm[1] : '?');
    vl.style.cssText = 'padding:6px 10px 10px;font-size:11px;color:#6B7280;';
    menu.appendChild(vl);
  }
  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function(){ setTimeout(addCreditsButton, 600); });
  else setTimeout(addCreditsButton, 600);

  // Keep the system's own picture sharing (iPhone) for the share pop-up; the plugin below only sends text.
  try{
    var sysShare = navigator.share, sysCan = navigator.canShare;
    if(sysShare && sysCan && window.File && sysCan.call(navigator, { files: [new File([''], 'a.png', { type: 'image/png' })] })) window.mqFileShare = function(d){ return sysShare.call(navigator, d); };
  }catch(e){}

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

  // A playmarqit.com link (like the sign-in link in an email) opened the app: load that exact page inside the app.
  if(P.App && P.App.addListener){
    P.App.addListener('appUrlOpen', function(e){
      try{
        var u = new URL(e.url);
        if(/(^|\.)playmarqit\.com$/.test(u.hostname)) window.location.href = u.pathname + u.search + u.hash;
      }catch(err){}
    });
  }
})();

/* Friend installs the app from an invite link: the website copied the group code. When they tap the Join box, offer it. */
(function(){
  if(!window.__mqInApp) return;
  document.addEventListener('focusin', function(e){
    var el = e.target;
    if(!el || el.id !== 'join-group-input' || el.value) return;
    try{
      if(!navigator.clipboard || !navigator.clipboard.readText) return;
      navigator.clipboard.readText().then(function(t){
        t = (t || '').trim();
        if(/^[A-Za-z0-9_-]{6,12}$/.test(t) && !el.value){
          el.value = t.toUpperCase();
          el.dispatchEvent(new Event('input', { bubbles: true }));
        }
      }).catch(function(){});
    }catch(err){}
  }, true);
})();
