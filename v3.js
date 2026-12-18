/* v3 (Dec 17 night): Profile behaves like a tab; menu closes on outside tap */
(function(){
  if(window.__mqV3) return; window.__mqV3 = true;
  var $ = function(id){ return document.getElementById(id); };
  var phone = function(){ return window.matchMedia('(max-width:899px)').matches; };
  var bd = $('profile-modal-backdrop'), tab = $('mq-tab-profile');
  var prev = [];

  function isOpen(){ return !!bd && bd.style.display !== 'none' && getComputedStyle(bd).display !== 'none'; }
  function sync(){
    if(!bd || !phone()) return;
    var open = isOpen();
    if(open){
      var nav = document.querySelector('nav'); window.scrollTo(0, 0);
      bd.style.setProperty('--mq-top', nav ? Math.max(0, Math.round(nav.getBoundingClientRect().bottom)) + 'px' : '0px');
      if(!prev.length){
        [].forEach.call(document.querySelectorAll('.pagenav-tab.active'), function(b){ if(b !== tab){ prev.push(b); b.classList.remove('active'); } });
      }
      if(tab) tab.classList.add('active');
    } else if(prev.length || (tab && tab.classList.contains('active'))){
      if(tab) tab.classList.remove('active');
      prev = [];
    }
  }
  if(bd) new MutationObserver(sync).observe(bd, { attributes: true, attributeFilter: ['style'] });

  // Another tab = leave the profile page.
  document.addEventListener('click', function(e){
    var b = e.target.closest && e.target.closest('.pagenav-tab');
    if(b && b !== tab && isOpen()){ var c = $('profile-modal-close'); if(c) c.click(); }
    var m = $('hamburger-menu');
    if(m && phone() && m.style.display !== 'none' && !m.contains(e.target) && !e.target.closest('#hamburger-btn')) m.style.display = 'none';
  }, true);
})();

/* v3 notifications (Dec 18): ask app players for push once, keep tokens fresh, and an on/off switch in Profile */
(function(){
  if(window.__mqNotif) return; window.__mqNotif = true;
  var C = window.Capacitor || {}, PN = (C.Plugins || {}).PushNotifications;
  var sb = function(){ return window.mqSb; };
  var uid = null;

  function me(){
    var s = sb(); if(!s || !s.auth) return Promise.resolve(null);
    return s.auth.getSession().then(function(r){ return r && r.data && r.data.session ? r.data.session.user.id : null; }).catch(function(){ return null; });
  }
  function saveToken(t){
    if(!uid || !t) return;
    var plat = 'ios'; try{ plat = C.getPlatform() === 'android' ? 'android' : 'ios'; }catch(e){}
    sb().from('push_tokens').upsert({ user_id: uid, platform: plat, token: t, updated_at: new Date().toISOString() }, { onConflict: 'user_id,platform' }).then(function(){}, function(){});
  }
  function register(){
    try{
      PN.addListener('registration', function(t){ saveToken(t && t.value); });
      PN.register();
    }catch(e){}
  }

  // Friendly pre-prompt (iOS only shows its own box once, so ask nicely first).
  function sheet(onYes){
    if(document.getElementById('mq-notif-sheet')) return;
    var d = document.createElement('div'); d.id = 'mq-notif-sheet';
    d.style.cssText = 'position:fixed;left:12px;right:12px;bottom:calc(76px + env(safe-area-inset-bottom));z-index:99999;background:#fff;color:#17191D;border-radius:16px;box-shadow:0 8px 30px rgba(0,0,0,.25);padding:16px;font-family:inherit;';
    d.innerHTML = '<div style="font-weight:800;font-size:16px;margin-bottom:4px">Never miss a pick</div><div style="font-size:14px;color:#4B4E55;margin-bottom:12px">Get a nudge before picks lock and when results are in. Turn off any time in Profile.</div><div style="display:flex;gap:8px"><button id="mq-n-yes" style="flex:1;background:#1F9D55;color:#fff;border:0;border-radius:10px;padding:11px;font-weight:800;font-size:15px">Turn on</button><button id="mq-n-no" style="flex:0 0 auto;background:#F1F0EA;color:#17191D;border:0;border-radius:10px;padding:11px 16px;font-weight:700;font-size:15px">Not now</button></div>';
    document.body.appendChild(d);
    d.querySelector('#mq-n-yes').onclick = function(){ d.remove(); onYes(); };
    d.querySelector('#mq-n-no').onclick = function(){ d.remove(); try{ localStorage.setItem('mqNotifLater', String(Date.now())); }catch(e){} };
  }
  function askPush(force){
    if(!PN || !window.__mqInApp) return;
    sb().from('profiles').select('notify_push').eq('id', uid).maybeSingle().then(function(r){
      if(force !== true && r && r.data && r.data.notify_push === false) return;
      askPush2();
    }, function(){ askPush2(); });
  }
  function askPush2(){
    PN.checkPermissions().then(function(p){
      var st = p && p.receive;
      if(st === 'granted'){ register(); return; }
      if(st !== 'prompt') return;
      var later = 0; try{ later = +localStorage.getItem('mqNotifLater') || 0; }catch(e){}
      if(Date.now() - later < 3 * 864e5) return;
      sheet(function(){
        PN.requestPermissions().then(function(r){ if(r && r.receive === 'granted') register(); }, function(){});
      });
    }, function(){});
  }

  // Profile switch (works for app push and website email).
  function profileCard(){
    var bd = document.getElementById('profile-modal-backdrop');
    if(!bd || !uid || document.getElementById('mq-notif-card')) return;
    var host = bd.firstElementChild || bd;
    var c = document.createElement('div'); c.id = 'mq-notif-card';
    c.style.cssText = 'margin:14px 16px;padding:14px 16px;border-radius:16px;background:#F7F6F1;display:flex;align-items:center;gap:12px;';
    c.innerHTML = '<div style="flex:1"><div style="font-weight:800;font-size:15px">Notifications and emails</div><div style="font-size:13px;color:#4B4E55">Pick reminders and results</div></div><button id="mq-n-toggle" role="switch" aria-checked="true" style="width:52px;height:30px;border-radius:15px;border:0;background:#1F9D55;position:relative;flex:0 0 auto"><span style="position:absolute;top:3px;left:25px;width:24px;height:24px;border-radius:50%;background:#fff;transition:left .15s"></span></button>';
    host.appendChild(c);
    var b = c.querySelector('#mq-n-toggle'), knob = b.firstChild, on = true;
    function paint(){ b.style.background = on ? '#1F9D55' : '#C9C8C0'; knob.style.left = on ? '25px' : '3px'; b.setAttribute('aria-checked', on); }
    sb().from('profiles').select('notify_push,notify_morning_brief').eq('id', uid).maybeSingle().then(function(r){
      if(r && r.data){ on = !!(r.data.notify_push || r.data.notify_morning_brief); paint(); }
    }, function(){});
    b.onclick = function(){
      on = !on; paint();
      sb().from('profiles').update({ notify_push: on, notify_morning_brief: on, notify_on_resolve: on }).eq('id', uid).then(function(){}, function(){});
      if(on) askPush(true);
    };
  }

  function boot(){
    me().then(function(id){
      if(!id) return;
      uid = id;
      setTimeout(askPush, 4000);
    });
  }
  setTimeout(boot, 2500);
  setInterval(function(){ if(!uid){ me().then(function(id){ if(id){ uid = id; setTimeout(askPush, 4000); } }); } else { profileCard(); } }, 2000);
})();

/* v3 app-store disclosure (Dec 18): in the iPhone app, the free giveaway says so next to the prize (Apple guideline 5.3.x) */
(function(){
  if(window.__mqDisc) return; window.__mqDisc = true;
  var TXT = 'Free daily giveaway. No purchase necessary. Not sponsored by or affiliated with Apple.';
  function mk(){ var s = document.createElement('div'); s.className = 'mq-disc'; s.textContent = TXT; s.style.cssText = 'font-size:11px;line-height:1.35;color:#4B4E55;padding:6px 14px 0;text-align:center;'; return s; }
  function put(){
    if(!document.documentElement.classList.contains('mq-in-app')) return;
    var a = document.getElementById('mq-players');
    if(a && !(a.nextElementSibling && a.nextElementSibling.className === 'mq-disc')) a.parentNode.insertBefore(mk(), a.nextSibling);
    var g = document.getElementById('goal-banner');
    if(g && !g.querySelector('.mq-disc')){ var d = g.querySelector('.gb-desc'); if(d && d.parentNode) d.parentNode.insertBefore(mk(), d.nextSibling); }
  }
  setInterval(put, 1500); setTimeout(put, 800);
})();
