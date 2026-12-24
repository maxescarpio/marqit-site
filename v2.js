// Owner changes, Dec 17 (v2): Profile in the bottom bar, buddies only, shorter prize line.
(function(){
  if(window.__mqV2) return; window.__mqV2 = true;
  var $ = function(id){ return document.getElementById(id); };
  var row = document.querySelector('.pagenav .pagenav-row');

  function tab(id, label, act){
    if(!row || $(id)) return;
    var b = document.createElement('button');
    b.type = 'button'; b.id = id; b.className = 'pagenav-tab'; b.textContent = label;
    b.addEventListener('click', function(e){ e.stopPropagation(); e.preventDefault(); act(); });
    row.appendChild(b);
  }
  function signedIn(){ var s = $('nav-signed-in'); return !!s && s.style.display !== 'none'; }
  tab('mq-tab-profile', 'Profile', function(){ var b = $(signedIn() ? 'profile-circle-btn' : 'nav-signup-btn'); if(b) b.click(); });

  var menu = $('hamburger-menu');
  if(menu && window.matchMedia('(max-width:899px)').matches){
    document.body.appendChild(menu);
    var out = document.createElement('button');
    out.type = 'button'; out.textContent = 'Sign out';
    var first = menu.querySelector('button');
    if(first) out.style.cssText = first.style.cssText;
    out.addEventListener('click', function(){ var b = document.getElementById('sign-out-btn'); if(b) b.click(); menu.style.display = 'none'; });
    out.id = 'mq-menu-signout';
    menu.appendChild(out);
  }

  var FOLLOW = /^\+?\s*(follow|following|followed|unfollow|follow back)$/i;
  var COPY = [[/the people you follow and your buddies/gi, 'your buddies'], [/people you follow/gi, 'your buddies'], [/Follow a friend/g, 'Add a buddy']];
  function clean(){
    var o = $('mq-menu-signout'); if(o){ var show = signedIn() ? '' : 'none'; if(o.style.display !== show) o.style.display = show; }
    [].forEach.call(document.querySelectorAll('button, a[role="button"]'), function(b){
      if(b.closest('#page-teams, #page-schedule')) return;
      var txt = (b.textContent || '').trim();
      // The big button shows once all three are picked.
      if(FOLLOW.test(txt) || /^Make your (three calls|last( \d)? calls?)$/.test(txt)) b.classList.add('mq-v2-gone');
      else if(b.classList.contains('mq-v2-gone')) b.classList.remove('mq-v2-gone');
    });
    [].forEach.call(document.querySelectorAll('p, .ex-sub'), function(p){
      if(p.children.length) return;
      var t = p.textContent, n = t;
      COPY.forEach(function(c){ n = n.replace(c[0], c[1]); });
      if(n !== t) p.textContent = n;
    });
    [].forEach.call(document.querySelectorAll('#profile-modal *'), function(e){
      if(!e.children.length && e.textContent.trim() === 'Golden stars' && e.parentNode) e.parentNode.classList.add('mq-v2-gone');
    });
    var tip = document.querySelector('button[aria-label="Dismiss tip"]');
    if(tip && tip.offsetParent !== null) tip.click();
    // No how-to popup before playing.
    [].forEach.call(document.querySelectorAll('button'), function(b){
      if(/^Got it, let me play$/.test((b.textContent || '').trim()) && b.offsetParent !== null) b.click();
    });
    var pz = document.querySelector('#mq-players.is-hunt .pz-text');
    if(pz && /^If 30 players/.test(pz.textContent)) pz.textContent = 'Best score wins if 30 finish.';
  }
  var t = null;
  new MutationObserver(function(){ if(!t) t = setTimeout(function(){ t = null; clean(); }, 150); }).observe(document.body, { childList: true, subtree: true, characterData: true });
  clean();

  // Ask for notifications right after picks are sent, not before (owner, Dec 17).
  function askPush(){
    var btn = $('notify-push-btn');
    if(!btn || !signedIn() || $('mq-push-ask') || !/^turn on/i.test((btn.textContent || '').trim())) return;
    try{
      if(window.Notification && Notification.permission === 'denied') return;
      var last = Number(localStorage.getItem('mq_push_ask') || 0);
      if(Date.now() - last < 7 * 864e5) return;
      localStorage.setItem('mq_push_ask', String(Date.now()));
    }catch(e){}
    var el = document.createElement('div');
    el.id = 'mq-push-ask';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-label', 'Notifications');
    el.innerHTML = '<span>Get your results?</span><button type="button" class="pa-no">Not now</button><button type="button" class="pa-yes">Turn on</button>';
    document.body.appendChild(el);
    el.querySelector('.pa-no').addEventListener('click', function(){ el.remove(); });
    el.querySelector('.pa-yes').addEventListener('click', function(){ btn.click(); el.remove(); });
  }
  document.addEventListener('click', function(e){
    var b = e.target.closest && e.target.closest('button');
    if(b && /^Submit your/.test((b.textContent || '').trim())) setTimeout(askPush, 2500);
  }, true);
})();

/* After signing in: refresh a stale screen, and catch Apple "Hide My Email" second accounts */
(function(){
  if(window.__mqAfterSignIn) return; window.__mqAfterSignIn = true;
  var tries = 0;
  function signedOutOnScreen(){ var s = document.getElementById('nav-signed-in'); return !s || s.style.display === 'none'; }
  function once(key){
    try{ if(sessionStorage.getItem(key)) return false; sessionStorage.setItem(key, '1'); return true; }catch(e){ return false; }
  }

  function hiddenEmail(user){
    if(!user || !/@privaterelay\.appleid\.com$/i.test(user.email || '')) return;
    if(Date.now() - new Date(user.created_at).getTime() > 10 * 60000 || !once('mq_relay_note')) return;
    var el = document.createElement('div');
    el.setAttribute('role', 'dialog');
    el.style.cssText = 'position:fixed;left:12px;right:12px;bottom:calc(env(safe-area-inset-bottom) + 90px);max-width:420px;margin:0 auto;z-index:100000;background:#14402F;color:#fff;border-radius:12px;padding:14px 16px;font-size:14px;line-height:1.4';
    el.innerHTML = '<strong>Already play Marqit?</strong><br>Apple hid your email, so this is a new account. Log in with Google or your email to get yours back.'
      + '<div style="display:flex;gap:8px;margin-top:10px"><button type="button" data-a="switch" style="flex:1;padding:10px;border:0;border-radius:8px;background:#fff;color:#14402F;font-weight:700">Use my account</button>'
      + '<button type="button" data-a="stay" style="flex:1;padding:10px;border:1px solid #A9CDBB;border-radius:8px;background:none;color:#fff">I\u2019m new</button></div>';
    document.body.appendChild(el);
    el.querySelector('[data-a="stay"]').addEventListener('click', function(){ el.remove(); });
    el.querySelector('[data-a="switch"]').addEventListener('click', function(){
      window.mqSb.auth.signOut().then(function(){ window.location.reload(); });
    });
  }

  function hook(){
    var sb = window.mqSb;
    if(!sb){ if(++tries < 40) setTimeout(hook, 250); return; }
    sb.auth.onAuthStateChange(function(event, session){
      if(!session) return;
      setTimeout(function(){ hiddenEmail(session.user); }, 1200);
      var app = false;
      try{ app = !!(window.Capacitor && window.Capacitor.isNativePlatform()); }catch(e){}
      if(app && event === 'SIGNED_IN') setTimeout(function(){
        if(signedOutOnScreen() && once('mq_signin_reload')) window.location.reload();
      }, 2500);
    });
  }
  hook();
})();

/* Hide the lock clock once it has run out */
setInterval(function(){
  [].forEach.call(document.querySelectorAll('.top-clock'), function(c){
    var v = c.querySelector('.tc-v');
    if(v) c.classList.toggle('mq-v2-off', v.textContent.trim() === '00:00:00');
  });
}, 1000);

/* v3 files load with a 5-minute cache key, so later design changes show up fast */
(function(){
  var k = Math.floor(Date.now() / 6e4);
  var l = document.createElement('link'); l.rel = 'stylesheet'; l.href = '/v3.css?k=' + k; document.head.appendChild(l);
  var s = document.createElement('script'); s.src = '/v3.js?k=' + k; document.body.appendChild(s);
})();

/* Dec 24: the Play page appears once, already in order, instead of boxes popping in one by one. Never hidden longer than 2.5s. */
(function(){
  if(window.__mqSettle || document.querySelector('#daily-questions-container .predict-card')) return; window.__mqSettle = true;
  var de = document.documentElement, t0 = Date.now();
  var s = document.createElement('style');
  s.textContent = 'html.mq-settle body :is(#mq-players,#daily-questions-container,#mq-sharecalls,#mq-getapp,#mq-invite-card,#mq-points,#play-friends,.play-extras){visibility:hidden !important}';
  document.head.appendChild(s); de.classList.add('mq-settle');
  var iv = setInterval(function(){
    var age = Date.now() - t0;
    var ready = age > 900 && document.querySelector('#daily-questions-container .predict-card') && document.getElementById('mq-players') && document.getElementById('mq-king');
    if(ready || age > 2500){ clearInterval(iv); de.classList.remove('mq-settle'); }
  }, 100);
})();
