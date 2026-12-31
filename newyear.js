/* New Year 2027. Switches itself on by the player's own calendar and off again; nothing shows before Dec 31.
 *   Dec 31: countdown to midnight, light fireworks, a burst on the third pick, a big show at midnight.
 *   Jan 1:  Happy New Year pop-up (once), gold confetti, tap empty space for a firework, "My 2026" share card.
 * Previews: ?ny=eve  ?ny=midnight (10 second countdown)  ?ny=day
 * Effects float above the page and ignore taps; the scores strip is never touched. */
(function(){
  if(window.__mqNewYear) return; window.__mqNewYear = true;
  var EVE = new Date(2026, 11, 31).getTime(), MID = new Date(2027, 0, 1).getTime(), END = new Date(2027, 0, 2).getTime();
  var pv = (location.search.match(/[?&]ny=(eve|midnight|day)(&|$)/) || [])[1];
  var target = pv === 'midnight' ? Date.now() + 10000 : (pv === 'eve' ? Date.now() + (5 * 3600 + 23 * 60) * 1000 : MID);
  var calm = false; try{ calm = matchMedia('(prefers-reduced-motion: reduce)').matches; }catch(e){}
  var phase = null, on = false, cv, g, parts = [], rockets = [], W = 0, H = 0, raf = 0, last = 0, nextAuto = 0, showEnd = 0, nextShow = 0, nextFlake = 0, confettiEnd = 0;
  var COLORS = ['#FFD45E', '#FF5A52', '#58C494', '#7CC4FF', '#C58BFF', '#FFFFFF'], GOLD = ['#FFD45E', '#F6C445', '#FFE9A6', '#D9A52B'];
  var box;

  function now(){ return Date.now(); }
  function which(){
    if(pv === 'day') return 'day';
    if(pv) return now() < target ? 'eve' : 'day';
    var t = now();
    return t < EVE || t >= END ? null : (t < MID ? 'eve' : 'day');
  }
  function pick(a){ return a[Math.floor(Math.random() * a.length)]; }

  /* ---------- drawing ---------- */
  function size(){ if(!cv) return; W = cv.width = innerWidth; H = cv.height = innerHeight; }
  function burst(x, y, n, power){
    var c = pick(COLORS), c2 = pick(COLORS);
    function ring(m, sp, col, even){
      for(var i = 0; i < m; i++){
        var a = even ? i / m * 6.283 : Math.random() * 6.283, v = even ? sp : sp * (.35 + Math.random() * .65);
        parts.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 1, fade: .42 + Math.random() * .3, c: col });
      }
    }
    ring(n, power * 1.15, c, false); ring(Math.round(n * .45), power * .55, c2, true); ring(14, power * .25, '#FFFFFF', false);
    parts.push({ flash: true, x: x, y: y, life: 1, c: c });
    wake();
  }
  function launch(x, y, n, power){ rockets.push({ x: x, y: H + 10, ty: y, v: Math.max(380, (H - y) * 1.3), n: n, power: power, c: pick(COLORS) }); wake(); }
  function flake(){ parts.push({ conf: true, x: Math.random() * W, y: -10, vx: (Math.random() - .5) * 30, vy: 45 + Math.random() * 55, life: 1, rot: Math.random() * 6, spin: 2 + Math.random() * 4, c: pick(GOLD) }); }
  function wake(){ if(!raf && cv){ last = 0; raf = requestAnimationFrame(frame); } }
  function frame(t){
    raf = 0; if(!cv) return;
    var dt = last ? Math.min((t - last) / 1000, .05) : .016; last = t;
    g.clearRect(0, 0, W, H);
    g.globalCompositeOperation = 'lighter';
    for(var i = rockets.length - 1; i >= 0; i--){
      var r = rockets[i]; r.y -= r.v * dt;
      g.globalAlpha = .9; g.fillStyle = r.c; g.fillRect(r.x - 1.5, r.y, 3, 12);
      if(r.y <= r.ty){ rockets.splice(i, 1); burst(r.x, r.ty, r.n, r.power); }
    }
    for(var j = parts.length - 1; j >= 0; j--){
      var p = parts[j];
      if(p.flash){
        p.life -= 3 * dt; if(p.life <= 0){ parts.splice(j, 1); continue; }
        g.globalAlpha = p.life * .28; g.fillStyle = p.c; g.beginPath(); g.arc(p.x, p.y, 70 - p.life * 40, 0, 6.283); g.fill();
      } else if(p.conf){
        p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.spin * dt;
        if(p.y > H + 12){ parts.splice(j, 1); continue; }
        g.globalAlpha = .9; g.fillStyle = p.c; g.save(); g.translate(p.x, p.y); g.rotate(p.rot); g.fillRect(-3.5, -2 * Math.abs(Math.cos(p.rot)), 7, 4 * Math.abs(Math.cos(p.rot)) + 1); g.restore();
      } else {
        p.life -= p.fade * dt; if(p.life <= 0){ parts.splice(j, 1); continue; }
        var ox = p.x, oy = p.y;
        p.vx *= 1 - 1.3 * dt; p.vy = p.vy * (1 - 1.3 * dt) + 90 * dt; p.x += p.vx * dt; p.y += p.vy * dt;
        g.globalAlpha = Math.max(0, p.life); g.strokeStyle = p.c; g.lineWidth = 3.2; g.lineCap = 'round';
        g.beginPath(); g.moveTo(ox - p.vx * .07, oy - p.vy * .07); g.lineTo(p.x, p.y); g.stroke();
      }
    }
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    if(parts.length || rockets.length) raf = requestAnimationFrame(frame);
  }
  function show(ms){ if(!calm){ showEnd = now() + ms; nextShow = 0; } }

  /* ---------- page pieces ---------- */
  var CSS = '#mq-ny-bar.eve{padding:0 14px 16px;overflow:hidden;background:radial-gradient(120% 90% at 50% 0,#3B2A6B 0,#171A38 55%,#0E1024 100%);border:2px solid #FFD45E;box-shadow:0 0 28px rgba(255,212,94,.35)}' +
    '#mq-ny-bar.eve svg{display:block;width:100%;height:auto}#mq-ny-bar .yr{font:800 62px "Big Shoulders Display",sans-serif;fill:#FFD45E}#mq-ny-bar .clk{display:flex;justify-content:center;gap:10px;margin:8px 0}#mq-ny-bar .clk span{min-width:82px;padding:6px 0 8px;border-radius:12px;background:rgba(255,255,255,.08);border:1px solid rgba(255,212,94,.4);font-size:10px;letter-spacing:.16em;text-transform:uppercase;color:#C9C6E8}#mq-ny-bar .clk b{font-size:44px}#mq-ny-bar p{margin:4px 0 0;color:#fff}' +
    '#daily-questions-container .predict-card{border:2px solid #E8BC45 !important;box-shadow:0 0 18px rgba(255,212,94,.22) !important}' +
    '.tw{animation:mqnytw 1.6s ease-in-out infinite}@keyframes mqnytw{50%{opacity:.25}}' +
    '#mq-ny-hello{position:fixed;right:10px;bottom:calc(env(safe-area-inset-bottom,0px) + 96px);z-index:9001;display:flex;align-items:flex-end;gap:6px;animation:mqnyup .6s ease-out both}@keyframes mqnyup{from{transform:translateY(160%);opacity:0}}#mq-ny-hello svg{width:74px;flex:none}' +
    '#mq-ny-hello .say{position:relative;max-width:230px;margin-bottom:40px;padding:10px 32px 10px 14px;border-radius:14px;background:#fff;color:#1D2026;font:700 14px/1.3 Barlow,sans-serif;box-shadow:0 8px 24px rgba(0,0,0,.45)}#mq-ny-hello .say b{display:block;font:800 22px/1.1 "Big Shoulders Display",sans-serif;text-transform:uppercase}#mq-ny-hello button{position:absolute;top:2px;right:4px;border:0;background:none;color:#6b7280;font-size:20px;padding:6px;cursor:pointer}' +
    '@media (prefers-reduced-motion:reduce){.tw,#mq-ny-hello{animation:none}}' +
    '#mq-ny-fx{position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:9000}' +
    '#mq-ny-bar{box-sizing:border-box;width:min(560px,calc(100% - 40px));margin:12px auto;padding:12px 16px;border-radius:14px;text-align:center;background:linear-gradient(135deg,#1B1F3A,#2A2140);border:1px solid rgba(255,212,94,.45);color:#fff;font:600 13px/1.3 Barlow,sans-serif}' +
    '#mq-ny-bar b{display:block;font:800 34px/1.05 "Big Shoulders Display",sans-serif;letter-spacing:.04em;color:#FFD45E;font-variant-numeric:tabular-nums;text-transform:uppercase}' +
    '#mq-ny-bar small{display:block;letter-spacing:.14em;text-transform:uppercase;font-size:11px;color:#C9C6E8}' +
    '#mq-ny-year{box-sizing:border-box;width:min(560px,calc(100% - 40px));margin:0 auto 14px;padding:16px;border-radius:16px;background:#1D2026;border:1px solid rgba(255,212,94,.45);color:#fff;text-align:center;font-family:Barlow,sans-serif}' +
    '#mq-ny-year h3{margin:0 0 10px;font:800 24px/1.1 "Big Shoulders Display",sans-serif;text-transform:uppercase;color:#FFD45E}' +
    '#mq-ny-year .st{display:flex;justify-content:space-around;gap:8px;margin-bottom:14px}#mq-ny-year .st span{font-size:12px;color:#aeb4bf}#mq-ny-year .st b{display:block;font:800 30px/1.1 "Big Shoulders Display",sans-serif;color:#fff}' +
    '#mq-ny-year button,#mq-ny-pop button.go{border:0;border-radius:10px;background:#FFD45E;color:#1D2026;font:800 15px Barlow,sans-serif;padding:12px 22px;cursor:pointer}' +
    '#mq-ny-pop{position:fixed;inset:0;z-index:9002;display:flex;align-items:center;justify-content:center;background:rgba(8,9,20,.7);padding:24px}' +
    '#mq-ny-pop div{box-sizing:border-box;width:min(340px,100%);padding:28px 22px;border-radius:20px;text-align:center;background:linear-gradient(160deg,#1B1F3A,#2A2140);border:1px solid rgba(255,212,94,.6);color:#fff;font:600 15px/1.4 Barlow,sans-serif}' +
    '#mq-ny-pop b{display:block;font:800 30px/1.05 "Big Shoulders Display",sans-serif;text-transform:uppercase}#mq-ny-pop em{display:block;font:800 76px/1 "Big Shoulders Display",sans-serif;font-style:normal;color:#FFD45E;margin:4px 0 10px}' +
    '#mq-ny-pop p{margin:0 0 18px}';

  function el(tag, id, html){ var e = document.createElement(tag); e.id = id; if(html) e.innerHTML = html; return e; }
  function drop(id){ var e = document.getElementById(id); if(e) e.remove(); }

  function bar(){
    var b = document.getElementById('mq-ny-bar');
    if(!b){ if(!box || !box.parentNode) return null; b = el('div', 'mq-ny-bar'); box.parentNode.insertBefore(b, box); }
    return b;
  }
  function hero(){
    var star = '';
    [[24,30,1],[60,86,.7],[96,22,.55],[318,24,.8],[350,96,.6],[288,70,.45],[40,140,.5],[330,150,.9],[130,12,.4],[262,14,.5]].forEach(function(a, i){
      star += '<path class="tw" style="animation-delay:' + (i * .23) + 's" transform="translate(' + a[0] + ' ' + a[1] + ') scale(' + a[2] + ')" d="M0-11 2.6-2.6 11 0 2.6 2.6 0 11-2.6 2.6-11 0-2.6-2.6Z" fill="#FFE9A6"/>';
    });
    var facets = '';
    for(var r = -3; r <= 3; r++) for(var c = -3; c <= 3; c++) if(r * r + c * c <= 11) facets += '<rect class="tw" style="animation-delay:' + (((r + c + 6) % 5) * .2) + 's" x="' + (180 + c * 8 - 3.5) + '" y="' + (r * 8 - 3.5) + '" width="7" height="7" rx="1.5" fill="' + ((r + c) % 2 ? '#FFD45E' : '#FFF6D2') + '"/>';
    return '<svg viewBox="0 0 360 170" aria-hidden="true"><defs><radialGradient id="nyg"><stop offset="0" stop-color="#FFE9A6" stop-opacity=".75"/><stop offset="1" stop-color="#FFE9A6" stop-opacity="0"/></radialGradient></defs>' + star +
      '<rect x="178" y="0" width="4" height="150" rx="2" fill="#6E6A9A"/><g id="mq-ny-ball"><circle cx="180" cy="0" r="54" fill="url(#nyg)"/><circle cx="180" cy="0" r="30" fill="#B8860B"/>' + facets + '</g>' +
      '<text x="88" y="92" text-anchor="middle" class="yr">20</text><text x="272" y="92" text-anchor="middle" class="yr">27</text></svg>' +
      '<small>New Year\u2019s Eve</small><div class="clk"><span><b></b>hours</span><span><b></b>min</span><span><b></b>sec</span></div><p>The ball drops at midnight. Make your three calls first.</p>';
  }
  function countdown(){
    var b = bar(); if(!b) return;
    var s = Math.max(0, Math.ceil((target - now()) / 1000));
    var t = [s / 3600, s % 3600 / 60, s % 60].map(function(v){ return ('0' + Math.floor(v)).slice(-2); });
    if(!b.querySelector('.clk')){ b.className = 'eve'; b.innerHTML = hero(); }
    [].forEach.call(b.querySelectorAll('.clk b'), function(e, i){ e.textContent = t[i]; });
    /* the ball comes down the pole over the whole day */
    var ball = b.querySelector('#mq-ny-ball'); if(ball) ball.setAttribute('transform', 'translate(0 ' + Math.round(34 + 96 * (1 - Math.min(1, s / 86400))) + ')');
    hat(); hello();
  }
  function hat(){
    var home = document.getElementById('nav-home-link'), logo = home && home.querySelector('img'); if(!logo) return;
    var h = document.getElementById('mq-ny-hat');
    if(!h){ home.style.position = 'relative'; home.style.overflow = 'visible'; h = el('span', 'mq-ny-hat', '<svg width="24" height="28" viewBox="0 0 24 28" aria-hidden="true"><path d="M12 3 22 26H2Z" fill="#FFD45E"/><path d="M8.5 11 17.5 15M5.5 18 20 24" stroke="#C58BFF" stroke-width="3"/><circle cx="12" cy="3.5" r="3.5" fill="#fff"/></svg>'); home.appendChild(h); }
    h.style.cssText = 'position:absolute;pointer-events:none;line-height:0;transform:rotate(-22deg);left:' + (logo.offsetLeft - 11) + 'px;top:' + (logo.offsetTop - 15) + 'px';
  }
  var greeted = false;
  function hello(){
    if(greeted) return; greeted = true;
    var seen = false; try{ seen = localStorage.getItem('mq_hello_nye') === '1'; }catch(e){}
    if(seen && !pv) return;
    var p = el('div', 'mq-ny-hello', '<div class="say"><button type="button" aria-label="Close">\u00d7</button><b>Cheers!</b>Last three calls of 2026. Make them count.</div>' +
      '<svg viewBox="0 0 80 100" aria-hidden="true"><path d="M40 2 56 32H24Z" fill="#C58BFF"/><path d="M34 14 48 18M29 23 53 28" stroke="#FFD45E" stroke-width="3"/><circle cx="40" cy="4" r="4" fill="#fff"/><circle cx="40" cy="62" r="33" fill="#FFF6D2" stroke="#FFD45E" stroke-width="6"/><path d="M40 62V40M40 62 36 41" stroke="#8A6D1D" stroke-width="3" stroke-linecap="round"/><circle cx="29" cy="62" r="4" fill="#1D2026"/><circle cx="51" cy="62" r="4" fill="#1D2026"/><path d="M28 73q12 13 24 0" stroke="#1D2026" stroke-width="3.5" fill="none" stroke-linecap="round"/></svg>');
    document.body.appendChild(p);
    try{ localStorage.setItem('mq_hello_nye', '1'); }catch(e){}
    p.querySelector('button').onclick = function(){ p.remove(); };
    setTimeout(function(){ p.remove(); }, 12000);
  }
  function greeting(){ drop('mq-ny-hello'); var b = bar(); if(b) b.className = ''; if(b) b.innerHTML = '<small>Welcome to 2027</small><b>Happy New Year!</b>Tap an empty spot for a firework.'; }

  function popup(){
    var seen = false; try{ seen = localStorage.getItem('mq_ny_2027') === '1'; }catch(e){}
    if((seen && !pv) || document.getElementById('mq-ny-pop')) return;
    var p = el('div', 'mq-ny-pop', '<div role="dialog" aria-label="Happy New Year"><b>Happy New Year</b><em>2027</em><p>New year, fresh calls. Make your three today.</p><button type="button" class="go">Let\u2019s go</button></div>');
    document.body.appendChild(p);
    try{ localStorage.setItem('mq_ny_2027', '1'); }catch(e){}
    p.onclick = function(e){ if(e.target === p || e.target.className === 'go') p.remove(); };
  }

  /* ---------- "My 2026" card ---------- */
  var yearAsked = false;
  function get(k){ try{ return localStorage.getItem(k); }catch(e){ return null; } }
  function yearStats(sb){
    return sb.auth.getSession().then(function(r){
      var uid = r && r.data && r.data.session ? r.data.session.user.id : null;
      if(!uid && !get('mq_guest_device')) return null;
      return sb.from('daily_questions').select('id,question_date,correct_answer,slot').eq('resolved', true).eq('voided', false)
        .lte('question_date', '2026-12-31').order('question_date', { ascending: true }).order('slot', { ascending: true }).limit(1000).then(function(q){
        var qs = ((q && q.data) || []).filter(function(x){ return x.correct_answer; });
        if(!qs.length) return null;
        var ids = qs.map(function(x){ return x.id; });
        var ask = uid ? sb.from('predictions').select('question_id,choice').eq('user_id', uid).limit(1000)
                      : sb.rpc('get_guest_picks', { p_device_id: get('mq_guest_device'), p_question_ids: ids });
        return ask.then(function(p){
          var mine = {}; ((p && p.data) || []).forEach(function(x){ mine[x.question_id] = String(x.choice).toLowerCase(); });
          var n = 0, ok = 0, run = 0, best = 0, days = {};
          qs.forEach(function(x){
            if(!mine[x.id]) return;
            n++; days[x.question_date] = 1;
            if(mine[x.id] === String(x.correct_answer).toLowerCase()){ ok++; run++; if(run > best) best = run; } else run = 0;
          });
          return n ? { right: ok, total: n, best: best, days: Object.keys(days).length } : null;
        });
      });
    });
  }
  function picture(d){
    var c = document.createElement('canvas'); c.width = 1080; c.height = 1350;
    var x = c.getContext('2d'), F = '"Big Shoulders Display", Barlow, sans-serif';
    var bg = x.createLinearGradient(0, 0, 1080, 1350); bg.addColorStop(0, '#1B1F3A'); bg.addColorStop(1, '#2A2140'); x.fillStyle = bg; x.fillRect(0, 0, 1080, 1350);
    x.textAlign = 'center';
    function text(t, y, px, col){ x.fillStyle = col; x.font = '800 ' + px + 'px ' + F; x.fillText(t, 540, y); }
    text('MARQIT', 150, 90, '#FFFFFF'); text('MY 2026', 340, 160, '#FFD45E');
    text(d.right + ' / ' + d.total, 570, 180, '#FFFFFF'); text('CALLS RIGHT', 640, 48, '#AEB4BF');
    text(String(d.best), 850, 160, '#58C494'); text('BEST RUN IN A ROW', 920, 48, '#AEB4BF');
    text(String(d.days), 1100, 130, '#FFFFFF'); text(d.days === 1 ? 'DAY PLAYED' : 'DAYS PLAYED', 1170, 48, '#AEB4BF');
    text('playmarqit.com', 1290, 52, '#FFD45E');
    return c;
  }
  function shareYear(d, btn){
    var msg = 'My 2026 on Marqit: ' + d.right + '/' + d.total + ' calls right, best run ' + d.best + '.\nplaymarqit.com';
    var words = function(){ if(window.mqShare) window.mqShare(msg, btn); };
    try{ if(window.mqTrack) window.mqTrack('share_year'); }catch(e){}
    try{
      var url = picture(d).toDataURL('image/png'), bin = atob(url.split(',')[1]), a = new Uint8Array(bin.length);
      for(var i = 0; i < bin.length; i++) a[i] = bin.charCodeAt(i);
      var file = new File([a], 'marqit-2026.png', { type: 'image/png' });
      if(navigator.canShare && navigator.canShare({ files: [file] })){
        navigator.share({ files: [file], text: msg }).catch(function(e){ if(!e || e.name !== 'AbortError') words(); });
        return;
      }
    }catch(e){}
    words();
  }
  function yearCard(){
    if(yearAsked || !box || !window.mqSb || !window.mqSb.auth) return;
    yearAsked = true;
    yearStats(window.mqSb).then(function(d){
      if(!d && pv) d = { right: 41, total: 66, best: 7, days: 22 }; /* sample numbers, preview links only */
      if(!d || !on || !box.parentNode || document.getElementById('mq-ny-year')) return;
      var s = el('section', 'mq-ny-year', '<h3>My 2026 on Marqit</h3><div class="st"><span><b>' + d.right + '/' + d.total + '</b>calls right</span><span><b>' + d.best + '</b>best run</span><span><b>' + d.days + '</b>days played</span></div><button type="button">Share my 2026</button>');
      box.parentNode.insertBefore(s, box);
      var btn = s.querySelector('button'); btn.onclick = function(){ shareYear(d, btn); };
    }, function(){ yearAsked = false; });
  }

  /* ---------- picks and taps ---------- */
  function picked(){ return document.querySelectorAll('#daily-questions-container .predict-card.pick-yes, #daily-questions-container .predict-card.pick-no').length; }
  document.addEventListener('click', function(e){
    if(!on || calm || !e.target.closest) return;
    if(e.target.closest('#daily-questions-container .opt')){
      /* a fresh third pick, not a reload of picks already made */
      if(phase === 'eve' && picked() < 3) setTimeout(function(){
        if(picked() < 3) return;
        [.25, .5, .75].forEach(function(f, i){ setTimeout(function(){ launch(W * f, H * (.22 + i % 2 * .12), 60, 260); }, i * 180); });
      }, 250);
      return;
    }
    if(phase !== 'day' || e.target.closest('a,button,input,select,textarea,label,summary,nav,[role="button"],[onclick],.predict-card,#sched-today,#mq-ny-pop,#mq-ny-year')) return;
    burst(e.clientX, e.clientY, 46, 220);
  }, true);

  /* ---------- on / off ---------- */
  function begin(){
    on = true;
    document.head.appendChild(el('style', 'mq-ny-css', CSS));
    if(!calm){ cv = el('canvas', 'mq-ny-fx'); cv.setAttribute('aria-hidden', 'true'); document.body.appendChild(cv); g = cv.getContext('2d'); size(); }
  }
  function end(){
    on = false; phase = null; parts = []; rockets = []; cv = null;
    ['mq-ny-hat', 'mq-ny-hello', 'mq-ny-css', 'mq-ny-fx', 'mq-ny-bar', 'mq-ny-year', 'mq-ny-pop'].forEach(drop);
  }
  function tick(){
    var p = which();
    if(!p){ if(on) end(); return; }
    if(!on) begin();
    box = document.getElementById('daily-questions-container');
    if(p !== phase){
      var atMidnight = phase === 'eve' && p === 'day';
      phase = p;
      if(p === 'day'){
        greeting();
        if(atMidnight) show(30000); else show(5000);
        confettiEnd = now() + 45000;
        setTimeout(popup, atMidnight ? 9000 : 1500);
      } else nextAuto = now() + 1200;
    }
    if(phase === 'eve') countdown(); else { if(!document.getElementById('mq-ny-bar')) greeting(); yearCard(); }
    if(calm || document.hidden) return;
    var t = now();
    if(t < showEnd){ if(t > nextShow){ nextShow = t + 320; launch(W * (.1 + Math.random() * .8), H * (.1 + Math.random() * .4), 70, 290); } }
    else if(phase === 'eve' && t > nextAuto){
      /* light in the background; busier in the last minute */
      var soon = target - t < 60000;
      nextAuto = t + (soon ? 800 : 1800 + Math.random() * 1600);
      launch(W * (.08 + Math.random() * .84), H * (.1 + Math.random() * .3), soon ? 60 : 46, 230);
    }
    if(t > nextFlake){ nextFlake = t + (phase === 'eve' ? 350 : t < confettiEnd ? 100 : 700); flake(); wake(); }
  }
  addEventListener('resize', size);
  setInterval(tick, 100); tick();
})();
