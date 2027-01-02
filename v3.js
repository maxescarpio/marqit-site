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
    if(document.getElementById('mq-pp') || document.getElementById('mq-ach-info')){ setTimeout(function(){ sheet(onYes); }, 2000); return; }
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
    de.classList.toggle('mq-tk-empty', !!$('news-ticker') && !!document.querySelector('#news-ticker .news-ticker-item') && shown === 0);
    var a = $('auth-panel');
    var authOpen = !!a && a.style.display !== 'none' && getComputedStyle(a).display !== 'none';
    if(authOpen || !de.classList.contains('mq-profile-open')) de.classList.toggle('mq-lock', authOpen);
  }
  setInterval(tidy, 1500); setTimeout(tidy, 600);

  // First visit on the website: the free $10 giveaway, said plainly. Shown in the iPhone app too.
  function signedIn(){ var s = $('nav-signed-in'); return !!s && s.style.display !== 'none'; }
  function prizePop(){
    if(signedIn() || $('mq-pp')) return;
    try{ if(localStorage.getItem('mq_prize_pop_v2')) return; localStorage.setItem('mq_prize_pop_v2', String(Date.now())); }catch(e){ return; }
    var o = document.createElement('div'); o.id = 'mq-pp'; o.className = 'mq-pp'; o.setAttribute('role', 'dialog'); o.setAttribute('aria-label', 'Welcome to Marqit');
    o.innerHTML = '<div class="mq-pp-c"><div class="mq-pp-k">Welcome to Marqit</div><div class="mq-pp-t">Pick YES or NO on 3 daily questions.</div><div class="mq-pp-w">Win prizes.</div><button type="button" class="mq-pp-b">Play free</button><div class="mq-pp-f">No purchase necessary. Visa e-gift card. US residents 18+, not Arizona. <a href="/official-rules">Official rules</a></div></div>';
    document.body.appendChild(o);
    var close = function(){ o.remove(); };
    o.querySelector('.mq-pp-b').onclick = close;
    o.addEventListener('click', function(e){ if(e.target === o) close(); });
  }
  // Show it only when the calls are on screen and nothing else is open; one popup at a time, no flash.
  var calmTries = 0;
  function calm(){
    var a = $('auth-panel'), rs = $('results-sheet');
    if(a && a.style.display !== 'none' && getComputedStyle(a).display !== 'none') return false;
    if(de.classList.contains('mq-profile-open')) return false;
    if(rs && !rs.hidden && getComputedStyle(rs).display !== 'none') return false;
    if(document.querySelector('#mq-notif-sheet, .mq-nc-back, #mq-us, #mq-ach-info, [role="dialog"][aria-modal="true"]:not([hidden])')) return false;
    return !!document.querySelector('.mq-qrow, .predict-card');
  }
  setTimeout(function waitCalm(){
    if(signedIn()) return;
    if(calm() || ++calmTries > 30){ if(calm()) prizePop(); return; }
    setTimeout(waitCalm, 700);
  }, 2500);

  // After sign-up: a short "how it works" card, three taps, so nobody wonders what the game is. Same corner as the welcome card.
  function howPop(){
    if(!signedIn() || $('mq-ht') || $('mq-pp')) return;
    try{ if(localStorage.getItem('mq_howto_v1')) return; localStorage.setItem('mq_howto_v1', String(Date.now())); }catch(e){ return; }
    var steps = [
      ['1 of 3', 'Make 3 calls a day.', 'YES or NO on real sports, pop culture and news events. Same three for everyone.'],
      ['2 of 3', 'Right calls earn points.', 'Go 3 for 3 for a +100 bonus.'],
      ['3 of 3', 'Beat the lock.', 'Calls close before each event. Top score wins the daily prize.']
    ];
    var i = 0;
    var o = document.createElement('div'); o.id = 'mq-ht'; o.className = 'mq-pp'; o.setAttribute('role', 'dialog'); o.setAttribute('aria-label', 'How Marqit works');
    document.body.appendChild(o);
    function paint(){
      var st = steps[i], last = i === steps.length - 1;
      o.innerHTML = '<div class="mq-pp-c"><div class="mq-pp-k">How it works \u00b7 ' + st[0] + '</div><div class="mq-pp-t">' + st[1] + '</div><div class="mq-pp-w" style="color:#C3C7D0;font-size:15px;font-weight:500;line-height:1.4">' + st[2] + '</div><button type="button" class="mq-pp-b">' + (last ? 'Got it' : 'Next') + '</button></div>';
      o.querySelector('.mq-pp-b').onclick = function(){ if(last) o.remove(); else { i++; paint(); } };
    }
    paint();
  }
  (function waitHow(){
    var tries = 0;
    (function t(){
      if(!signedIn()){ if(++tries < 120) setTimeout(t, 1000); return; }
      if(calm()){ setTimeout(howPop, 1200); return; }
      if(++tries < 120) setTimeout(t, 800);
    })();
  })();

  // Tap a player to see their stats (never their picks).
  function esc(t){ var d = document.createElement('div'); d.textContent = t == null ? '' : String(t); return d.innerHTML; }
  function row(k, v){ return v ? '<div class="mq-us-r"><span>' + esc(k) + '</span><span>' + esc(v) + '</span></div>' : ''; }
  function levelName(p){ var l = [['Rookie',0],['Starter',750],['Analyst',2000],['Scout',4500],['Pro',9000],['All-Star',17000],['Expert',30000],['Master',55000],['Hall of Famer',95000],['Legend',170000]], n = l[0][0]; l.forEach(function(x){ if(p >= x[1]) n = x[0]; }); return n; }
  function openUser(info){
    var old = $('mq-us'); if(old) old.remove();
    var o = document.createElement('div'); o.id = 'mq-us'; o.className = 'mq-us';
    var ini = esc((info.name || '?').charAt(0).toUpperCase());
    o.innerHTML = '<div class="mq-us-c" role="dialog" aria-modal="true" aria-label="Player"><button type="button" class="mq-us-x" aria-label="Close">&times;</button>' +
      '<div class="mq-us-h"><div class="mq-us-av" id="mq-us-av">' + ini + '</div><div><div class="mq-us-n">' + esc(info.name) + '</div><div class="mq-us-sub" id="mq-us-sub"></div></div></div>' +
      '<div class="mq-us-grid" id="mq-us-grid">' +
        '<div><b>' + esc(info.rank || '-') + '</b><span>Rank</span></div>' +
        '<div><b>' + esc(info.pts || '-') + '</b><span>Points</span></div>' +
        '<div><b>' + esc((info.streak || '-').replace(/[^\d]/g, '') || '-') + '</b><span>Streak</span></div>' +
        '<div><b id="mq-us-ach">-</b><span>Badges</span></div>' +
      '</div><div id="mq-us-rows"></div><div class="mq-us-act" id="mq-us-act"></div></div>';
    if(info.bg) o.querySelector('#mq-us-av').style.background = info.bg;
    document.body.appendChild(o);
    function close(){ o.remove(); }
    o.addEventListener('click', function(e){ if(e.target === o || e.target.closest('.mq-us-x')) close(); });
    var s = window.mqSb; if(!s) return;
    var q = s.from('profiles').select('id,username,state,created_at,favorite_category,avatar_color,avatar_emoji').limit(1);
    q = info.uid ? q.eq('id', info.uid) : q.eq('username', info.name);
    q.then(function(r){
      var p = r && r.data && r.data[0]; var box = $('mq-us-rows'); if(!p || !box) return;
      var av = $('mq-us-av');
      if(av){ if(p.avatar_color) av.style.background = p.avatar_color; if(p.avatar_emoji) av.textContent = p.avatar_emoji; }
      var since = p.created_at ? new Date(p.created_at).toLocaleDateString('en-US', { month: 'short', year: 'numeric' }) : '';
      var fav = p.favorite_category === 'sports' ? 'Sports' : (p.favorite_category === 'pop_culture' ? 'Pop culture' : '');
      var sub = $('mq-us-sub'); if(sub) sub.textContent = [p.state, since ? 'Since ' + since : ''].filter(Boolean).join(' \u00b7 ');
      box.innerHTML = row('Favorite', fav);
      s.rpc('public_player_record', { p_username: p.username }).then(function(rr){
        var d = rr && rr.data; var b2 = $('mq-us-rows'); if(!d || !b2) return;
        var g = $('mq-us-grid');
        if(g){ var bs = g.querySelectorAll('b');
          bs[0].textContent = d.total_points ? '#' + d.rank : '-';
          bs[1].textContent = Number(d.total_points || 0).toLocaleString('en-US');
          bs[2].textContent = String(d.current_streak || 0); }
        var names = { sports: 'Sports', pop_culture: 'Pop culture', news: 'News' };
        var h = row('Accuracy', d.calls ? Math.round(d.accuracy_pct) + '%' : 'No results yet') +
          row('Calls right', d.calls ? d.correct + ' of ' + d.calls : '') +
          row('Level', levelName(d.total_points || 0)) +
          row('Best streak', d.longest_streak ? d.longest_streak + (d.longest_streak === 1 ? ' day' : ' days') : '');
        (d.by_category || []).forEach(function(c){
          if(c.calls) h += row(names[c.category] || c.category, Math.round(100 * c.correct / c.calls) + '% \u00b7 ' + c.correct + ' of ' + c.calls);
        });
        b2.innerHTML = h + b2.innerHTML;
      }, function(){});
      s.from('user_achievements').select('achievement_key').eq('user_id', p.id).then(function(ar){
        var n = ar && ar.data ? ar.data.length : 0; var e = $('mq-us-ach'); if(e) e.textContent = String(n);
      }, function(){});
      var act = $('mq-us-act'); if(!act || act.querySelector('.mq-us-b')) return;
      var btn = document.createElement('button'); btn.type = 'button'; btn.className = 'mq-us-b'; btn.textContent = 'Ask to be buddies'; act.appendChild(btn);
      s.auth.getSession().then(function(sr){
        var me = sr && sr.data && sr.data.session ? sr.data.session.user.id : null;
        if(!me){ btn.textContent = 'Log in to add buddies'; btn.onclick = function(){ close(); var lb = $('nav-login-btn'); if(lb) lb.click(); }; return; }
        if(me === p.id){ btn.remove(); return; }
        s.from('buddies').select('buddy_id').eq('user_id', me).eq('buddy_id', p.id).limit(1).then(function(br){
          if(br && br.data && br.data.length){ btn.textContent = 'Already buddies'; btn.disabled = true; }
        }, function(){});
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
    if(!r || r.classList.contains('mq-guest') || e.target.closest('button, a, input')) return;
    if(r.classList.contains('pv-u')){
      var vav = r.querySelector('.vtr-av');
      var nmc = r.cloneNode(true), ic = nmc.querySelector('.vtr-av'); if(ic) ic.remove();
      openUser({ name: nmc.textContent.trim(), uid: '', rank: '', pts: '', streak: '', bg: vav && vav.style ? vav.style.background : '' });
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
      '.mq-avw[data-avu="' + u + '"]{position:relative}' +
      '.mq-avw[data-avu="' + u + '"]::after{content:"";position:absolute;left:50%;top:0;width:18px;height:12px;transform:translateX(-50%);background:' + IMG + ' center/contain no-repeat}';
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

/* v3j: pin the scores strip where it really sits at rest, in any app/web-view geometry, and paint over anything that scrolls above it */
(function(){
  var de = document.documentElement;
  function measure(){
    if(!de.classList.contains('mq-in-app')) return;
    var st = document.getElementById('sched-today'); if(!st) return;
    if((window.scrollY || 0) > 2) return;
    var prev = st.style.position; st.style.setProperty('position','relative','important');
    var t = Math.round(st.getBoundingClientRect().top);
    st.style.removeProperty('position'); if(prev) st.style.position = prev;
    de.style.setProperty('--mq-st', '0px'); /* the app's scroll port is already below the status bar: any measured offset doubles it */
  }
  setTimeout(measure, 400); setTimeout(measure, 1500); window.addEventListener('load', function(){ setTimeout(measure, 300); });
})();


/* v3o (Dec 21): tap an achievement to see what it means */
(function(){
  if(window.__mqAchInfo) return; window.__mqAchInfo = true;
  document.addEventListener('click', function(e){
    var b = e.target.closest && e.target.closest('.mq-achievement-badge');
    if(!b || document.getElementById('mq-ach-info')) return;
    var lab = b.querySelector('.mq-ach-badge-label'), ic = b.querySelector('.mq-ach-badge-icon');
    var earned = b.classList.contains('earned');
    var desc = (b.getAttribute('title') || b.getAttribute('data-desc') || '').replace(/\s*\(not yet earned\)\s*$/i, '').trim();
    if(!b.getAttribute('data-desc') && desc) b.setAttribute('data-desc', desc);
    b.removeAttribute('title');
    var o = document.createElement('div'); o.id = 'mq-ach-info'; o.className = 'mq-ai';
    o.setAttribute('role', 'dialog'); o.setAttribute('aria-modal', 'true');
    o.innerHTML = '<div class="mq-ai-c"><div class="mq-ai-i"></div><div class="mq-ai-n"></div><div class="mq-ai-s"></div><div class="mq-ai-d"></div><button type="button" class="mq-ai-b">Got it</button></div>';
    o.querySelector('.mq-ai-i').innerHTML = ic ? ic.innerHTML : '';
    o.querySelector('.mq-ai-n').textContent = lab ? lab.textContent : 'Achievement';
    var s = o.querySelector('.mq-ai-s'); s.textContent = earned ? 'Earned' : 'Not earned yet'; s.className = 'mq-ai-s ' + (earned ? 'on' : 'off');
    o.querySelector('.mq-ai-d').textContent = desc || 'Keep playing to unlock this one.';
    if(!earned) o.querySelector('.mq-ai-i').classList.add('off');
    document.body.appendChild(o);
    var close = function(){ o.remove(); };
    o.querySelector('.mq-ai-b').onclick = close;
    o.addEventListener('click', function(ev){ if(ev.target === o) close(); });
  }, true);
})();

/* v3o: the prize card's Invite button carries the player's own link, so friends are credited */
(function(){
  if(window.__mqPzInv) return; window.__mqPzInv = true;
  document.addEventListener('click', function(e){
    var b = e.target.closest && e.target.closest('#mq-pl-invite'); if(!b) return;
    var s = window.mqSb; if(!s || !s.auth) return;
    e.stopImmediatePropagation(); e.preventDefault();
    s.auth.getSession().then(function(r){
      var u = r && r.data && r.data.session ? r.data.session.user.id : null;
      var url = location.origin + '/' + (u ? '?ref=' + u + '~invite~prize' : '');
      var left = (b.parentNode.querySelector('.pz-cnt small') || {}).textContent;
      var txt = 'Three quick yes/no calls a day. Play with me and we both get 200 points.';
      var done = function(){ b.textContent = 'Link copied'; setTimeout(function(){ b.textContent = 'Invite a friend'; }, 2000); };
      if(navigator.share){ navigator.share({ title: 'Play Marqit with me', text: txt, url: url }).catch(function(){}); }
      else if(navigator.clipboard){ navigator.clipboard.writeText(txt + ' ' + url).then(done, function(){ window.prompt('Copy your invite link', url); }); }
      else window.prompt('Copy your invite link', url);
    }, function(){});
  }, true);
})();

/* v3y: pop-up when someone is waiting on you (buddy / rival / group requests) */
(function(){
  if(window.__mqReqPop) return; window.__mqReqPop = true;
  var $ = function(i){ return document.getElementById(i); };
  function signedIn(){ var s = $('nav-signed-in'); return !!s && s.style.display !== 'none'; }
  function busy(){ return !!document.querySelector('#mq-pp,#mq-ht,#mq-us,#mq-notif-sheet,#mq-welcome,.mq-pp'); }
  function esc(t){ var d = document.createElement('div'); d.textContent = t == null ? '' : String(t); return d.innerHTML; }
  var shown = false;
  function check(){
    var s = window.mqSb; if(!s || shown) return;
    s.auth.getSession().then(function(r){
      var ses = r && r.data && r.data.session; if(!ses) return;
      s.from('buddy_requests').select('id, profiles!buddy_requests_from_user_id_fkey(username)').eq('to_user_id', ses.user.id).eq('status', 'pending').then(function(res){
        var rows = res && res.data || []; if(!rows.length || shown) return;
        try{ var k = 'mq_reqpop_' + rows[0].id; if(sessionStorage.getItem(k)) return; sessionStorage.setItem(k, '1'); }catch(e){}
        shown = true; show(rows, s);
      }, function(){});
    }, function(){});
  }
  function show(rows, s){
    var o = document.createElement('div'); o.id = 'mq-reqpop'; o.className = 'mq-pp';
    var i = 0;
    function paint(){
      var r = rows[i], nm = (r.profiles && r.profiles.username) || 'Someone';
      o.innerHTML = '<div class="mq-pp-c" role="dialog" aria-modal="true" style="position:relative"><button type="button" class="mq-rq-x" aria-label="Close">&times;</button><div class="mq-pp-k">Buddy request</div><div class="mq-pp-t">' + esc(nm) + ' wants to be your buddy</div><div class="mq-rq-row"><button type="button" class="mq-pp-b" data-a="yes">Approve</button><button type="button" class="mq-rq-no" data-a="no">Decline</button></div></div>';
    }
    function next(){ i++; if(i >= rows.length){ o.remove(); var l = window.loadPendingRequests; if(typeof l === 'function') try{ l(); }catch(e){} return; } paint(); }
    o.addEventListener('click', function(e){
      if(e.target === o || e.target.closest('.mq-rq-x')){ o.remove(); return; }
      var b = e.target.closest('button[data-a]'); if(!b) return;
      b.disabled = true;
      var id = rows[i].id;
      var p = b.getAttribute('data-a') === 'yes' ? s.rpc('accept_buddy_request', { p_request_id: id }) : s.from('buddy_requests').update({ status: 'declined' }).eq('id', id);
      p.then(function(res){
        if(res && res.error){
          b.disabled = false;
          var msg = /5 buddies/i.test(res.error.message || '') ? 'You already have 5 buddies. Remove one in your Profile to add this person.' : 'Could not do that right now. Try again.';
          var n = o.querySelector('.mq-rq-err'); if(!n){ n = document.createElement('div'); n.className = 'mq-rq-err'; o.querySelector('.mq-rq-row').insertAdjacentElement('afterend', n); }
          n.textContent = msg; return;
        }
        next();
      }, function(){ next(); });
    });
    paint(); document.body.appendChild(o);
  }
  var tries = 0;
  (function t(){
    if(!signedIn() || !window.mqSb){ if(++tries < 90) setTimeout(t, 1000); return; }
    if(busy()){ if(++tries < 90) setTimeout(t, 1500); return; }
    setTimeout(function(){ if(busy()){ shown = false; tries++; setTimeout(t, 2000); } else check(); }, 2500);
  })();
})();

/* v3 challenge (Dec 22): "Challenge a friend" on every call you've made. Shares YOUR pick on ONE question; the link opens that question for them. */
(function(){
  if(window.__mqChallenge) return; window.__mqChallenge = true;
  var uidCache = null;
  function uid(cb){
    if(uidCache) return cb(uidCache);
    var s = window.mqSb; if(!s) return cb(null);
    s.auth.getSession().then(function(r){ uidCache = r && r.data && r.data.session ? r.data.session.user.id : null; cb(uidCache); }, function(){ cb(null); });
  }
  function track(n){ try{ if(window.mqTrack) window.mqTrack(n); }catch(e){} }
  function qText(card){ var p = card.querySelector('.ticket-q'); return p ? p.textContent.trim() : ''; }
  function mount(){
    if(!uidCache) uid(function(){});
    [].forEach.call(document.querySelectorAll('.predict-card[data-question-id]'), function(card){
      var yes = card.classList.contains('pick-yes'), no = card.classList.contains('pick-no');
      var has = card.querySelector('.mq-challenge');
      if(!(yes || no)){ if(has) has.remove(); return; }
      var side = yes ? 'YES' : 'NO';
      if(has){ if(has.getAttribute('data-side') === side) return; has.remove(); }
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'mq-challenge'; b.setAttribute('data-side', side);
      b.textContent = 'Challenge a friend';
      b.addEventListener('click', function(e){
        e.stopPropagation();
        uid(function(me){
          var url = location.origin + '/?ref=' + (me ? me + '~invite~card' : 'guest~card') + '&c=' + encodeURIComponent(card.getAttribute('data-question-id')) + '&pk=' + side;
          var day = new Date().toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', timeZone: 'America/New_York' });
          track('challenge_share');
          window.mqShare('Marqit \u00b7 ' + day + '\nI said ' + side + ': ' + qText(card) + ' Your call?\n' + url, b);
        });
      });
      var foot = card.querySelector('.ticket-foot') || card;
      foot.parentNode.insertBefore(b, foot);
    });
  }
  function cp(url, b){
    var old = b.textContent;
    function done(){ b.textContent = 'Link copied'; setTimeout(function(){ b.textContent = old; }, 2000); }
    if(navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(url).then(done, function(){ window.prompt('Copy this link', url); });
    else window.prompt('Copy this link', url);
  }
  // Landing from a challenge link: take them straight to that question.
  function landing(){
    var q; try{ q = new URLSearchParams(location.search); }catch(e){ return; }
    var id = q.get('c'), pk = (q.get('pk') || '').toUpperCase();
    if(!id) return;
    var tries = 0;
    (function t(){
      var card = document.querySelector('.predict-card[data-question-id="' + id.replace(/[^\w-]/g, '') + '"]');
      if(!card){ if(++tries < 40) setTimeout(t, 500); return; }
      card.scrollIntoView({ block: 'center' });
      card.classList.add('mq-chal-target');
      if(!document.getElementById('mq-chal-note')){
        var n = document.createElement('div'); n.id = 'mq-chal-note';
        n.textContent = (pk === 'YES' || pk === 'NO') ? 'Your friend took ' + pk + '. What\u2019s your call?' : 'Your friend challenged you. What\u2019s your call?';
        card.parentNode.insertBefore(n, card);
      }
    })();
  }
  setInterval(mount, 1500); mount(); landing();
})();

/* v3 popup (Dec 22): game popup can never scroll sideways, its X lives on the fixed overlay (never scrolls away), numbers are rounded, team-color header */
(function(){
  if(window.__mqEvpFix) return; window.__mqEvpFix = true;
  function fix(){
    var back = document.getElementById('mq-evpanel'); if(!back) return;
    var ev = back.querySelector('.evp'); if(!ev) return;
    var x = ev.querySelector('.evp-x');
    if(x && x.parentElement !== ev){ ev.insertBefore(x, ev.firstChild); }
    [].forEach.call(ev.querySelectorAll('.cmp-v, .cmp-vals span, .tp-grid b'), function(e){
      var t = (e.textContent || '').trim();
      if(/^-?\d+\.\d{3,}$/.test(t)) e.textContent = (Math.round(parseFloat(t) * 10) / 10).toFixed(1);
    });
    var ga = ev.querySelector('.gh-team.a'), gh2 = ev.querySelector('.gh-team.h'), gg = ev.querySelector('.gh');
    if(gg && ga && gh2){ gg.style.setProperty('--tcA', ga.style.getPropertyValue('--tc') || '#3E9B5F'); gg.style.setProperty('--tcH', gh2.style.getPropertyValue('--tc') || '#3E9B5F'); }
    var bar = ev.querySelector('.evp-bar');
    var a = ev.querySelector('.gh-team.a'), h = ev.querySelector('.gh-team.h');
    if(bar && a && h && !bar.getAttribute('data-c')){
      bar.setAttribute('data-c', '1');
      bar.style.background = 'linear-gradient(90deg,' + a.style.getPropertyValue('--tc') + ' 0 50%,' + h.style.getPropertyValue('--tc') + ' 50% 100%)';
    }
  }
  try{ new MutationObserver(fix).observe(document.body, { childList: true, subtree: true }); }catch(e){}
  fix();
})();

/* v3ad (Dec 22): "Today's slate by <creator>" label, from the slate_hosts table (one row per date). Nothing shows when there is no row. */
(function(){
  if(window.__mqSlateHost) return; window.__mqSlateHost = true;
  var box = document.getElementById('daily-questions-container'); if(!box) return;
  var el = null, host = undefined, seen = '';
  /* v3ae: ?demo=creator shows a sample "Marqit x Creator" header, only for people who open that link. No data is read or written. */
  var demo = /[?&]demo=creator(&|$)/.test(location.search);
  function demoCard(){
    var d = document.createElement('div'); d.id = 'mq-collab';
    d.innerHTML = '<div class="mq-co-mark"><img src="/marqit-logo-white.svg?v=3" alt="Marqit"><i>\u00d7</i><span class="mq-co-logo">YOUR<br>LOGO</span><b>Creator</b></div><span class="mq-co-sub">All 3 of today\u2019s questions, created by Creator</span>';
    return d;
  }
  /* The header follows the questions on screen, not the clock: a partner's logo appears only when that day's calls are up (9 AM ET). */
  function clear(){
    if(el){ el.remove(); el = null; }
    [].forEach.call(box.querySelectorAll('.mq-made'), function(m){ m.remove(); });
  }
  function ask(){
    var sb = window.mqSb; if(!sb) return;
    /* ?hostday=YYYY-MM-DD previews that day's partner header. */
    var pv = (location.search.match(/[?&]hostday=(\d{4}-\d\d-\d\d)(&|$)/) || [])[1];
    var c = box.querySelector('.predict-card[data-question-id]');
    var key = pv || (c ? c.getAttribute('data-question-id') : '');
    if(key === seen) return;
    seen = key; host = null; clear();
    if(!key) return;
    try{ var was = JSON.parse(localStorage.getItem('mq_partner') || 'null'); if(was && was.key === key){ host = was.host; return; } }catch(e){}
    function none(){ if(seen === key) host = null; }
    function forDay(d){
      sb.from('slate_hosts').select('host_name,host_handle,host_url,logo_url').eq('question_date', d).maybeSingle().then(function(r){
        if(seen !== key) return;
        host = r && r.data ? r.data : null;
        if(host && !pv){ try{ localStorage.setItem('mq_partner', JSON.stringify({ key: key, host: host })); }catch(e){} }
        tick();
      }, none);
    }
    if(pv){ forDay(pv); return; }
    sb.from('daily_questions').select('question_date').eq('id', key).maybeSingle().then(function(r){ if(seen === key && r && r.data) forDay(r.data.question_date); }, none);
  }
  function safeUrl(u){ return /^https:\/\//i.test(u || '') ? u : null; }
  /* Partner day: "Marqit x logo" above the questions, "Created by" banner on top of every one. */
  function img(src, alt){ var i = document.createElement('img'); i.src = src; i.alt = alt; return i; }
  function partner(){
    if(!el){
      el = document.createElement('div'); el.id = 'mq-partner';
      var x = document.createElement('i'); x.textContent = '\u00d7';
      el.appendChild(img('/marqit-logo-white.svg?v=3', 'Marqit')); el.appendChild(x); el.appendChild(img(host.logo_url, host.host_name));
    }
    if(el.nextSibling !== box || el.parentNode !== box.parentNode) box.parentNode.insertBefore(el, box);
    [].forEach.call(box.querySelectorAll('.predict-card'), banner);
  }
  function banner(c){
    if(c.querySelector('.mq-made')) return;
    var m = document.createElement('div'); m.className = 'mq-made';
    var t = document.createElement('span'), k = document.createElement('small'), n = document.createElement('b');
    k.textContent = 'Created by'; n.textContent = host.host_name; t.appendChild(k); t.appendChild(n);
    m.appendChild(img(host.logo_url, '')); m.appendChild(t);
    var cs = getComputedStyle(c);
    m.style.margin = '-' + cs.paddingTop + ' -' + cs.paddingRight + ' 12px -' + cs.paddingLeft;
    m.style.borderRadius = cs.borderTopLeftRadius + ' ' + cs.borderTopRightRadius + ' 0 0';
    c.insertBefore(m, c.firstChild);
  }
  function tick(){
    if(demo){
      if(!el) el = demoCard();
      if(el.nextSibling !== box || el.parentNode !== box.parentNode) box.parentNode.insertBefore(el, box);
      [].forEach.call(box.querySelectorAll('.predict-card'), function(c){
        if(c.querySelector('.mq-by')) return;
        var q = c.querySelector('.mq-qrow') || c.querySelector('.ticket-q'); if(!q) return;
        var l = document.createElement('div'); l.className = 'mq-by'; l.textContent = 'Created by - Creator';
        q.parentNode.insertBefore(l, q);
      });
      return;
    }
    ask();
    if(host && safeUrl(host.logo_url)){ partner(); return; }
    if(!host){ if(el){ el.remove(); el = null; } return; }
    if(!el){
      el = document.createElement('div'); el.id = 'mq-slatehost';
      var k = document.createElement('span'); k.textContent = 'Today\u2019s slate by';
      var n = document.createElement(safeUrl(host.host_url) ? 'a' : 'b');
      n.textContent = host.host_name + (host.host_handle ? '  ' + host.host_handle : '');
      if(safeUrl(host.host_url)){ n.href = host.host_url; n.target = '_blank'; n.rel = 'noopener'; }
      el.appendChild(k); el.appendChild(n);
    }
    if(el.nextSibling !== box || el.parentNode !== box.parentNode) box.parentNode.insertBefore(el, box);
  }
  /* Put the header back the moment the cards are drawn or redrawn, before the screen paints, so nothing jumps. */
  if(window.MutationObserver) new MutationObserver(function(){ tick(); }).observe(box, { childList: true, subtree: true });
  setInterval(tick, 300); tick();
})();

/* v3ad (Dec 23): ONE share design and ONE share action for results, today's calls, challenges and invites.
 * Phone: the phone's own share sheet with a single block of text (the Wordle way). Computer: copy, then paste. */
(function(){
  if(window.mqShare) return;
  var touch = !!(window.matchMedia && window.matchMedia('(pointer:coarse)').matches);
  window.mqShare = function(msg, btn){
    var old = btn.getAttribute('data-label') || btn.textContent; btn.setAttribute('data-label', old);
    function said(t){ btn.textContent = t; setTimeout(function(){ btn.textContent = old; }, 2500); }
    function copy(){
      if(navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(msg).then(function(){ said('Copied'); }, function(){ window.prompt('Copy this', msg); });
      else window.prompt('Copy this', msg);
    }
    var app = document.documentElement.classList.contains('mq-in-app');
    if(navigator.share && (touch || app)) navigator.share({ text: msg }).catch(function(e){ if(!e || e.name !== 'AbortError') copy(); });
    else copy();
  };
  window.mqShareCard = function(el, title, squares){
    el.classList.add('mq-sh');
    el.innerHTML = '<div class="sh-l"><span class="sh-k">' + title + '</span><div class="sh-r">' + squares + '</div></div><button type="button" class="sh-b" data-label="Share">Share</button>';
    return el.querySelector('.sh-b');
  };
})();

/* Points: a small link under the questions, closed until tapped */
(function(){
  if(window.__mqPoints) return; window.__mqPoints = true;
  var box = document.getElementById('daily-questions-container'); if(!box) return;
  var s = document.createElement('details'); s.id = 'mq-points';
  s.innerHTML = '<summary>How points work</summary>' + [['Each right pick', '+100'], ['Share your picks (once a day)', '+100'], ['All 3 right', '+200 extra'], ['Each buddy who also plays', '+50'], ['Each friend you invite (after 2 days of playing)', '+200']]
    .map(function(r){ return '<div><span>' + r[0] + '</span><b>' + r[1] + '</b></div>'; }).join('') + '<p>Points move you up the leaderboard. The daily prize goes to the most right picks.</p>';
  box.parentNode.insertBefore(s, box.nextSibling);
})();

/* v3ac (Dec 23): the result grid. One green or red square per call from the player's latest settled day, with one
 * share button. Shown above today's questions and on the results sheet. Works for guests (their device's picks) and
 * accounts. The shared text never names the questions or the picks. */
(function(){
  if(window.__mqGrid) return; window.__mqGrid = true;
  var box = document.getElementById('daily-questions-container');
  var KEY = 'mq_grid', data = null, busy = false;
  function get(k){ try{ return localStorage.getItem(k); }catch(e){ return null; } }
  function uidNow(){ try{ var s = JSON.parse(get('sb-ivapcztkasjfetntkzxy-auth-token') || 'null'); return (s && s.user && s.user.id) || null; }catch(e){ return null; } }
  function nyDay(back){ return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(Date.now() - back * 864e5)); }
  function dayLabel(d){ var p = d.split('-'); return new Date(Date.UTC(+p[0], +p[1] - 1, +p[2], 12)).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', timeZone: 'UTC' }); }
  function right(d){ return d.ok.filter(Boolean).length; }

  function load(){
    var sb = window.mqSb; if(!sb || !sb.auth || busy) return;
    busy = true;
    var uid = null;
    sb.auth.getSession().then(function(r){
      uid = r && r.data && r.data.session ? r.data.session.user.id : null;
      if(!uid && !get('mq_guest_device')) return null;
      return sb.from('daily_questions').select('id,question_date,correct_answer,slot,created_at').eq('resolved', true).eq('voided', false).gte('question_date', nyDay(14)).order('question_date', { ascending: false }).limit(60).then(function(q){
        var qs = ((q && q.data) || []).filter(function(x){ return x.correct_answer; });
        if(!qs.length) return null;
        var ids = qs.map(function(x){ return x.id; });
        var ask = uid ? sb.from('predictions').select('question_id,choice').eq('user_id', uid).in('question_id', ids)
                      : sb.rpc('get_guest_picks', { p_device_id: get('mq_guest_device'), p_question_ids: ids });
        return ask.then(function(p){
          var mine = {}; ((p && p.data) || []).forEach(function(x){ mine[x.question_id] = String(x.choice).toLowerCase(); });
          var played = qs.filter(function(x){ return mine[x.id]; });
          if(!played.length) return null;
          var date = played[0].question_date;
          var day = played.filter(function(x){ return x.question_date === date; }).sort(function(m, n){ return (m.slot || 0) - (n.slot || 0) || String(m.created_at).localeCompare(String(n.created_at)); });
          return { who: uid || 'guest', date: date, ok: day.map(function(x){ return mine[x.id] === String(x.correct_answer).toLowerCase(); }) };
        });
      });
    }).then(function(d){
      busy = false; data = d || null;
      try{ if(data) localStorage.setItem(KEY, JSON.stringify(data)); else localStorage.removeItem(KEY); }catch(e){}
      if(!data) document.documentElement.classList.remove('mq-has-result');
      draw();
    }, function(){ busy = false; });
  }

  function share(btn){
    if(!data) return;
    try{ if(window.mqTrack) window.mqTrack('share_score'); }catch(e){}
    if(data.who !== 'guest'){ try{ window.mqSb.from('card_shares').insert({ user_id: data.who, card_type: 'daily_results' }).then(function(){}, function(){}); }catch(x){} }
    window.mqShare('Marqit \u00b7 ' + dayLabel(data.date) + ' \u00b7 ' + right(data) + '/' + data.ok.length + '\n\n' +
      data.ok.map(function(k){ return k ? '\uD83D\uDFE9' : '\uD83D\uDFE5'; }).join(''), btn);
  }

  function fill(el){
    var sig = data.date + data.who + data.ok.join();
    if(el.getAttribute('data-sig') === sig) return;
    el.setAttribute('data-sig', sig);
    var sq = data.ok.map(function(k){ return '<i class="' + (k ? 'y' : 'n') + '" role="img" aria-label="' + (k ? 'right' : 'wrong') + '"></i>'; }).join('');
    var b = window.mqShareCard(el, dayLabel(data.date), sq + '<b>' + right(data) + '/' + data.ok.length + '</b>');
    b.onclick = function(){ share(b); };
  }

  function draw(){
    var card = document.getElementById('mq-grid');
    var sheet = document.getElementById('results-sheet'), inSheet = document.getElementById('mq-grid-sheet');
    if(!data || data.who !== (uidNow() || 'guest')){ if(card) card.remove(); if(inSheet) inSheet.remove(); return; }
    if(box){
      /* owner, Dec 23: today's calls are shared here (v3aa), not yesterday's results */
      if(card) card.remove();
      document.documentElement.classList.add('mq-grid-in');
    }
    if(sheet && !sheet.hidden){
      var go = sheet.querySelector('#results-go');
      if(go){
        if(!inSheet){ inSheet = document.createElement('div'); inSheet.id = 'mq-grid-sheet'; go.parentNode.insertBefore(inSheet, go); }
        fill(inSheet);
      }
    }
  }

  try{ data = JSON.parse(get(KEY) || 'null'); }catch(e){ data = null; }
  draw();
  var tries = 0;
  (function first(){ if(window.mqSb && window.mqSb.auth){ load(); window.mqSb.auth.onAuthStateChange(function(){ setTimeout(load, 300); }); } else if(++tries < 40) setTimeout(first, 250); })();
  setInterval(draw, 700);
  setInterval(load, 300000);
  document.addEventListener('visibilitychange', function(){ if(!document.hidden) load(); });
})();

/* v3aa (Dec 22): "Share my calls". Once all 3 picks are made (guest or signed in) a card sits right under the questions.
 * One tap shares a text block that pastes cleanly into group chats and X: the 3 calls plus a link.
 * Signed in: the player's own invite link (friends credited). Guest: ?ref=guest~calls (counted as share_guest). */
(function(){
  if(window.__mqShareCalls) return; window.__mqShareCalls = true;
  var box = document.getElementById('daily-questions-container'); if(!box) return;
  var el = null, uid = null, got = false;

  function calls(){
    var out = [];
    [].forEach.call(document.querySelectorAll('.predict-card[data-question-id]'), function(c){
      var side = c.classList.contains('pick-yes') ? 'YES' : (c.classList.contains('pick-no') ? 'NO' : null);
      if(!side) return;
      /* after a pick the card shows "Yes 64%" (the buttons are gone) */
      var yes = c.textContent.match(/Yes\s*(\d+)\s*%/);
      var pct = yes ? (side === 'YES' ? +yes[1] : 100 - yes[1]) : null;
      /* other card states say it in words */
      if(pct === null){ var w = c.textContent.match(/with (\d+)% of players|only (\d+)% agree/); if(w) pct = +(w[1] || w[2]); }
      out.push({ side: side, pct: pct });
    });
    return out;
  }
  /* share of the other calls that match yours, averaged over the three */
  function crowd(list){
    if(list.length < 3 || list.some(function(x){ return x.pct === null; })) return null;
    return Math.round(list.reduce(function(s, x){ return s + x.pct; }, 0) / list.length);
  }
  function day(){
    try{ return new Date().toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', timeZone: 'America/New_York' }); }catch(e){ return ''; }
  }
  /* owner, Dec 29: like Wordle, no address at all, so no link picture appears under the post */
  function build(){
    var s = document.createElement('section');
    s.id = 'mq-sharecalls';
    s.setAttribute('aria-label', 'Share my calls');
    return s;
  }
  function fill(s, list){
    var pc = crowd(list), sig = day() + list.map(function(x){ return x.side; }).join() + pc;
    if(s.getAttribute('data-sig') === sig) return;
    s.setAttribute('data-sig', sig);
    var sq = list.map(function(x){ return '<i class="' + (x.side === 'YES' ? 'y' : 'n') + '" role="img" aria-label="' + x.side + '"></i>'; }).join('');
    var b = window.mqShareCard(s, day(), sq + (pc === null ? '' : '<b>' + pc + '% with crowd</b>'));
    /* Dec 30: the bar opens the same pop-up, so sharing from here earns the points too */
    b.textContent = 'Share +100'; b.setAttribute('data-label', 'Share +100');
    b.onclick = function(){ var now = calls(); if(now.length >= 3) pop(now); };
  }
  /* v3sp (Dec 29, owner): right after the 3 calls go in, a results pop-up. */
  function squares(list){ return list.map(function(x){ return x.side === 'YES' ? '\uD83D\uDFE9' : '\uD83D\uDFE5'; }).join(''); }
  function text(list){ var p = crowd(list); return 'Marqit \u00b7 ' + day() + '\n' + squares(list) + (p === null ? '' : '\n' + p + '% with the crowd'); }
  /* Dec 29 night, owner: exactly like Wordle and Connections. Squares, one Share button. Phone: the phone's own share menu. Computer: copy, with a "Copied" note. Text only, no link. */
  /* Dec 29 night, owner: sharing is worth +100 points, once a day. Personal points only, never the daily prize. The server checks and pays it (claim_share_bonus). A guest's bonus waits here until they sign up. */
  var PEND = 'mq_share_pending';
  function pending(){ try{ return +localStorage.getItem(PEND) || 0; }catch(e){ return 0; } }
  function setPending(v){ try{ if(v) localStorage.setItem(PEND, String(v)); else localStorage.removeItem(PEND); }catch(e){} }
  var claiming = false;
  function claim(done){
    var s = window.mqSb; if(!s || !s.auth || claiming) return; claiming = true;
    function end(r){ claiming = false; if(r === 'added' || r === 'already') setPending(0); if(done) done(r); }
    s.auth.getSession().then(function(x){
      if(!(x && x.data && x.data.session)) return end('signed_out');
      var dev = null; try{ dev = localStorage.getItem('mq_guest_device'); }catch(e){}
      s.rpc('claim_share_bonus', { p_device: /^[0-9a-f-]{36}$/i.test(dev || '') ? dev : null }).then(function(r){ end(r && !r.error ? r.data : 'error'); }, function(){ end('error'); });
    }, function(){ end('error'); });
  }
  setInterval(function(){ var t = pending(); if(!t) return; if(Date.now() - t > 864e5) setPending(0); else claim(); }, 6000);
  function etDay(){ try{ return new Date().toLocaleDateString('en-CA', { timeZone: 'America/New_York' }); }catch(e){ return ''; } }
  function pop(list){
    if(document.getElementById('mq-sharepop')) return;
    var msg = text(list), p = crowd(list);
    var o = document.createElement('div'); o.id = 'mq-sharepop'; o.className = 'mq-pp'; o.setAttribute('role', 'dialog'); o.setAttribute('aria-modal', 'true'); o.setAttribute('aria-label', 'Your results');
    o.innerHTML = '<div class="mq-pp-c"><button type="button" class="sp-x" aria-label="Close">\u00d7</button><img class="sp-logo" src="/marqit-logo-black.svg?v=3" alt="Marqit"><div class="sp-day">' + day() + '</div><div class="sp-sq">' +
      list.map(function(x){ return '<i class="' + (x.side === 'YES' ? 'y' : 'n') + '" role="img" aria-label="' + x.side + '"></i>'; }).join('') + '</div>' +
      (p === null ? '' : '<div class="sp-crowd">' + p + '% with the crowd</div>') +
      '<div class="sp-earn">Share and get <b>+100 points</b>' + (etDay() >= '2027-01-01' ? ' and win ties' : '') + '</div><button type="button" class="sp-share">Share<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.600 10.500l6.800-4M8.600 13.500l6.800 4" fill="none" stroke="currentColor" stroke-width="2"/></svg></button><div class="sp-note" role="status"></div><div class="sp-fine">Once a day. ' + (etDay() >= '2027-01-01' ? 'The points do not count toward the daily prize.' : 'Does not count toward the daily prize.') + '</div></div>';
    function close(){ o.remove(); document.removeEventListener('keydown', esc); }
    function esc(e){ if(e.key === 'Escape') close(); }
    document.addEventListener('keydown', esc);
    function note(t){ o.querySelector('.sp-note').textContent = t; }
    function earn(prefix){
      setPending(Date.now());
      claim(function(r){
        note(prefix + (r === 'added' ? '+100 points added!' : r === 'already' ? 'Today\u2019s +100 is already yours.' : r === 'signed_out' ? 'Sign up free to collect your +100.' : 'Your +100 is on the way.'));
      });
    }
    function copy(){
      function no(){ window.prompt('Copy your results', msg); }
      if(navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(msg).then(function(){ note('Copied results to clipboard'); earn('Copied. '); }, no); else no();
    }
    o.addEventListener('click', function(e){
      var t = e.target;
      if(t === o || t.closest('.sp-x')){ close(); return; }
      if(!t.closest('.sp-share')) return;
      try{ if(window.mqTrack) window.mqTrack('share_calls'); }catch(x){}
      var phone = (window.matchMedia && matchMedia('(pointer:coarse)').matches) || document.documentElement.classList.contains('mq-in-app');
      if(phone && navigator.share) navigator.share({ text: msg }).then(function(){ earn(''); }, function(x){ if(!x || x.name !== 'AbortError') copy(); });
      else copy();
    });
    document.body.appendChild(o);
  }
  /* Dec 30, owner: the pop-up must come up right away. It watches the cards themselves, not one button, so it works however the calls were sent. Once per set of questions on this device. */
  var ready = 0;
  setInterval(function(){
    var list = calls();
    if(list.length < 3 || document.querySelector('#guest-submit-btn.is-ready, #submit-all-btn.is-ready')){ ready = 0; window.__mqSharePop = false; return; }
    var key = [].map.call(document.querySelectorAll('.predict-card[data-question-id]'), function(c){ return c.getAttribute('data-question-id'); }).sort().join();
    var seen = window.__mqShareSeen; try{ seen = seen || localStorage.getItem('mq_sp_shown'); }catch(e){}
    if(seen === key){ window.__mqSharePop = false; return; }
    window.__mqSharePop = true;
    /* give the crowd number up to 1.5s to arrive, then open with or without it */
    if(++ready < 2 || (crowd(list) === null && ready < 6)) return;
    window.__mqShareSeen = key; try{ localStorage.setItem('mq_sp_shown', key); }catch(e){}
    ready = 0; pop(list); window.__mqSharePop = false;
  }, 250);
  /* hold the bar's place on reload so the questions do not jump */
  try{ if(localStorage.getItem('mq_calls') === day()) box.style.setProperty('--rr', '56px', 'important'); setTimeout(function(){ box.style.removeProperty('--rr'); }, 6000); }catch(e){}
  function tick(){
    var list = calls(), want = list.length >= 3;
    if(want){
      if(!el) el = build();
      fill(el, list);
      if(el.parentNode !== box.parentNode) box.parentNode.insertBefore(el, box);
      box.style.removeProperty('--rr');
      try{ localStorage.setItem('mq_calls', day()); }catch(e){}
    } else if(el){ el.remove(); el = null; }
  }
  (function start(){
    var sb = window.mqSb;
    if(sb && sb.auth && !got){
      got = true;
      sb.auth.getSession().then(function(r){ uid = r && r.data && r.data.session && r.data.session.user ? r.data.session.user.id : null; }, function(){});
      sb.auth.onAuthStateChange(function(_e, s){ uid = s && s.user ? s.user.id : null; });
    }
  })();
  setInterval(function(){ if(!got && window.mqSb) { var s = window.mqSb; if(s.auth){ got = true; s.auth.getSession().then(function(r){ uid = r && r.data && r.data.session && r.data.session.user ? r.data.session.user.id : null; }, function(){}); s.auth.onAuthStateChange(function(_e, ss){ uid = ss && ss.user ? ss.user.id : null; }); } } tick(); }, 1000);
  setInterval(tick, 700);
  tick();
})();

/* v3 (Dec 22): if the crown holder is not in the top 10 shown, name them above the leaderboard */
(function(){
  if(window.__mqCrownLine) return; window.__mqCrownLine = true;
  var holder = '';
  var CROWN = '<svg viewBox="0 0 26 16" width="22" height="14" aria-hidden="true" style="flex:none"><path d="M1 15L0 3l7 5 6-7 6 7 7-5-1 12z" fill="#F2B705"/></svg>';
  function draw(){
    var rows = document.getElementById('big-board-rows'); if(!rows) return;
    var line = document.getElementById('mq-crown-line');
    var names = [].slice.call(rows.querySelectorAll('.lb-name-text'), 0, 10).map(function(n){ return n.textContent.trim().toLowerCase(); });
    if(!holder || !names.length || names.indexOf(holder.toLowerCase()) > -1){ if(line) line.remove(); return; }
    if(!line){
      line = document.createElement('div'); line.id = 'mq-crown-line';
      line.style.cssText = 'display:flex;align-items:center;gap:10px;padding:10px 12px;margin:10px 0;border:1px solid rgba(242,183,5,.45);border-radius:12px;background:rgba(242,183,5,.08);font-size:14px';
      line.innerHTML = CROWN + '<b style="min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap"></b><span style="margin-left:auto;flex:none;opacity:.7;font-size:12px">Holds the crown</span>';
      rows.parentNode.insertBefore(line, rows);
    }
    var b = line.querySelector('b'); if(b.textContent !== holder) b.textContent = holder;
  }
  function refresh(){
    var s = window.mqSb; if(!s || !s.rpc) return;
    s.rpc('get_crown_holder').then(function(r){
      if(!r || r.error) return;
      holder = String(r.data || '').trim(); draw();
    }, function(){});
  }
  setTimeout(refresh, 2500); setInterval(refresh, 60000); setInterval(draw, 1500);
})();

/* v3af (Dec 22): guests. The third pick sends the calls by itself, so the crowd split shows right away. */
(function(){
  if(window.__mqAutoSend) return; window.__mqAutoSend = true;
  var t = null;
  document.addEventListener('click', function(e){
    if(!(e.target && e.target.closest && e.target.closest('#daily-questions-container .opt'))) return;
    clearTimeout(t);
    t = setTimeout(function(){
      var b = document.getElementById('guest-submit-btn');
      if(b && !b.disabled && b.classList.contains('is-ready')) b.click();
    }, 600);
  });
})();

/* v3af: iPhone app card under the questions. Not shown inside the app or on Android. */
(function(){
  if(window.__mqGetApp) return; window.__mqGetApp = true;
  if(/Android/i.test(navigator.userAgent)) return;
  setInterval(function(){
    var share = document.getElementById('mq-sharecalls'), el = document.getElementById('mq-getapp');
    var inApp = document.documentElement.classList.contains('mq-in-app') || (document.body && document.body.classList.contains('mq-in-app')) || !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());
    if(!share || inApp){ if(el) el.remove(); return; }
    if(el) return;
    el = document.createElement('a');
    el.id = 'mq-getapp'; el.href = 'https://apps.apple.com/us/app/marqit-daily-predictions/id6840437189'; el.target = '_blank'; el.rel = 'noopener';
    el.innerHTML = '<span class="ga-t"><b>Get the iPhone app</b><i>Sign in there for alerts when your calls settle and before your streak ends.</i></span><span class="ga-b">Download</span>';
    el.addEventListener('click', function(){ try{ if(window.mqTrack) window.mqTrack('get_ios_app'); }catch(e){} });
    /* under the questions: the share bar now sits above them */
    var qs = document.getElementById('daily-questions-container');
    qs.parentNode.insertBefore(el, qs.nextSibling);
  }, 1000);
})();

/* Profile header (Dec 22): cover banner, big picture overlapping it, camera button, pill actions */
(function(){
  if(window.__mqProfileHead) return; window.__mqProfileHead = true;
  var $ = function(id){ return document.getElementById(id); };
  var box = $('profile-modal'), av = $('profile-modal-avatar'), input = $('avatar-photo-input');
  if(!box || !av || !input) return;
  var head = box.firstElementChild;
  var CAM = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 8h3l1.6-2.4h6.8L17 8h3v11H4z"/><circle cx="12" cy="13.2" r="3.4"/></svg>';
  function el(tag, cls, html){ var e = document.createElement(tag); e.className = cls; if(html) e.innerHTML = html; if(tag === 'button') e.type = 'button'; return e; }
  box.classList.add('mq-pf');
  var cover = el('div', 'mq-pf-cover'); box.insertBefore(cover, head);
  var cam = el('button', 'mq-pf-cam', CAM); cam.setAttribute('aria-label', 'Change profile picture');
  av.parentNode.insertBefore(cam, av.nextSibling);
  var acts = el('div', 'mq-pf-acts'), edit = el('button', 'mq-pf-btn main', 'Edit profile'), share = el('button', 'mq-pf-btn', 'Share profile');
  acts.appendChild(edit); acts.appendChild(share); box.insertBefore(acts, head.nextSibling);
  var msg = $('avatar-photo-msg'); if(msg){ msg.classList.add('mq-pf-msg'); box.insertBefore(msg, acts.nextSibling); }
  cam.onclick = av.onclick = function(){ input.click(); };
  /* one panel at a time, so the whole profile stays on one screen */
  var sec = function(id){ var e = $(id); return e ? e.parentNode : null; };
  var panels = [['Picks', sec('profile-picks-list')], ['Badges', sec('profile-achievements-grid')], ['Settings', box.querySelector('details.pm-settings')]].filter(function(p){ return p[1]; });
  var tabs = el('div', 'mq-pf-tabs'); box.appendChild(tabs);
  function show(name){
    panels.forEach(function(p, i){
      var on = p[0] === name; p[1].classList.toggle('mq-pf-off', !on); tabs.children[i].classList.toggle('on', on);
      if(on && p[1].tagName === 'DETAILS') p[1].open = true;
    });
  }
  /* sections added after sign-in (notifications, invite) live in Settings, so the tabs are never pushed off screen */
  var settings = box.querySelector('details.pm-settings');
  function tuck(){
    if(!settings) return;
    ['mq-invite-card', 'mq-social', 'mq-notif-card'].forEach(function(id){
      var n = document.getElementById(id);
      if(n && n.parentNode === box) settings.insertBefore(n, settings.querySelector('summary').nextSibling);
    });
  }
  tuck(); new MutationObserver(tuck).observe(box, { childList: true });
  var bd = $('profile-modal-backdrop');
  bd.addEventListener('click', function(e){ if(e.target === bd){ var x = $('profile-modal-close'); if(x) x.click(); } });
  panels.forEach(function(p){ p[1].classList.add('mq-pf-panel'); var b = el('button', 'mq-pf-tab', p[0]); b.onclick = function(){ show(p[0]); }; tabs.appendChild(b); });
  show('Picks');
  edit.onclick = function(){ show('Settings'); };
  share.onclick = function(){
    var link = ($('profile-record-link') || {}).value || 'https://playmarqit.com';
    if(navigator.share){ navigator.share({ title: 'My Marqit record', url: link }).catch(function(){}); return; }
    navigator.clipboard.writeText(link).then(function(){ share.textContent = 'Link copied'; setTimeout(function(){ share.textContent = 'Share profile'; }, 2000); }, function(){ var c = $('copy-record-link-btn'); if(c) c.click(); });
  };
  function tint(){ var c = av.style.backgroundColor; if(c) cover.style.setProperty('--pf', c); }
  new MutationObserver(tint).observe(av, { attributes: true, attributeFilter: ['style'] }); tint();
})();

/* v3ai: tell the styles where the header ends, so the menu and the sign-in box never hide behind it */
(function(){
  if(window.__mqPlace) return; window.__mqPlace = true;
  function place(){
    var root = document.documentElement.style;
    var strip = document.getElementById('sched-today'), top = 0;
    if(strip && strip.offsetHeight){ var r = strip.getBoundingClientRect(); top = Math.max(0, Math.round(r.bottom)); }
    root.setProperty('--mq-auth-top', top + 'px');
    var menu = document.getElementById('hamburger-menu');
    if(menu && menu.parentNode !== document.body) document.body.appendChild(menu);
    var btn = document.getElementById('hamburger-btn');
    if(btn && btn.offsetHeight){
      var b = btn.getBoundingClientRect();
      root.setProperty('--mq-menu-top', Math.max(top, Math.round(b.bottom)) + 8 + 'px');
      root.setProperty('--mq-menu-right', Math.max(12, Math.round(document.documentElement.clientWidth - b.right)) + 'px');
    }
  }
  ['hamburger-menu', 'auth-panel'].forEach(function(id){
    var el = document.getElementById(id); if(el) new MutationObserver(place).observe(el, { attributes: true, attributeFilter: ['style'] });
  });
  window.addEventListener('resize', place); window.addEventListener('scroll', place, { passive: true });
  place();
})();

/* v3ak: the strip on top always leads with the games being played right now */
(function(){
  if(window.__mqLiveFirst) return; window.__mqLiveFirst = true;
  var obs, busy;
  function order(){
    var first = document.querySelector('#sched-today .sstrip-league'); if(!first) return;
    var row = first.parentNode, groups = [], cur = null, extra = [];
    [].forEach.call(row.children, function(n){
      if(n.classList.contains('sstrip-league')){
        var key = n.textContent.trim();
        cur = groups.filter(function(g){ return g.key === key; })[0];
        if(!cur){ cur = { key: key, label: n, cells: [] }; groups.push(cur); } else if(n.hasAttribute('data-mq-copy')) extra.push(n); else { extra.push(cur.label); cur.label = n; }
      } else if(cur && n.classList.contains('sstrip-cell')) cur.cells.push(n);
    });
    var rank = function(n){ return n.classList.contains('is-live') ? 0 : (/^\s*final/i.test((n.querySelector('.sstrip-time') || n).textContent) ? 2 : 1); };
    var want = [], rest = [];
    groups.forEach(function(g){
      var live = g.cells.filter(function(n){ return rank(n) === 0; });
      var other = g.cells.filter(function(n){ return rank(n) !== 0; }).sort(function(a, b){ return rank(a) - rank(b); });
      var spare = g.label;
      if(live.length){ want.push(g.label); want = want.concat(live); spare = null; }
      if(other.length){
        if(!spare){ spare = extra.filter(function(x){ return x.textContent.trim() === g.key; })[0]; if(!spare){ spare = g.label.cloneNode(true); spare.setAttribute('data-mq-copy', '1'); } }
        rest.push(spare); rest = rest.concat(other);
      }
    });
    want = want.concat(rest);
    var have = [].filter.call(row.children, function(n){ return n.classList.contains('sstrip-league') || n.classList.contains('sstrip-cell'); });
    if(have.length === want.length && have.every(function(n, i){ return n === want[i]; })) return;
    have.forEach(function(n){ if(want.indexOf(n) < 0) n.remove(); });
    want.forEach(function(n){ row.appendChild(n); });
  }
  function run(){ if(busy) return; busy = true; setTimeout(function(){ busy = false; order(); }, 60); }
  var st = document.getElementById('sched-today');
  if(st) new MutationObserver(run).observe(st, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
  run();
})();

/* v3am: a copy of the "Calls locked" box is kept at the very top of Play */
(function(){
  if(window.__mqLockTop) return; window.__mqLockTop = true;
  var squash = function(n){ return (n.textContent || '').replace(/\s+/g, ''); };
  var src = null;
  function find(){
    var w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT), t;
    while((t = w.nextNode())){
      if(t.nodeValue.trim() !== 'Calls locked') continue;
      var n = t.parentNode; if(n.closest('#mq-lk-top')) continue;
      while(n.parentNode && n.parentNode !== document.body && n.parentNode.id !== 'daily-questions-container' && squash(n.parentNode).indexOf('Callslocked') === 0 && squash(n.parentNode).length < 70) n = n.parentNode;
      return n;
    }
    return null;
  }
  function tick(){
    var top = document.getElementById('mq-lk-top'), banner = document.getElementById('goal-banner');
    /* never hold on to anything bigger than the little locked box: it gets hidden */
    if(!src || !src.isConnected || squash(src).indexOf('Callslocked') !== 0 || squash(src).length >= 70 || src.id === 'daily-questions-container'){
      if(src) src.classList.remove('mq-lk-src');
      src = find();
    }
    var show = false;
    if(src && banner && src.parentNode && src.parentNode.offsetParent !== null){
      src.classList.remove('mq-lk-src');
      show = getComputedStyle(src).display !== 'none';
    }
    if(!show){ if(top) top.remove(); return; }
    src.classList.add('mq-lk-src');
    if(!top){
      top = document.createElement('div'); top.id = 'mq-lk-top';
      top.appendChild(document.createElement('b')); top.appendChild(document.createElement('span'));
      banner.parentNode.insertBefore(top, banner);
    }
    top.firstChild.textContent = 'Calls locked';
    var sub = (src.textContent || '').replace('Calls locked', '').replace(/Invite a friend[\s\S]*$/, '').trim();
    if(top.lastChild.textContent !== sub) top.lastChild.textContent = sub;
  }
  setInterval(tick, 1000); setTimeout(tick, 600);
})();

/* v3ae (Dec 23): bigger bonuses shown everywhere the old numbers were written, colour on "Your calls are in",
 * and group codes shown as a chip. */
(function(){
  if(window.__mqDec23b) return; window.__mqDec23b = true;
  function swap(root){
    var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), t;
    while((t = w.nextNode())){
      var v = t.nodeValue, n = v.replace(/\+100 bonus/g, '+200 bonus').replace(/\+25(?![\d,])/g, '+50');
      if(n !== v) t.nodeValue = n;
    }
  }
  function tick(){
    [].forEach.call(document.querySelectorAll('.pp-bonus, #fold-buddies, .hw-pts, .hw-facts'), swap);
    [].forEach.call(document.querySelectorAll('h2, h3, h4, strong'), function(h){
      if(h.textContent.trim() === 'Your calls are in' && h.parentNode && !h.parentNode.classList.contains('mq-done')) h.parentNode.classList.add('mq-done');
    });
    var w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT), t;
    while((t = w.nextNode())){
      if(!/^\s*([a-z]{4}\d{4})\s*$/.test(t.nodeValue)) continue;
      var p = t.parentNode; if(p && !p.classList.contains('mq-code') && /code/i.test((p.parentNode || p).textContent)) p.classList.add('mq-code');
    }
  }
  setInterval(tick, 900); setTimeout(tick, 300);
})();

/* v3af2 (Dec 23): guests get a sign-up pop-up after their three picks. It only presses the site's own sign-in buttons. */
(function(){
  if(window.__mqTrackPop) return; window.__mqTrackPop = true;
  var picked = false, done = false;
  document.addEventListener('click', function(e){ if(e.target.closest && e.target.closest('#daily-questions-container .opt')) picked = true; }, true);
  function press(id){ var b = document.getElementById(id); if(b) b.click(); }
  function show(){
    var o = document.createElement('div'); o.id = 'mq-track'; o.className = 'mq-pp'; o.setAttribute('role', 'dialog'); o.setAttribute('aria-label', 'Sign up to track your score');
    o.innerHTML = '<div class="mq-pp-c"><div class="mq-pp-t">Track your score</div><button type="button" class="mq-pp-b t-g">Continue with Google</button>' +
      (window.mqAuth && window.mqAuth.apple ? '<button type="button" class="mq-pp-b t-a">Continue with Apple</button>' : '') +
      '<button type="button" class="mq-pp-b t-e">Sign up free</button><button type="button" class="t-x">Not now</button></div>';
    document.body.appendChild(o);
    o.addEventListener('click', function(e){
      var t = e.target; if(t !== o && !t.closest('button')) return;
      e.stopPropagation(); o.remove();
      if(t.closest('.t-g')){ press('nav-signup-btn'); press('google-auth-btn'); }
      else if(t.closest('.t-a')){ press('nav-signup-btn'); press('apple-auth-btn'); }
      else if(t.closest('.t-e')) press('nav-signup-btn');
    });
  }
  setInterval(function(){
    if(done || !picked || !document.getElementById('guest-signup-btn') || document.querySelector('#mq-pp, #mq-sharepop') || window.__mqSharePop) return;
    done = true; setTimeout(show, 700);
  }, 500);
})();

/* v3ag (Dec 23): the browser's back button walks back through the screens you opened. The first screen still leaves the site. */
(function(){
  if(window.__mqHistory) return; window.__mqHistory = true;
  var last = null, going = false, opener = {}, clicked = null;
  function cur(){ var p = [].filter.call(document.querySelectorAll('.page'), function(x){ return x.offsetParent !== null; })[0]; return p ? p.id : null; }
  document.addEventListener('click', function(e){ clicked = e.target.closest ? e.target.closest('a,button,[data-page]') : null; setTimeout(check, 60); }, true);
  function check(){
    var id = cur(); if(!id || id === last) return;
    if(clicked) opener[id] = clicked;
    if(last === null){ try{ history.replaceState({ mq: id }, ''); }catch(e){} }
    else if(!going){ try{ history.pushState({ mq: id }, ''); }catch(e){} }
    last = id; going = false;
  }
  window.addEventListener('popstate', function(e){
    var id = e.state && e.state.mq; if(!id || id === cur()) return;
    var key = id.replace('page-', ''); if(key === 'home') key = 'home';
    var b = document.querySelector('.pagenav-tab[data-page="' + key + '"]') || document.querySelector('[data-page="' + key + '"]') || (opener[id] && opener[id].isConnected ? opener[id] : null);
    if(!b) return;
    going = true; b.click(); setTimeout(function(){ last = cur(); going = false; window.scrollTo(0, 0); }, 120);
  });
  setTimeout(check, 500); setInterval(check, 400);
})();

/* v3ah (Dec 23): the Leaderboard opens with the calendar, wherever the page first builds it (signed in or not).
 * It sits in its own compact box as the first thing on the page. */
(function(){
  if(window.__mqCalTop) return; window.__mqCalTop = true;
  function tick(){
    var page = document.getElementById('page-leaderboard'), card = document.getElementById('record-card');
    if(!page || !card) return;
    var row = document.getElementById('mq-lbtop');
    if(!row){ row = document.createElement('div'); row.id = 'mq-lbtop'; }
    var top = document.getElementById('mq-caltop');
    if(!top){ top = document.createElement('div'); top.id = 'mq-caltop'; }
    if(page.firstElementChild !== row) page.insertBefore(row, page.firstElementChild);
    if(row.firstElementChild !== top) row.insertBefore(top, row.firstChild);
    if(card.parentNode !== top) top.appendChild(card);
    var big = page.querySelector('.boards.lb-big');
    if(big && big.parentNode !== row) row.appendChild(big);
  }
  setInterval(tick, 400); tick();
})();

/* v3ai (Dec 23): the crown is named on Play, and whoever holds it sees their site turn gold. */
(function(){
  if(window.__mqRoyal) return; window.__mqRoyal = true;
  var holder = '', me = '', meId = null;
  /* ?gold=1 shows the winner's look on this device only. */
  var PREVIEW = /[?&]gold=1(&|$)/.test(location.search), partied = false;
  var CROWN_SVG = '<svg viewBox="0 0 26 16" width="54" height="34" aria-hidden="true"><path d="M1 15L0 3l7 5 6-7 6 7 7-5-1 12z" fill="#FFD45E"/></svg>';
  function champion(){
    var on = document.documentElement.classList.contains('mq-royal'), card = document.getElementById('mq-champ');
    if(!on){ if(card) card.remove(); return; }
    var box = document.getElementById('daily-questions-container'); if(!box || !box.parentNode) return;
    if(!card){
      card = document.createElement('div'); card.id = 'mq-champ';
      card.innerHTML = CROWN_SVG + '<small>You hold the crown</small><b></b><p>You came out on top. Make today\u2019s three calls and keep it.</p>';
      box.parentNode.insertBefore(card, box);
    }
    var n = card.querySelector('b'), name = holder || me || 'Champion'; if(n.textContent !== name) n.textContent = name;
    if(!partied) party();
  }
  /* gold shower, once a day for the holder */
  function party(){
    partied = true;
    var key = 'mq_champ_' + new Date().toDateString();
    try{ if(!PREVIEW && localStorage.getItem(key)) return; localStorage.setItem(key, '1'); }catch(e){}
    try{ if(matchMedia('(prefers-reduced-motion: reduce)').matches) return; }catch(e){}
    var w = document.createElement('div'); w.id = 'mq-goldrain'; w.setAttribute('aria-hidden', 'true');
    for(var i = 0; i < 70; i++){
      var p = document.createElement('i');
      p.style.cssText = 'left:' + Math.random() * 100 + '%;animation-delay:' + Math.random() * 1.8 + 's;animation-duration:' + (2.4 + Math.random() * 1.8) + 's;background:' + ['#FFD45E', '#F6C445', '#FFE9A6', '#D9A52B'][i % 4];
      w.appendChild(p);
    }
    document.body.appendChild(w);
    setTimeout(function(){ w.remove(); }, 6500);
  }
  try{ holder = localStorage.getItem('mq_king') || ''; }catch(e){}
  function draw(){
    document.documentElement.classList.toggle('mq-royal', PREVIEW || (!!holder && !!me && holder.toLowerCase() === me.toLowerCase()));
    champion();
    var box = document.getElementById('daily-questions-container'); if(!box) return;
    var el = document.getElementById('mq-king');
    if(!holder){ if(el) el.remove(); return; }
    var title = document.querySelector('#mq-players .pz-title');
    if(el && el.parentNode !== (title || box.parentNode)){ el.remove(); el = null; }
    if(!el){
      el = document.createElement('span'); el.id = 'mq-king';
      el.innerHTML = '<svg viewBox="0 0 26 16" width="18" height="12" aria-hidden="true"><path d="M1 15L0 3l7 5 6-7 6 7 7-5-1 12z" fill="#F2B705"/></svg><b></b><span>holds the crown</span>';
      if(title) title.appendChild(el); else box.parentNode.insertBefore(el, box);
    }
    var b = el.querySelector('b'); if(b.textContent !== holder) b.textContent = holder;
  }
  function refresh(){
    var sb = window.mqSb; if(!sb || !sb.rpc){ setTimeout(refresh, 800); return; }
    sb.rpc('get_crown_holder').then(function(r){ if(r && !r.error){ holder = String(r.data || '').trim(); try{ localStorage.setItem('mq_king', holder); }catch(e){} draw(); } }, function(){});
    sb.auth.getSession().then(function(r){
      var id = r && r.data && r.data.session ? r.data.session.user.id : null;
      if(!id){ me = ''; meId = null; draw(); return; }
      if(id === meId) return;
      sb.from('profiles').select('username').eq('id', id).maybeSingle().then(function(p){ meId = id; me = (p && p.data && p.data.username) || ''; draw(); }, function(){});
    }, function(){});
  }
  setTimeout(refresh, 1200); setInterval(refresh, 60000); setInterval(draw, 700);
  var wrap = document.getElementById('daily-questions-container'); if(wrap && window.MutationObserver) new MutationObserver(function(){ if(holder && !document.getElementById('mq-king')) draw(); }).observe(wrap.parentNode, { childList: true, subtree: true });
  document.addEventListener('visibilitychange', function(){ if(!document.hidden) refresh(); });
})();

/* v3lv (Dec 23, owner approved): 10 levels. Drawn over the app's level boxes; the app's own elements stay in place, hidden. */
(function(){
  if(window.__mqLevels) return; window.__mqLevels = true;
  var L = [['Rookie',0],['Starter',750],['Analyst',2000],['Scout',4500],['Pro',9000],['All-Star',17000],['Expert',30000],['Master',55000],['Hall of Famer',95000],['Legend',170000]];
  var pts = null, who = null, at = 0, queued = false;
  function n(x){ return x.toLocaleString('en-US'); }
  function uid(){ try{ var s = JSON.parse(localStorage.getItem('sb-ivapcztkasjfetntkzxy-auth-token') || 'null'); return (s && s.user && s.user.id) || null; }catch(e){ return null; } }
  function load(){
    var u = uid();
    if(u !== who){ who = u; pts = null; at = 0; }
    if(!u || !window.mqSb || Date.now() - at < 60000) return;
    at = Date.now();
    window.mqSb.from('streaks').select('total_points').eq('user_id', u).maybeSingle().then(function(r){
      if(who === u && !r.error){ pts = (r.data && r.data.total_points) || 0; draw(); }
    }, function(){});
  }
  function level(){ var i = 0; while(i + 1 < L.length && pts >= L[i + 1][1]) i++; return i; }
  function progress(){
    var i = level(), next = L[i + 1];
    var w = next ? Math.max(0, Math.min(100, (pts - L[i][1]) / (next[1] - L[i][1]) * 100)) : 100;
    return '<div class="tier-row"><span class="tier-name">' + L[i][0] + '</span><span class="tier-next">' +
      (next ? n(next[1] - pts) + ' points to ' + next[0] : 'Top level') + '</span></div><div class="tier-bar"><i style="width:' + w.toFixed(1) + '%"></i></div>';
  }
  function put(box, sig, cls, html){
    var own = box.querySelector(':scope > .' + cls);
    if(own && own.getAttribute('data-sig') === sig) return;
    if(!own){ own = document.createElement('div'); own.className = cls; box.appendChild(own); }
    own.setAttribute('data-sig', sig); own.innerHTML = html;
  }
  function draw(){
    var cur = pts === null ? -1 : level(), sig = 's' + pts;
    [].forEach.call(document.querySelectorAll('.hw-tiers'), function(b){
      put(b, sig, 'mq-lv-list', L.map(function(l, i){ return '<div' + (i === cur ? ' class="active"' : '') + '><span>' + l[0] + '</span><b>' + n(l[1]) + '</b></div>'; }).join(''));
    });
    if(pts === null) return;
    [].forEach.call(document.querySelectorAll('.tier-chip-row'), function(b){
      put(b, sig, 'mq-lv-chips', L.map(function(l, i){ return '<div class="tier-chip' + (i === cur ? ' active' : '') + '" data-tier="' + l[0] + '">' + l[0] + '<span>' + n(l[1]) + '</span></div>'; }).join(''));
    });
    [].forEach.call(document.querySelectorAll('#profile-tier-progress-wrap, .slate-tier'), function(b){ put(b, sig, 'mq-lv', progress()); });
  }
  function queue(){ if(queued) return; queued = true; requestAnimationFrame(function(){ queued = false; draw(); }); }
  new MutationObserver(queue).observe(document.body, { childList: true, subtree: true });
  setInterval(function(){ load(); draw(); }, 1000);
  load(); draw();
})();

/* v3sc (Dec 24): tapping a game in the top strip opens it in the Scores list, not in a pop-up over the page. */
(function(){
  if(window.__mqStripInline) return; window.__mqStripInline = true;
  var pass = false;
  document.addEventListener('click', function(e){
    if(pass || !window.mqScoresOpen) return;
    var cell = e.target.closest && e.target.closest('#sched-today .sstrip-cell.is-click[data-cat="sports"]'); if(!cell) return;
    var teams = (cell.innerText.match(/^[ \t]*[A-Z][A-Z&]{1,4}[ \t]*$/gm) || []).map(function(s){ return s.trim(); }).filter(function(s){ return !/^(PM|AM|TV|ABC|ESPN|FOX|NBC|CBS|TNT|MAX|NFL|NBA|NHL|MLB|MLS|EPL)$/.test(s); });
    if(teams.length !== 2) return;
    var tab = [].filter.call(document.querySelectorAll('.pagenav-tab, nav a, nav button'), function(b){ return b.textContent.trim() === 'Scores'; })[0]; if(!tab) return;
    e.preventDefault(); e.stopImmediatePropagation();
    tab.click();
    setTimeout(function(){ window.mqScoresOpen(teams, function(){ pass = true; cell.click(); pass = false; }); }, 60);
  }, true);
})();

/* Dec 25 (owner): no "Calls locked" / "New calls" boxes. While waiting for 9 AM, one green countdown sits next to the profile. */
(function(){
  if(window.__mqNextClock) return; window.__mqNextClock = true;
  function left(){
    try{
      var p = {}; new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', hourCycle: 'h23', hour: '2-digit', minute: '2-digit', second: '2-digit' }).formatToParts(new Date()).forEach(function(x){ p[x.type] = +x.value; });
      var s = (9 * 3600 - (p.hour * 3600 + p.minute * 60 + p.second) + 86400) % 86400;
      return [s / 3600, s % 3600 / 60, s % 60].map(function(v){ return ('0' + Math.floor(v)).slice(-2); }).join(':');
    }catch(e){ return ''; }
  }
  function tick(){
    var el = document.getElementById('mq-nextclock'), top = document.getElementById('top-clock');
    var waiting = document.getElementById('mq-pre-drop') || document.getElementById('mq-lk-top');
    var side = top && top.parentNode;
    var shown = !!top && top.offsetParent !== null && getComputedStyle(top).visibility !== 'hidden'; /* phones keep it in place but invisible */
    if(!waiting || !side || shown){ if(el) el.remove(); return; }
    if(!el){
      el = document.createElement('div'); el.id = 'mq-nextclock';
      var k = document.createElement('span'); k.textContent = 'New calls in';
      el.appendChild(k); el.appendChild(document.createElement('b'));
      side.insertBefore(el, top);
    }
    el.lastChild.textContent = left();
  }
  setInterval(tick, 500); tick();
})();

/* Christmas Day 2026 only: snow, a sleigh, a hat on the logo and one Santa hello. Ends by itself Dec 26, 9 AM ET.
 * Everything floats above the page, ignores taps (except the card's close button) and moves no layout. */
(function(){
  if(window.__mqXmas) return; window.__mqXmas = true;
  var END = Date.parse('2026-12-26T14:00:00Z');
  var preview = /[?&]xmas=1(&|$)/.test(location.search);
  if(!preview && (Date.now() >= END || Date.now() < Date.parse('2026-12-25T05:00:00Z'))) return;
  var root = document.createElement('div'); root.id = 'mq-xmas';
  var css = document.createElement('style'); css.id = 'mq-xmas-css';
  css.textContent =
    '#mq-xmas canvas{position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:9000}' +
    '#mq-sleigh{position:fixed;left:0;top:17vh;width:400px;overflow:visible;pointer-events:none;z-index:9001;transform:translateX(-440px);animation:mqfly 22s linear 1.5s infinite;filter:drop-shadow(0 6px 10px rgba(0,0,0,.45))}' +
    '#mq-sleigh .g1{animation:mqg .44s steps(1) infinite}#mq-sleigh .g2{animation:mqg2 .44s steps(1) infinite}@keyframes mqg{0%{opacity:1}50%{opacity:0}}@keyframes mqg2{0%{opacity:0}50%{opacity:1}}' +
    '#mq-sleigh .bob{animation:mqbob .88s ease-in-out infinite}@keyframes mqbob{50%{transform:translateY(-4px)}}#mq-sleigh .sp{animation:mqsp 1.2s ease-in-out infinite}@keyframes mqsp{50%{opacity:.15}}' +
    '#mq-lights{position:fixed;left:0;right:0;top:0;pointer-events:none;z-index:8999}#mq-lights .lb{animation:mqsp 1.8s ease-in-out infinite}#mq-lights .l1,#mq-lights .l3{animation-delay:-.9s}' +
    '#mq-tree{position:absolute;width:24px;pointer-events:none}#mq-tree .tw{animation:mqsp 1.6s ease-in-out infinite}#mq-tree .t2{animation-delay:-.8s}' +
    '#daily-questions-container .predict-card{position:relative}#daily-questions-container .predict-card::after{content:"";position:absolute;left:10px;right:10px;top:-3px;height:13px;pointer-events:none;background:url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 width=%2780%27 height=%2713%27%3E%3Cpath fill=%27%23F4F8FF%27 d=%27M0 0h80v4c-6 0-6 5-11 5s-5-4-10-4-4 8-10 8-5-8-11-8-6 5-12 5-5-6-11-6S8 10 4 8 2 4 0 4z%27/%3E%3C/svg%3E") repeat-x}' +
    '.mq-pop{position:fixed;pointer-events:none;z-index:9003;font-size:15px;color:#fff;animation:mqpop .75s ease-out forwards}@keyframes mqpop{to{transform:translate(var(--dx),var(--dy)) rotate(200deg);opacity:0}}' +
    '@keyframes mqfly{0%{transform:translate(-440px,36px) rotate(-3deg)}22%{transform:translate(35vw,-18px) rotate(-1deg)}45%{transform:translate(108vw,4px) rotate(2deg)}100%{transform:translate(108vw,4px)}}' +
    '#mq-santa{position:fixed;right:12px;bottom:calc(env(safe-area-inset-bottom,0px) + 96px);z-index:9002;display:flex;align-items:flex-end;gap:8px;animation:mqup .6s ease-out both}' +
    '@keyframes mqup{from{transform:translateY(160%);opacity:0}to{transform:none;opacity:1}}' +
    '#mq-santa .say{background:#fff;color:#1D2026;border-radius:14px;padding:10px 34px 10px 14px;font:700 15px/1.3 Barlow,sans-serif;position:relative;margin-bottom:30px;box-shadow:0 8px 24px rgba(0,0,0,.45)}' +
    '#mq-santa .say b{display:block;font:800 22px/1.1 "Big Shoulders Display",sans-serif;text-transform:uppercase;color:#B5332F}' +
    '#mq-santa button{position:absolute;top:2px;right:4px;border:0;background:none;color:#6b7280;font-size:20px;line-height:1;padding:6px;cursor:pointer}' +
    '#mq-santa svg{width:96px;flex:none}' +
    'nav #nav-home-link{overflow:visible}#mq-hat{position:absolute;width:33px;pointer-events:none;transform:rotate(-20deg)}' +
    '@media (max-width:899px){#mq-sleigh{width:270px}#mq-tree{width:19px}#mq-hat{width:29px}#mq-lights{width:154vw;max-width:none !important;transform:scale(.65);transform-origin:0 0}}' +
    '@media (prefers-reduced-motion:reduce){#mq-xmas canvas,#mq-sleigh,.mq-pop{display:none}#mq-lights .lb,#mq-tree .tw{animation:none}#mq-santa{animation:none}}';
  var HAT = '<path d="M7 29C9 15 17 5 28 4c9-1 14 7 17 19l-6-1c-2-5-4-8-7-9l5 16z" fill="#D0342F"/><path d="M28 4c9-1 14 7 17 19l-6-1c-2-7-6-12-13-14z" fill="#A82622"/>' +
    '<g fill="#fff"><circle cx="9" cy="31" r="5"/><circle cx="16" cy="30" r="5.4"/><circle cx="24" cy="29.5" r="5.6"/><circle cx="32" cy="30" r="5.4"/><circle cx="38" cy="31" r="4.6"/><circle cx="43" cy="25" r="6"/></g><circle cx="45" cy="23" r="2.5" fill="#E8EEF5"/>';
  var TREE = '<svg id="mq-tree" viewBox="0 0 40 52" aria-hidden="true"><rect x="17" y="43" width="6" height="8" rx="1" fill="#8A5A34"/>' +
    '<path d="M20 22L37 45c-10 3-24 3-34 0z" fill="#2E8B57"/><path d="M20 14l14 21c-8 3-20 3-28 0z" fill="#38A169"/><path d="M20 7l11 17c-6 2.5-16 2.5-22 0z" fill="#48BB78"/>' +
    '<path d="M11 22q9 6 18 1M8 33q12 7 24 0M5 43q15 7 30-1" stroke="#F6C445" stroke-width="1.4" fill="none"/>' +
    '<g class="tw"><circle cx="16" cy="20" r="2.2" fill="#FF5A52"/><circle cx="27" cy="31" r="2.2" fill="#FFD45E"/><circle cx="12" cy="40" r="2.2" fill="#7CC4FF"/></g>' +
    '<g class="tw t2"><circle cx="24" cy="18" r="2" fill="#7CC4FF"/><circle cx="14" cy="31" r="2.2" fill="#FFD45E"/><circle cx="27" cy="42" r="2.3" fill="#FF5A52"/></g>' +
    '<path d="M20 0l2.1 4.3 4.7.7-3.4 3.3.8 4.7L20 10.800l-4.200 2.200.8-4.700L13.200 5l4.7-.7z" fill="#FFD45E"/></svg>';
  var SANTA = '<svg viewBox="0 0 100 110" aria-hidden="true"><path d="M14 110c2-26 17-36 36-36s34 10 36 36z" fill="#C63D38"/><rect x="45" y="80" width="10" height="30" fill="#fff"/>' +
    '<circle cx="50" cy="50" r="23" fill="#F2C6A5"/><path d="M25 54c0 28 14 38 25 38s25-10 25-38c-6 9-13 8-25 3-12 5-19 6-25-3z" fill="#fff"/>' +
    '<circle cx="41" cy="46" r="2.8" fill="#1D2026"/><circle cx="59" cy="46" r="2.8" fill="#1D2026"/><circle cx="50" cy="54" r="5" fill="#E58F7B"/>' +
    '<path d="M50 59c-6-3-15 0-16 5 7 3 13 1 16-2 3 3 9 5 16 2-1-5-10-8-16-5z" fill="#fff"/>' +
    '<path d="M27 37C31 14 49 5 64 11c9 4 15 14 17 26l-10-6 3 8z" fill="#C63D38"/><rect x="23" y="31" width="54" height="11" rx="5.5" fill="#fff"/><circle cx="82" cy="38" r="7" fill="#fff"/></svg>';
  function deer(x, d, lead){
    var legs = function(cls, p){ return '<path class="' + cls + '" style="animation-delay:' + d + 's" d="' + p + '"/>'; };
    return '<g transform="translate(' + x + ' 6)"><g class="bob" style="animation-delay:' + d + 's">' +
      '<g stroke="#8A5434" stroke-width="3.600" fill="none" stroke-linecap="round" stroke-linejoin="round">' +
      legs('g1', 'M33 52L45 61L55 59M13 52L4 61L-3 68M28 53L38 65L47 66M17 53L9 64L4 72') +
      legs('g2', 'M33 53L37 64L31 73M13 53L20 63L15 73M28 54L27 66L19 70M17 54L26 62L24 73') + '</g>' +
      '<path d="M7 42l-7-6 3 12z" fill="#F3E6D3"/><ellipse cx="22" cy="47" rx="18" ry="10" fill="#B0744A"/><path d="M8 52q14 9 30-1-14 3-30 1z" fill="#E2B98F"/>' +
      '<path d="M31 43c5-6 5-12 8-17l10 4c-3 7-2 17-11 25z" fill="#B0744A"/><path d="M40 23l-9-5 3 9z" fill="#8A5434"/>' +
      '<ellipse cx="46" cy="27" rx="9.500" ry="7.500" fill="#B0744A"/><ellipse cx="53" cy="30" rx="6" ry="4.600" fill="#D9A77C"/><circle cx="48" cy="25" r="1.600" fill="#1D2026"/>' +
      '<path d="M43 21C40 12 34 13 32 4M37.500 13l-8 1M35 9l2-8M47 20c1-9 8-9 9-17M52 11l9 0M55 8l-3-7" stroke="#E6C79C" stroke-width="2.500" fill="none" stroke-linecap="round"/>' +
      '<path d="M35 39q7 6 13 5" stroke="#C4332F" stroke-width="3.500" fill="none"/><circle cx="43" cy="45" r="2.800" fill="#F6C445"/>' +
      (lead ? '<circle cx="59" cy="29" r="7" fill="#FF4B45" opacity=".35"/><circle cx="59" cy="29" r="3.600" fill="#FF4B45"/>' : '<circle cx="58.500" cy="29" r="2.400" fill="#3B2418"/>') + '</g></g>';
  }
  var star = function(x, y, r, d){ return '<path class="sp" style="animation-delay:' + d + 's" fill="#FFE9A6" d="M' + x + ' ' + (y - r) + 'l' + r * .3 + ' ' + r * .7 + ' ' + r * .7 + ' ' + r * .3 + '-' + r * .7 + ' ' + r * .3 + '-' + r * .3 + ' ' + r * .7 + '-' + r * .3 + '-' + r * .7 + '-' + r * .7 + '-' + r * .3 + ' ' + r * .7 + '-' + r * .3 + 'z"/>'; };
  var SLEIGH = '<svg id="mq-sleigh" viewBox="-34 0 374 90" aria-hidden="true">' +
    star(-26, 66, 6, 0) + star(-12, 50, 4, .3) + star(-4, 74, 5, .6) + star(8, 62, 3, .9) +
    '<g class="bob"><path d="M17 45C3 36 8 17 23 19c4-9 18-7 17 4 11 2 14 16 6 23z" fill="#2F7A55"/><path d="M24 20q7 5 15 2" stroke="#F6C445" stroke-width="2.500" fill="none"/>' +
    '<rect x="14" y="9" width="12" height="12" rx="1.500" fill="#F6C445" transform="rotate(-14 20 15)"/><path d="M20 9v12M14 15h12" stroke="#fff" stroke-width="2" transform="rotate(-14 20 15)"/>' +
    '<rect x="33" y="14" width="11" height="11" rx="1.500" fill="#4A90D9" transform="rotate(16 38 19)"/><path d="M38.500 14v11" stroke="#fff" stroke-width="2" transform="rotate(16 38 19)"/>' +
    '<path d="M50 56c0-18 6-25 17-25s16 9 16 25z" fill="#C4332F"/><circle cx="68" cy="24" r="9" fill="#F2C6A5"/><path d="M59 26c0 14 8 17 12 16 6-2 8-9 7-16-4 4-7 4-10 1-3 3-5 3-9-1z" fill="#fff"/><circle cx="72" cy="22" r="1.400" fill="#1D2026"/><circle cx="77" cy="26" r="2.200" fill="#E58F7B"/>' +
    '<path d="M58 18c2-12 17-15 22-2l-5-1C68 12 63 13 58 18z" fill="#C4332F"/><path d="M60 18c-5 1-9 5-10 10l7-4z" fill="#C4332F"/><rect x="58" y="15" width="21" height="5" rx="2.500" fill="#fff"/><circle cx="49" cy="29" r="3.800" fill="#fff"/>' +
    '<path d="M71 40q9 7 17-1" stroke="#C4332F" stroke-width="7" fill="none" stroke-linecap="round"/><circle cx="90" cy="38" r="4" fill="#2B2F36"/>' +
    '<path d="M14 41c12-1 16 14 34 14h28c11 0 14-9 17-20 8-4 17 2 13 10-6 4-7-3-3-3M14 41c-7 2 0 29 24 29h36c16 0 26-9 29-24L91 40z" fill="#C4332F"/>' +
    '<path d="M14 41c12-1 16 14 34 14h28c11 0 14-9 17-20" stroke="#F6C445" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M30 62q10 7 22 0t24-1" stroke="#F6C445" stroke-width="1.800" fill="none"/>' +
    '<path d="M36 70v10M76 70v10M16 80h78c18 0 21-19 7-19-9 0-9 11-1 10" stroke="#F6C445" stroke-width="3.600" fill="none" stroke-linecap="round"/></g>' +
    '<path d="M92 39Q125 66 165 49T224 50T283 50" stroke="#E6C79C" stroke-width="1.600" fill="none"/>' +
    deer(130, 0, false) + deer(195, -.18, false) + deer(260, -.36, true) + '</svg>';
  var LIGHTS = '<svg id="mq-lights" aria-hidden="true" width="100%" height="24"><defs><pattern id="mqstr" width="120" height="24" patternUnits="userSpaceOnUse">' +
    '<path d="M0 2q15 9 30 0t30 0t30 0t30 0" stroke="#39503F" stroke-width="1.600" fill="none"/>' +
    [['#FF5A52', 15], ['#FFD45E', 45], ['#58C494', 75], ['#7CC4FF', 105]].map(function(c, i){ return '<g class="lb l' + i + '"><circle cx="' + c[1] + '" cy="12" r="8" fill="' + c[0] + '" opacity=".22"/><rect x="' + (c[1] - 2.5) + '" y="5" width="5" height="4" fill="#39503F"/><ellipse cx="' + c[1] + '" cy="13" rx="3.500" ry="5" fill="' + c[0] + '"/></g>'; }).join('') +
    '</pattern></defs><rect width="100%" height="24" fill="url(#mqstr)"/></svg>';
  function start(){
    document.head.appendChild(css); document.body.appendChild(root);
    var cv = document.createElement('canvas'); root.appendChild(cv);
    var g = cv.getContext('2d'), flakes = [], W = 0, H = 0, last = 0;
    function size(){ W = cv.width = innerWidth; H = cv.height = innerHeight; var n = W < 700 ? 45 : 90; flakes = [];
      for(var i = 0; i < n; i++) flakes.push({ x: Math.random() * W, y: Math.random() * H, r: 1 + Math.random() * 2.2, v: 18 + Math.random() * 34, p: Math.random() * 6 }); }
    function draw(t){
      if(!root.isConnected) return;
      var dt = Math.min((t - last) / 1000 || 0, .05); last = t;
      g.clearRect(0, 0, W, H); g.fillStyle = 'rgba(255,255,255,.7)';
      flakes.forEach(function(f){ f.y += f.v * dt; f.p += dt; f.x += Math.sin(f.p) * 12 * dt; if(f.y > H + 4){ f.y = -4; f.x = Math.random() * W; } g.beginPath(); g.arc(f.x, f.y, f.r, 0, 6.3); g.fill(); });
      requestAnimationFrame(draw);
    }
    size(); addEventListener('resize', size); requestAnimationFrame(draw);
    root.insertAdjacentHTML('beforeend', SLEIGH + LIGHTS);
    /* the light string hangs just under the scores strip, wherever that is */
    var hang = function(){ var l = document.getElementById('mq-lights'), st = document.getElementById('sched-today'); if(!l) return; l.style.visibility = st && st.offsetHeight ? '' : 'hidden'; /* never draw over the scores strip while it loads */ if(st) l.style.top = Math.max(0, Math.round(st.getBoundingClientRect().bottom)) + 'px'; };
    hang(); addEventListener('scroll', hang, { passive: true }); addEventListener('resize', hang); var hi = setInterval(function(){ if(root.isConnected) hang(); else clearInterval(hi); }, 250);
    /* a little burst of snow on every Yes or No */
    document.addEventListener('click', function(e){
      if(!root.isConnected || !e.target.closest || !e.target.closest('#daily-questions-container .opt')) return;
      for(var i = 0; i < 12; i++){
        var p = document.createElement('span'), a = i / 12 * 6.283, r = 36 + Math.random() * 34;
        p.className = 'mq-pop'; p.textContent = '\u2744'; p.style.left = e.clientX + 'px'; p.style.top = e.clientY + 'px';
        p.style.setProperty('--dx', Math.cos(a) * r + 'px'); p.style.setProperty('--dy', Math.sin(a) * r + 'px');
        root.appendChild(p); setTimeout(p.remove.bind(p), 800);
      }
    }, true);
    /* shared calls carry a holiday line today */
    var share = window.mqShare;
    if(share) window.mqShare = function(m, btn){ if(root.isConnected && /^Marqit \u00b7 /.test(m)) m = '\uD83C\uDF84 My Christmas calls\n' + m; return share(m, btn); };
    var home = document.getElementById('nav-home-link');
    var logo = home && home.querySelector('img');
    if(logo){
      logo.insertAdjacentHTML('afterend', '<svg id="mq-hat" viewBox="0 0 50 38" aria-hidden="true">' + HAT + '</svg>');
      /* sit on the M wherever this screen size puts the logo */
      var sit = function(){ var h = document.getElementById('mq-hat'); if(h){ h.style.left = (logo.offsetLeft - 11) + 'px'; h.style.top = (logo.offsetTop - 14) + 'px'; }
        var t = document.getElementById('mq-tree'); if(t){ t.style.left = (logo.offsetLeft + logo.offsetWidth + 3) + 'px'; t.style.top = (logo.offsetTop + logo.offsetHeight - t.getBoundingClientRect().height) + 'px'; } };
      sit(); addEventListener('resize', sit); addEventListener('load', sit); setTimeout(sit, 1500); setTimeout(sit, 4000);
    }
    var seen = false; try{ seen = localStorage.getItem('mq_santa_2026') === '1'; }catch(e){}
    if(!seen || preview) setTimeout(function(){
      var s = document.createElement('div'); s.id = 'mq-santa';
      s.innerHTML = '<div class="say"><button type="button" aria-label="Close">\u00d7</button><b>Merry Christmas!</b>Make your three calls today.</div>' + SANTA;
      root.appendChild(s);
      try{ localStorage.setItem('mq_santa_2026', '1'); }catch(e){}
      var bye = function(){ s.remove(); };
      s.querySelector('button').onclick = bye; setTimeout(bye, 9000);
    }, 2500);
    var stop = setInterval(function(){ if(!preview && Date.now() >= END){ clearInterval(stop); root.remove(); css.remove(); ['mq-hat', 'mq-tree'].forEach(function(id){ var h = document.getElementById(id); if(h) h.remove(); }); } }, 30000);
  }
  start();
})();

/* v3gv (Dec 26, owner): guests appear in the voted list. They count in "voted", never toward the prize. */
(function(){
  if(window.__mqGuestVoters) return; window.__mqGuestVoters = true;
  var t = null;
  function add(card){
    var id = card.getAttribute('data-question-id'), first = card.querySelector('.pv-u:not(.mq-guest)'), count = card.querySelector('.foot-count');
    var s = window.mqSb; if(!s || !id || !first || !count) return;
    var list = first.parentNode, total = parseInt(count.textContent.replace(/[^\d]/g, ''), 10) || 0;
    if(list.getAttribute('data-mq-guests') === String(total) || list.getAttribute('data-mq-busy')) return;
    list.setAttribute('data-mq-busy', '1');
    s.from('predictions').select('question_id', { count: 'exact', head: true }).eq('question_id', id).then(function(r){
      list.removeAttribute('data-mq-busy');
      if(!r || r.error || r.count == null) return;
      list.setAttribute('data-mq-guests', String(total));
      [].forEach.call(list.querySelectorAll('.mq-guest'), function(g){ g.remove(); });
      for(var i = 0; i < total - r.count; i++){
        var el = document.createElement('span'); el.className = 'pv-u mq-guest';
        el.innerHTML = '<i class="vtr-av" style="background:#3a3e47">G</i>Guest';
        list.appendChild(el);
      }
    }, function(){ list.removeAttribute('data-mq-busy'); });
  }
  function run(){ [].forEach.call(document.querySelectorAll('#daily-questions-container .predict-card'), add); }
  new MutationObserver(function(){ clearTimeout(t); t = setTimeout(run, 200); }).observe(document.body, { childList: true, subtree: true });
})();

/* Dec 30, owner: college football calls were tagged NHL / NFL (the tag is guessed from words like "Hurricanes"). If a call names a team that today's strip lists under a college league, show that league. */
(function(){
  if(window.__mqCollegeTag) return; window.__mqCollegeTag = true;
  setInterval(function(){
    var row = document.querySelector('#sched-today .sstrip-league'); if(!row) return;
    var league = '', teams = [];
    [].forEach.call(row.parentNode.children, function(n){
      if(n.classList.contains('sstrip-league')){ league = n.textContent.trim().toUpperCase(); return; }
      if(!/^NCAA/.test(league)) return;
      [].forEach.call(n.querySelectorAll('[title],[aria-label]'), function(t){
        var name = t.getAttribute('title') || t.getAttribute('aria-label') || '';
        if(name.indexOf(' ') > 0) teams.push({ name: name, league: league });
      });
    });
    if(!teams.length) return;
    [].forEach.call(document.querySelectorAll('.predict-card[data-question-id]'), function(c){
      var q = c.querySelector('.ticket-q'); if(!q) return;
      var hit = teams.filter(function(t){ return q.textContent.indexOf(t.name) > -1; })[0]; if(!hit) return;
      [].forEach.call(c.querySelectorAll('span,small,b,em'), function(e){
        if(!e.children.length && /^(NFL|NHL|NBA|MLB|WNBA)$/.test(e.textContent.trim())) e.textContent = hit.league;
      });
    });
  }, 500);
})();

/* Jan 1 (lag fix): mark the boxes around avatars with a class. Styles that searched the whole page for them made every update slow. */
(function(){
  if(window.__mqAvTag) return; window.__mqAvTag = true;
  var queued = false;
  function tag(){
    queued = false;
    [].forEach.call(document.querySelectorAll('.mq-avw'), function(p){ if(!p.querySelector(':scope > img.av-photo[data-u]')){ p.classList.remove('mq-avw'); p.removeAttribute('data-avu'); } });
    [].forEach.call(document.querySelectorAll('img.av-photo[data-u]'), function(i){
      var p = i.parentNode, u = i.getAttribute('data-u'); if(!p || !p.classList) return;
      if(!p.classList.contains('mq-avw')) p.classList.add('mq-avw');
      if(p.getAttribute('data-avu') !== u) p.setAttribute('data-avu', u);
    });
    [].forEach.call(document.querySelectorAll('.av-initial[data-u]'), function(i){ var p = i.parentNode; if(p && p.classList && !p.classList.contains('mq-avi')) p.classList.add('mq-avi'); });
  }
  function queue(){ if(!queued){ queued = true; setTimeout(tag, 60); } }
  new MutationObserver(queue).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['data-u'] });
  tag();
})();

/* One-off (Jan 2, 2027): Rose Bowl moved a day. One slim row above the questions; goes away when Jan 1 is scored. */
(function(){
  if(window.__mqRose) return; window.__mqRose = true;
  var done = false, end = Date.parse('2027-01-03T14:00:00Z');
  function draw(){
    var n = document.getElementById('mq-rose'), q = document.getElementById('daily-questions-container');
    if(done || Date.now() > end){ if(n) n.remove(); return; }
    if(!q || !q.parentNode) return;
    if(!n){
      n = document.createElement('div'); n.id = 'mq-rose';
      n.textContent = 'Rose Bowl postponed to Saturday. Friday picks still count. All results post tonight after the game.';
      n.style.cssText = 'box-sizing:border-box;width:100%;margin:0 auto 10px;padding:8px 12px;border:1px solid rgba(242,183,5,.6);border-radius:12px;background:rgba(242,183,5,.12);font-size:12px;line-height:1.35;text-align:center';
      q.parentNode.insertBefore(n, q);
    }
    var c = q.firstElementChild, w = c ? c.offsetWidth : 0;
    if(w > 200) n.style.maxWidth = w + 'px';
  }
  function check(){
    var s = window.mqSb; if(!s || !s.from) return;
    s.from('daily_questions').select('resolved,voided').eq('question_date', '2027-01-01').then(function(r){
      if(!r || r.error || !r.data || !r.data.length) return;
      done = r.data.every(function(x){ return x.resolved || x.voided; }); draw();
    }, function(){});
  }
  setTimeout(draw, 800); setTimeout(check, 2500); setInterval(draw, 1500); setInterval(check, 60000);
})();
