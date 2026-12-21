/* v3 (Dec 17 night): Profile behaves like a tab; menu closes on outside tap */
(function(){
  if(window.__mqV3) return; window.__mqV3 = true;
  var $ = function(id){ return document.getElementById(id); };
  var phone = function(){ return window.matchMedia('(max-width:899px)').matches; };
  var bd = $('profile-modal-backdrop'), tab = $('mq-tab-profile');
  var prev = [];
  var de0 = document.documentElement;

  function isOpen(){ return !!bd && bd.style.display !== 'none' && getComputedStyle(bd).display !== 'none'; }
  function sync(){
    if(!bd) return;
    var open = isOpen();
    de0.classList.toggle('mq-profile-open', open); de0.classList.toggle('mq-lock', open);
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
    sb().rpc('my_notify_flags').maybeSingle().then(function(r){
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
    c.innerHTML = '<div class="mq-nc-t"><b>Notifications and emails</b><span>Reminders before picks lock, and your results</span></div><button type="button" id="mq-n-toggle" class="mq-sw on" role="switch" aria-checked="true" aria-label="Notifications and emails"><i></i></button>';
    host.appendChild(c);
    var b = c.querySelector('#mq-n-toggle'), on = true;
    function paint(){ b.classList.toggle('on', on); b.setAttribute('aria-checked', on); }
    function save(v){
      on = v; paint();
      sb().from('profiles').update({ notify_push: on, notify_morning_brief: on, notify_on_resolve: on }).eq('id', uid).then(function(){}, function(){});
      if(on) askPush(true);
    }
    function streakNow(){
      var n = 0;
      [].forEach.call(document.querySelectorAll('#profile-modal-stats > div'), function(d){ if(/current streak/i.test(d.textContent)){ n = parseInt((d.textContent.match(/\d[\d,]*/) || ['0'])[0].replace(/,/g, ''), 10) || 0; } });
      return n;
    }
    function confirmOff(){
      if(document.getElementById('mq-nc-ask')) return;
      var n = streakNow();
      var o = document.createElement('div'); o.id = 'mq-nc-ask'; o.className = 'mq-nc-back';
      o.innerHTML = '<div class="mq-nc-box" role="alertdialog" aria-labelledby="mq-nc-h"><h4 id="mq-nc-h">Turn off notifications?</h4><p>' + (n > 1 ? 'You have a ' + n + '-day streak going. ' : '') + 'Without reminders you will miss the lock time and the moment your results come in. Most players who keep them on never miss a day.</p><button type="button" class="mq-nc-keep">Keep them on</button><button type="button" class="mq-nc-off">Turn off anyway</button></div>';
      document.body.appendChild(o);
      o.querySelector('.mq-nc-keep').onclick = function(){ o.remove(); };
      o.querySelector('.mq-nc-off').onclick = function(){ o.remove(); save(false); };
      o.addEventListener('click', function(e){ if(e.target === o) o.remove(); });
    }
    sb().rpc('my_notify_flags').maybeSingle().then(function(r){
      if(r && r.data){ on = !!(r.data.notify_push || r.data.notify_morning_brief); paint(); }
    }, function(){});
    b.onclick = function(){ if(on) confirmOff(); else save(true); };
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
    var all = document.querySelectorAll('.mq-disc'), g = document.getElementById('goal-banner'), a = document.getElementById('mq-players');
    if(all.length > 1){ for(var i = 1; i < all.length; i++) all[i].remove(); }
    if(all.length) return;
    var d = g && g.querySelector('.gb-desc');
    if(d && d.parentNode) d.parentNode.insertBefore(mk(), d.nextSibling);
    else if(a) a.parentNode.insertBefore(mk(), a.nextSibling);
  }
  setInterval(put, 1500); setTimeout(put, 800);
})();

/* v3b (Dec 18): bottom bar shrinks on scroll, tidy invite row, pop culture and sports news only, giveaway popup, tap a player */
(function(){
  if(window.__mqV3b) return; window.__mqV3b = true;
  var de = document.documentElement;
  var $ = function(id){ return document.getElementById(id); };

  // Bottom bar: smaller while scrolling down, full size scrolling up. Never changes right as you tap it.
  var lastY = window.scrollY || 0, tick = false, acc = 0, hold = 0;
  var pn = document.querySelector('.pagenav');
  if(pn){ ['pointerdown', 'touchstart'].forEach(function(ev){ pn.addEventListener(ev, function(){ hold = Date.now() + 700; }, { passive: true }); }); }
  window.addEventListener('scroll', function(){
    if(tick) return; tick = true;
    requestAnimationFrame(function(){
      var y = window.scrollY || 0, d = y - lastY; lastY = y; tick = false;
      var f = document.querySelector('footer.site-foot');
      de.classList.toggle('mq-at-foot', !!f && f.getBoundingClientRect().top < window.innerHeight - 40);
      if(Date.now() < hold) return;
      if(y < 40){ de.classList.remove('mq-nav-min'); acc = 0; return; }
      acc = (d > 0) === (acc > 0) ? acc + d : d;
      de.classList.remove('mq-nav-min');
    });
  }, { passive: true });

  // No politics or heavy stories in the news ticker or news column.
  var HEAVY = /\b(trump|biden|harris|vance|congress|senate|senator|democrat\w*|republican\w*|gop|white\s+house|election\w*|governor|supreme\s+court|immigra\w*|tariffs?|ukraine|russia|putin|israel|gaza|hamas|iran|nato|war|military|police|shutdown|lawmakers?|legislat\w*|politic\w*|president|court\s+rul\w*|lawsuit|trial|arrest\w*|inflation|economy|stocks?|layoffs?|wall\s+street|betting|sportsbooks?|parlays?|odds|gambl\w*|fantasy\s+picks)\b/i;
  var OKHOST = /(^|\.)(espn\.com|sports\.yahoo\.com|bleacherreport\.com|cbssports\.com|si\.com|theathletic\.com|nfl\.com|nba\.com|mlb\.com|people\.com|eonline\.com|variety\.com|ew\.com|usmagazine\.com|tmz\.com|pagesix\.com|rollingstone\.com|billboard\.com|hollywoodreporter\.com|deadline\.com)$/i;
  var OKPATH = /\/(sports?|entertainment|celebrit(y|ies)|movies?|film|music|tv|television|nfl|nba|mlb|nhl|soccer|football|basketball|baseball|hockey|golf|tennis|culture)(\/|$)/i;
  function newsOk(it){
    var host = '', path = '';
    try{ var u = new URL(it.href); host = u.hostname.replace(/^www\./, ''); path = u.pathname; }catch(e){}
    if(HEAVY.test(it.textContent || '')) return false;
    return OKHOST.test(host) || OKPATH.test(path);
  }
  function tidy(){
    var b = $('mq-invite-btn');
    if(b && b.textContent !== 'Invite friends+200 each') b.innerHTML = '<span>Invite friends</span><span class="iv-g">+200 each</span>';
    var shown = 0;
    [].forEach.call(document.querySelectorAll('.news-ticker-item'), function(it){
      var ok = newsOk(it);
      it.style.display = ok ? '' : 'none';
      if(ok && it.closest('#news-ticker')) shown++;
    });
    de.classList.toggle('mq-tk-empty', !!$('news-ticker') && shown === 0);
    var a = $('auth-panel');
    var authOpen = !!a && a.style.display !== 'none' && getComputedStyle(a).display !== 'none';
    if(authOpen || !de.classList.contains('mq-profile-open')) de.classList.toggle('mq-lock', authOpen);
  }
  setInterval(tidy, 1500); setTimeout(tidy, 600);

  // First visit on the website: the free $10 giveaway, said plainly. Not shown inside the iPhone app.
  function signedIn(){ var s = $('nav-signed-in'); return !!s && s.style.display !== 'none'; }
  function prizePop(){
    if(window.__mqInApp || de.classList.contains('mq-in-app') || signedIn() || $('mq-pp')) return;
    try{ if(localStorage.getItem('mq_prize_pop_v1')) return; localStorage.setItem('mq_prize_pop_v1', String(Date.now())); }catch(e){ return; }
    var o = document.createElement('div'); o.id = 'mq-pp'; o.className = 'mq-pp'; o.setAttribute('role', 'dialog'); o.setAttribute('aria-label', 'Free daily giveaway');
    o.innerHTML = '<div class="mq-pp-c"><div class="mq-pp-k">Free daily giveaway</div><div class="mq-pp-a">$10</div><div class="mq-pp-h">Make 3 calls. Best score takes it.</div><div class="mq-pp-s">Unlocks when 30 players finish.</div><button type="button" class="mq-pp-b">Play free</button><div class="mq-pp-f">No purchase necessary. Visa e-gift card. US residents 18+, not Arizona. <a href="/official-rules">Official rules</a></div></div>';
    document.body.appendChild(o);
    var close = function(){ o.remove(); };
    o.querySelector('.mq-pp-b').onclick = close;
    o.addEventListener('click', function(e){ if(e.target === o) close(); });
  }
  setTimeout(prizePop, 3500);

  // Tap a player to see their stats (never their picks).
  function esc(t){ var d = document.createElement('div'); d.textContent = t == null ? '' : String(t); return d.innerHTML; }
  function row(k, v){ return v ? '<div class="mq-us-r"><span>' + esc(k) + '</span><span>' + esc(v) + '</span></div>' : ''; }
  function openUser(info){
    var old = $('mq-us'); if(old) old.remove();
    var o = document.createElement('div'); o.id = 'mq-us'; o.className = 'mq-us';
    o.innerHTML = '<div class="mq-us-c"><div class="mq-us-h"><div class="mq-us-av" id="mq-us-av">' + esc((info.name || '?').charAt(0).toUpperCase()) + '</div><div class="mq-us-n">' + esc(info.name) + '</div></div><div id="mq-us-rows">' + row('Rank', info.rank ? '#' + info.rank : '') + row('Points', info.pts) + row('Streak', info.streak) + '</div></div>';
    if(info.bg) o.querySelector('#mq-us-av').style.background = info.bg;
    document.body.appendChild(o);
    o.addEventListener('click', function(e){ if(e.target === o) o.remove(); });
    var s = window.mqSb; if(!s) return;
    var q = s.from('profiles').select('id,username,state,created_at,favorite_category').limit(1);
    q = info.uid ? q.eq('id', info.uid) : q.eq('username', info.name);
    q.then(function(r){
      var p = r && r.data && r.data[0]; var box = $('mq-us-rows'); if(!p || !box) return;
      var since = p.created_at ? new Date(p.created_at).toLocaleDateString('en-US', { month: 'short', year: 'numeric' }) : '';
      var fav = p.favorite_category === 'sports' ? 'Sports' : (p.favorite_category === 'pop_culture' ? 'Pop culture' : ''); box.innerHTML += row('Playing since', since) + row('Favorite', fav);
      var card = box.parentNode; if(card.querySelector('.mq-us-b')) return;
      var btn = document.createElement('button'); btn.type = 'button'; btn.className = 'mq-us-b'; btn.textContent = 'Add buddy'; card.appendChild(btn);
      s.auth.getSession().then(function(sr){
        var me = sr && sr.data && sr.data.session ? sr.data.session.user.id : null;
        if(!me){ btn.textContent = 'Log in to add buddy'; btn.onclick = function(){ var o2 = $('mq-us'); if(o2) o2.remove(); var lb = $('nav-login-btn'); if(lb) lb.click(); }; return; }
        if(me === p.id){ btn.remove(); return; }
        btn.onclick = function(){
          btn.disabled = true; btn.textContent = 'Sending...';
          s.from('buddy_requests').insert({ from_user_id: me, to_user_id: p.id, status: 'pending' }).then(function(res){
            btn.textContent = res && res.error ? 'Request already sent' : 'Request sent';
          }, function(){ btn.textContent = 'Try again'; btn.disabled = false; });
        };
      }, function(){ btn.remove(); });
    }, function(){});
  }
  document.addEventListener('click', function(e){
    var r = e.target.closest && e.target.closest('#page-leaderboard .brow, .bs-row[data-uid], .pv-u');
    if(!r || e.target.closest('button, a, input')) return;
    if(r.classList.contains('pv-u')){
      var vav = r.querySelector('.vtr-av');
      openUser({ name: r.textContent.trim(), uid: '', rank: '', pts: '', streak: '', bg: vav && vav.style ? vav.style.background : '' });
      return;
    }
    var nm = r.querySelector('.lb-name-text, .bs-name'); if(!nm) return;
    var rk = r.querySelector('.lb-rank'), pt = r.querySelector('.lb-pts b'), st = r.querySelector('.lb-streak'), av = r.querySelector('.lb-av');
    openUser({ name: nm.textContent.trim(), uid: r.getAttribute('data-uid'), rank: rk ? rk.textContent.trim() : '', pts: pt ? pt.textContent.trim() : '', streak: st ? st.textContent.trim() : '', bg: av && av.style ? av.style.background : '' });
  });
})();

/* v3f (Dec 20): crown follows the latest result (checked again every minute), strip height for the desktop tab bar */
(function(){
  if(window.__mqCrown2) return; window.__mqCrown2 = true;
  var IMG = 'url("data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' viewBox=\'0 0 26 16\'%3E%3Cpath d=\'M1 15L0 3l7 5 6-7 6 7 7-5-1 12z\' fill=\'%23F2B705\'/%3E%3C/svg%3E")';
  var last = null;
  function apply(u){
    var st = document.getElementById('mq-crown2');
    if(!st){ st = document.createElement('style'); st.id = 'mq-crown2'; document.head.appendChild(st); }
    st.textContent = '.av-initial[data-u="' + u + '"]{position:relative;display:inline-block}' +
      '.av-initial[data-u="' + u + '"]::before{content:"";position:absolute;left:50%;bottom:calc(100% - 3px);width:16px;height:11px;transform:translateX(-50%);background:' + IMG + ' center/contain no-repeat}' +
      ':has(> img.av-photo[data-u="' + u + '"]){position:relative}' +
      ':has(> img.av-photo[data-u="' + u + '"])::after{content:"";position:absolute;left:50%;top:0;width:18px;height:12px;transform:translateX(-50%);background:' + IMG + ' center/contain no-repeat}';
  }
  function refresh(){
    var s = window.mqSb; if(!s || !s.rpc) return;
    s.rpc('get_crown_holder').then(function(r){
      if(!r || r.error || !r.data) return;
      var u = String(r.data).trim().toLowerCase().replace(/["\\]/g, '\\$&');
      [].forEach.call(document.head.querySelectorAll('style'), function(e){
        if(e.id !== 'mq-crown2' && e.textContent.indexOf('bottom:calc(100% - 3px);width:16px;height:11px') > -1) e.remove();
      });
      if(u !== last){ last = u; apply(u); }
    }, function(){});
  }
  setTimeout(refresh, 2500); setInterval(refresh, 60000);
  document.addEventListener('visibilitychange', function(){ if(!document.hidden) refresh(); });
  function strip(){
    var el = document.getElementById('sched-today'); if(!el) return;
    document.documentElement.style.setProperty('--mq-strip-h', Math.round(el.getBoundingClientRect().height) + 'px');
  }
  setInterval(strip, 1500); setTimeout(strip, 800);
})();

/* v3g: in the app, tell whether the page is already pushed below the status bar (then no extra offset) */
(function(){
  function chk(){
    var de = document.documentElement; if(!de.classList.contains('mq-in-app')) return;
    var cut = (window.screen && screen.height ? screen.height : 0) - window.innerHeight;
    de.classList.toggle('mq-inset-web', cut < 50);
  }
  window.addEventListener('load', chk); window.addEventListener('resize', chk); setTimeout(chk, 300); setTimeout(chk, 1500);
})();

/* v3i: solid dark strips just outside the app's viewport so scrolled content never shows above the scores or under the bar */
(function(){
  ['t','b'].forEach(function(k){ if(!document.getElementById('mq-edge-'+k)){ var d=document.createElement('div'); d.id='mq-edge-'+k; document.body.appendChild(d); } });
})();

/* v3i test stamp: tiny label in the app so we can tell which code is running (remove once confirmed) */
(function(){
  if(!document.documentElement.classList.contains('mq-in-app') && !/[?&]stamp=1/.test(location.search)) { setTimeout(function(){ if(document.documentElement.classList.contains('mq-in-app')) add(); }, 800); return; }
  add();
  function add(){
    if(document.getElementById('mq-stamp')) return;
    var d = document.createElement('div'); d.id = 'mq-stamp';
    d.style.cssText = 'position:fixed;left:8px;bottom:6px;z-index:99999;background:#e5484d;color:#fff;font:700 11px/1 sans-serif;padding:4px 7px;border-radius:6px;pointer-events:none';
    var cut = (screen.height||0) - innerHeight;
    d.textContent = 'v3i  top:' + (document.getElementById('sched-today') ? Math.round(document.getElementById('sched-today').getBoundingClientRect().top) : '?') + ' cut:' + Math.round(cut);
    document.body.appendChild(d);
  }
})();
