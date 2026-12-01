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

  // Our own look in place of photos and logos: a clean monogram circle (initials) on each question about a person,
  // and glossy made-up team badges. No third-party images.
  var st2 = document.createElement('style');
  st2.textContent =
    '.mq-mono{flex:none;width:46px;height:46px;border-radius:50%;display:flex;align-items:center;justify-content:center;color:#fff;font-weight:800;font-size:16px;letter-spacing:.03em;' +
      'background-image:linear-gradient(145deg,rgba(255,255,255,.24),rgba(0,0,0,.28));box-shadow:0 0 0 2px var(--line, #2B3140), inset 0 0 0 2px rgba(255,255,255,.16);text-shadow:0 1px 1px rgba(0,0,0,.35);}' +
    '.mq-lg-host{background-image:linear-gradient(145deg,rgba(255,255,255,.26),rgba(0,0,0,.26)) !important;box-shadow:inset 0 0 0 1.5px rgba(255,255,255,.32) !important;}' +
    '.mq-lg-host u{font-weight:800;text-shadow:0 1px 1px rgba(0,0,0,.35);}';
  document.head.appendChild(st2);
  var MONO_COLORS = ['#C8553D','#2E86AB','#3C9D6B','#8E5BB5','#D9962A','#C2456B','#4A6FA5','#2F9C95'];
  function monoText(name){
    var w = String(name || '').replace(/[^A-Za-z0-9 \-']/g, '').trim().split(/\s+/).filter(Boolean);
    if(!w.length) return '';
    if(w.length === 1) return w[0].slice(0, 2).toUpperCase();
    return (w[0].charAt(0) + w[w.length - 1].charAt(0)).toUpperCase();
  }
  function monoColor(name){ var h = 0; for(var i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) >>> 0; return MONO_COLORS[h % MONO_COLORS.length]; }
  var monoNames = {}, monoBusy = false, monoTimer = null;
  async function applyMono(){
    if(monoBusy) return;
    monoBusy = true;
    try{
      var sb = window.mqSb; if(!sb) return;
      var cards = [].slice.call(document.querySelectorAll('.predict-card[data-question-id]')).filter(function(c){
        var r = c.querySelector('.mq-qrow'); return r && !r.querySelector('.mq-mono') && !r.querySelector('.mq-photo') && !c.querySelector('.mq-matchup');
      });
      if(!cards.length) return;
      var need = cards.map(function(c){ return c.getAttribute('data-question-id'); }).filter(function(id){ return !(id in monoNames); });
      if(need.length){
        var res = await sb.rpc('get_question_visuals', { p_ids: need });
        need.forEach(function(id){ monoNames[id] = null; });
        if(res && res.data) res.data.forEach(function(v){ monoNames[v.question_id] = v.subject_name || null; });
      }
      cards.forEach(function(card){
        var name = monoNames[card.getAttribute('data-question-id')];
        var row = card.querySelector('.mq-qrow');
        if(!name || !row || row.querySelector('.mq-mono')) return;
        var text = monoText(name); if(!text) return;
        var tile = row.querySelector('.mq-tile'); if(tile) tile.remove();
        var m = document.createElement('div');
        m.className = 'mq-mono'; m.textContent = text; m.style.backgroundColor = monoColor(name);
        row.insertBefore(m, row.firstChild);
      });
    }catch(e){} finally { monoBusy = false; }
  }
  function queueMono(){ clearTimeout(monoTimer); monoTimer = setTimeout(applyMono, 250); }
  try{ new MutationObserver(queueMono).observe(document.documentElement, { childList: true, subtree: true }); }catch(e){}
  queueMono();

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
