/* Native app helpers. Does nothing in a normal browser; runs only inside the Marqit iOS/Android app (Capacitor). */
(function(){
  var C = window.Capacitor || {};
  // TEMP DEBUG (remove): show what the app reports, only in app-like webviews (never in normal Safari/Chrome).
  try{
    var dua = navigator.userAgent;
    if(window.Capacitor || (/iPhone|iPad|iPod/.test(dua) && !/Safari|CriOS|FxiOS/.test(dua))){
      var dbg = document.createElement('div');
      dbg.style.cssText = 'position:fixed;left:0;right:0;bottom:0;z-index:99999;background:#fff;color:#000;font:11px/1.3 monospace;padding:6px;word-break:break-all;';
      dbg.textContent = 'cap=' + !!window.Capacitor + ' native=' + (window.Capacitor && window.Capacitor.isNativePlatform ? window.Capacitor.isNativePlatform() : 'n/a') + ' platform=' + (window.Capacitor && window.Capacitor.getPlatform ? window.Capacitor.getPlatform() : 'n/a') + ' standalone=' + navigator.standalone + ' ua=' + dua;
      dbg.onclick = function(){ dbg.remove(); };
      document.addEventListener('DOMContentLoaded', function(){ document.body.appendChild(dbg); });
      if(document.readyState !== 'loading') document.body.appendChild(dbg);
    }
  }catch(e){}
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
  st.textContent = '#google-auth-btn, #hamburger-plus-btn, .pagenav-tab[data-page="plus"], #page-plus, #hamburger-handshake-btn { display:none !important; }';
  document.head.appendChild(st);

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
