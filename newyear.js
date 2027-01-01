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
  function canvas(){
    if(cv || calm || !on) return;
    cv = el('canvas', 'mq-ny-fx'); cv.setAttribute('aria-hidden', 'true'); document.body.appendChild(cv); g = cv.getContext('2d'); size();
  }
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
  function launch(x, y, n, power){ canvas(); rockets.push({ x: x, y: innerHeight + 10, ty: y, v: Math.max(380, (innerHeight - y) * 1.3), n: n, power: power, c: pick(COLORS) }); wake(); }
  function flake(){ parts.push({ conf: true, x: Math.random() * innerWidth, y: -10, vx: (Math.random() - .5) * 30, vy: 45 + Math.random() * 55, life: 1, rot: Math.random() * 6, spin: 2 + Math.random() * 4, c: pick(GOLD) }); }
  function wake(){ canvas(); if(!raf && cv){ last = 0; raf = requestAnimationFrame(frame); } }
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
        p.vy += (p.g || 0) * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.spin * dt;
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
    else { cv.remove(); cv = null; }
  }
  function show(ms){ if(!calm){ showEnd = now() + ms; nextShow = 0; } }

  function pop(x, y){
    for(var i = 0; i < 26; i++) parts.push({ conf: true, x: x, y: y, vx: (Math.random() - .5) * 260, vy: -160 - Math.random() * 180, life: 1, rot: Math.random() * 6, spin: 4 + Math.random() * 6, c: pick(GOLD), g: 620 });
    wake();
  }

  /* ---------- page pieces ---------- */
  var CSS = '#mq-ny-bar.eve{display:flex;align-items:center;gap:10px;padding:9px 14px;text-align:left}#mq-ny-bar.eve span{flex:1;font-size:12px;letter-spacing:.12em;text-transform:uppercase;color:#C9C6E8}#mq-ny-bar.eve .clk{display:inline;font-size:24px}#mq-ny-bar .ball{width:18px;height:18px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#FFF6D2,#D9A52B 55%,#8A6D1D)}' +
    '#mq-ny-hello{position:fixed;right:6px;bottom:calc(env(safe-area-inset-bottom,0px) + 170px);z-index:9001;display:flex;align-items:flex-end;gap:4px;pointer-events:none}#mq-ny-hello svg{width:96px;flex:none;overflow:visible}#mq-ny-hello .x{position:absolute;top:-8px;right:0;width:28px;height:28px;border-radius:50%;border:2px solid #FFD45E;background:#1D2026;color:#fff;font:700 18px/1 Barlow,sans-serif;padding:0;cursor:pointer;pointer-events:auto}#mq-ny-hello.quiet .say{display:none}@media(min-width:761px){#mq-ny-hello{right:18px;bottom:18px}}@media(max-width:760px){#mq-ny-hello svg{width:64px}#mq-ny-hello .say{margin-bottom:24px}}' +
    '#mq-ny-hello .say{position:relative;max-width:205px;margin-bottom:44px;padding:10px 14px;border-radius:16px;border:3px solid #FFD45E;background:#fff;color:#1D2026;font:700 13px/1.3 Barlow,sans-serif;box-shadow:0 8px 20px rgba(0,0,0,.45)}#mq-ny-hello .say b{display:block;font:800 23px/1.05 "Big Shoulders Display",sans-serif;text-transform:uppercase;color:#6B2FB3}' +
    '#mq-ny-hello .dots{display:flex;gap:5px;margin-top:6px}#mq-ny-hello .dots i{width:18px;height:6px;border-radius:3px;background:#E3E5EA}#mq-ny-hello .dots i.on{background:#2F9E5B}' +
    /* each move runs a few times and stops, so nothing keeps the phone busy */
    
    '#mq-ny-hello .wave{transform-origin:90px 80px;animation:nywave .5s ease-in-out .4s 6}#mq-ny-hello .wave.l{transform-origin:30px 80px}#mq-ny-hello .blink{transform-origin:60px 75px;animation:nyblink 1.6s 1.2s 2}' +
    '#mq-ny-hello .toot{transform-origin:60px 93px;animation:nytoot .9s ease-out .2s 4}#mq-ny-hello .pow{opacity:1}#mq-ny-hello .p2 .pow,#mq-ny-hello .p3 .pow{filter:drop-shadow(0 0 3px #FFD45E)}' +
    '@keyframes nywave{50%{transform:rotate(-18deg)}}@keyframes nyblink{45%,55%{transform:scaleY(1)}50%{transform:scaleY(.1)}}@keyframes nytoot{0%{transform:scaleX(.2)}45%,70%{transform:scaleX(1)}}' +
    '@media (prefers-reduced-motion:reduce){#mq-ny-hello,#mq-ny-hello *{animation:none !important}}' +
    '#mq-ny-fx{position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:9000}' +
    '#mq-ny-bar{box-sizing:border-box;width:min(560px,calc(100% - 40px));margin:12px auto;padding:12px 16px;border-radius:14px;text-align:center;background:linear-gradient(135deg,#1B1F3A,#2A2140);border:1px solid rgba(255,212,94,.45);color:#fff;font:600 13px/1.3 Barlow,sans-serif}' +
    '#mq-ny-bar.day{padding:6px 12px;margin:8px auto}#mq-ny-bar.day b{font-size:22px}' +
    '#mq-ny-bar b{display:block;font:800 34px/1.05 "Big Shoulders Display",sans-serif;letter-spacing:.04em;color:#FFD45E;font-variant-numeric:tabular-nums;text-transform:uppercase}' +
    '#mq-ny-bar small{display:block;letter-spacing:.14em;text-transform:uppercase;font-size:11px;color:#C9C6E8}' +
    '#mq-ny-year{box-sizing:border-box;width:min(560px,calc(100% - 40px));margin:14px auto;padding:10px 14px;border-radius:14px;background:#1D2026;border:1px solid rgba(255,212,94,.45);color:#fff;text-align:center;font-family:Barlow,sans-serif}' +
    '#mq-ny-year h3{margin:0 0 6px;font:800 18px/1.1 "Big Shoulders Display",sans-serif;text-transform:uppercase;color:#FFD45E}' +
    '#mq-ny-year .st{display:flex;justify-content:space-around;gap:8px;margin-bottom:8px}#mq-ny-year .st span{font-size:12px;color:#aeb4bf}#mq-ny-year .st b{display:block;font:800 22px/1.1 "Big Shoulders Display",sans-serif;color:#fff}' +
    '#mq-ny-year button,#mq-ny-pop button.go{border:0;border-radius:10px;background:#FFD45E;color:#1D2026;font:800 14px Barlow,sans-serif;padding:8px 18px;cursor:pointer}' +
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
  function countdown(){
    var b = bar(); if(!b) return;
    var s = Math.max(0, Math.ceil((target - now()) / 1000));
    var t = [s / 3600, s % 3600 / 60, s % 60].map(function(v){ return ('0' + Math.floor(v)).slice(-2); }).join(':');
    if(!b.querySelector('.clk')){ b.className = 'eve'; b.innerHTML = '<i class="ball"></i><span>New Year\u2019s Eve</span><b class="clk"></b>'; }
    var c = b.querySelector('.clk'); if(c.textContent !== t) c.textContent = t;
    buddy();
  }

  /* ---------- the bottom-right friend: changes with every pick ---------- */
  var LINES = [['Cheers!', 'Make your three before midnight.'], ['1 down', 'Pop! Two more to go.'], ['2 down', 'One more and you are set for 2027.'], ['Locked in!', 'All three are in. Happy New Year!']];
  var lastN = -1, hideAt = 0, shut = false;
  /* A new pose for each pick: wave, party blower, sparklers, jumping in 2027 glasses. Moves a few times, then rests. */
  function face(n){
    var INK = '#1D2026', HAT = ['#C58BFF', '#5BC0FF', '#FF5A52', '#FFD45E'][n];
    function line(d, col, w){ return '<path d="' + d + '" stroke="' + (col || INK) + '" stroke-width="' + (w || 4) + '" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'; }
    function glove(x, y){ return '<circle cx="' + x + '" cy="' + y + '" r="7.5" fill="#fff" stroke="' + INK + '" stroke-width="2.5"/>'; }
    function star(x, y, k, col){ return '<path class="pow" transform="translate(' + x + ' ' + y + ') scale(' + k + ')" d="M0-10 2.5-2.5 10 0 2.5 2.5 0 10-2.5 2.5-10 0-2.5-2.5Z" fill="' + (col || '#FFD45E') + '"/>'; }
    var legs = line('M50 112 46 128M70 112 74 128', '#FFD45E', 6) + '<ellipse cx="43" cy="130" rx="9" ry="5" fill="#FF5A52"/><ellipse cx="77" cy="130" rx="9" ry="5" fill="#FF5A52"/>';
    var arms;
    if(n === 0) arms = line('M30 84Q16 92 18 104', '#FFD45E', 6) + glove(18, 105) + '<g class="wave">' + line('M90 80Q104 70 104 54', '#FFD45E', 6) + glove(104, 51) + '</g>';
    else if(n === 1) arms = line('M30 84Q14 80 14 66', '#FFD45E', 6) + glove(14, 63) + line('M90 86Q100 96 94 104', '#FFD45E', 6) + glove(94, 104);
    else if(n === 2) arms = '<g class="wave l">' + line('M30 80Q14 70 14 54', '#FFD45E', 6) + line('M14 54 8 34', '#B9BDC7', 2.5) + star(8, 30, 1.3) + glove(14, 55) + '</g><g class="wave">' + line('M90 80Q106 70 106 54', '#FFD45E', 6) + line('M106 54 112 34', '#B9BDC7', 2.5) + star(112, 30, 1.3) + glove(106, 55) + '</g>';
    else arms = line('M31 76Q14 64 14 44', '#FFD45E', 6) + glove(14, 41) + line('M89 76Q106 64 106 44', '#FFD45E', 6) + glove(106, 41) + star(10, 14, 1, '#FF5A52') + star(112, 18, 1.2) + star(100, 2, .7, '#5BC0FF') + star(24, 36, .6, '#58C494');
    var body = '<circle cx="60" cy="80" r="35" fill="#FFD45E" stroke="' + INK + '" stroke-width="3"/><circle cx="60" cy="80" r="28" fill="#FFF6D2"/>' +
      line('M60 56v4M84 80h-4M60 104v-4M36 80h4', '#D9A52B', 2.5) + '<ellipse cx="41" cy="88" rx="6" ry="4" fill="#FF9C8F" opacity=".75"/><ellipse cx="79" cy="88" rx="6" ry="4" fill="#FF9C8F" opacity=".75"/>';
    var hat = '<path d="M60 8 80 49Q60 56 40 49Z" fill="' + HAT + '" stroke="' + INK + '" stroke-width="3" stroke-linejoin="round"/>' + line('M52 26 70 33M46 38 76 48', '#fff', 3.5) + '<circle cx="60" cy="8" r="6" fill="#fff" stroke="' + INK + '" stroke-width="2.5"/>';
    var eyes = '<g class="blink"><ellipse cx="49" cy="75" rx="5.5" ry="7" fill="' + INK + '"/><ellipse cx="71" cy="75" rx="5.5" ry="7" fill="' + INK + '"/><circle cx="51" cy="72" r="2" fill="#fff"/><circle cx="73" cy="72" r="2" fill="#fff"/></g>';
    var mouth;
    if(n === 0) mouth = '<path d="M48 90q12 15 24 0z" fill="' + INK + '"/>';
    else if(n === 1){ eyes = line('M43 76q6-8 12 0') + eyes.replace(/<ellipse cx="49"[^>]*>/, '').replace(/<circle cx="51"[^>]*>/, ''); mouth = '<g class="toot"><path d="M60 93H100q14 0 12 9t-10 4" stroke="#58C494" stroke-width="7" fill="none" stroke-linecap="round"/></g><circle cx="60" cy="93" r="4.5" fill="' + INK + '"/>'; }
    else if(n === 2) mouth = '<path d="M45 89q15 20 30 0z" fill="' + INK + '"/><path d="M52 97q8-6 16 0-8 7-16 0z" fill="#FF7A70"/>';
    else {
      eyes = '<g stroke="' + INK + '" stroke-width="3" fill="#5BC0FF"><rect x="34" y="66" width="23" height="17" rx="6"/><rect x="63" y="66" width="23" height="17" rx="6"/></g>' + line('M57 73h6', INK, 3) + '<text x="45.5" y="79" text-anchor="middle" font-family="Barlow,sans-serif" font-weight="800" font-size="12" fill="#fff">20</text><text x="74.5" y="79" text-anchor="middle" font-family="Barlow,sans-serif" font-weight="800" font-size="12" fill="#fff">27</text>';
      mouth = '<path d="M44 89q16 23 32 0z" fill="' + INK + '"/><path d="M52 98q8-6 16 0-8 8-16 0z" fill="#FF7A70"/>';
    }
    return '<svg class="p' + n + '" viewBox="0 0 120 138" aria-hidden="true"><g class="hop">' + legs + arms + body + hat + eyes + mouth + '</g></svg>';
  }
  /* Stays bottom right until the player taps X (then gone for the day). On phones the bubble tucks away so it never covers the buttons. */
  function closed(){ try{ return localStorage.getItem('mq_ny_x') === new Date().toDateString(); }catch(e){ return shut; } }
  function buddy(){
    if(!box || !box.querySelector('.predict-card') || shut || closed()) return;
    var n = Math.min(3, picked()), p = document.getElementById('mq-ny-hello');
    if(n === lastN && p){ if(now() > hideAt && window.innerWidth <= 760) p.classList.add('quiet'); return; }
    lastN = n;
    if(!p){ p = el('div', 'mq-ny-hello'); document.body.appendChild(p); }
    p.classList.remove('quiet');
    p.innerHTML = '<div class="say"><b>' + LINES[n][0] + '</b>' + LINES[n][1] + '<div class="dots">' + [0, 1, 2].map(function(k){ return '<i' + (k < n ? ' class="on"' : '') + '></i>'; }).join('') + '</div></div>' + face(n) + '<button type="button" class="x" aria-label="Close">\u00d7</button>';
    p.querySelector('.x').onclick = function(){ shut = true; try{ localStorage.setItem('mq_ny_x', new Date().toDateString()); }catch(e){} p.remove(); };
    hideAt = now() + 5000;
  }
  function greeting(){ drop('mq-ny-hello'); var b = bar(); if(b) b.className = 'day'; if(b) b.innerHTML = '<b>Happy New Year!</b>'; }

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
      box.parentNode.insertBefore(s, box.nextSibling); /* below the questions: they must stay in view */
      var btn = s.querySelector('button'); btn.onclick = function(){ shareYear(d, btn); };
    }, function(){ yearAsked = false; });
  }

  /* ---------- picks and taps ---------- */
  function picked(){ return document.querySelectorAll('#daily-questions-container .predict-card.pick-yes, #daily-questions-container .predict-card.pick-no').length; }
  document.addEventListener('click', function(e){
    if(!on || calm || !e.target.closest) return;
    var opt = e.target.closest('#daily-questions-container .opt');
    if(opt){
      if(phase === 'eve'){
        var r = opt.getBoundingClientRect(), before = picked();
        pop(r.left + r.width / 2, r.top + r.height / 2);
        setTimeout(function(){
          buddy();
          if(before < 3 && picked() >= 3) [.25, .5, .75].forEach(function(f, i){ setTimeout(function(){ launch(innerWidth * f, innerHeight * (.22 + i % 2 * .12), 44, 240); }, i * 180); });
        }, 250);
      }
      return;
    }
    if(phase !== 'day' || e.target.closest('a,button,input,select,textarea,label,summary,nav,[role="button"],[onclick],.predict-card,#sched-today,#mq-ny-pop,#mq-ny-year')) return;
    burst(e.clientX, e.clientY, 46, 220);
  }, true);

  /* ---------- on / off ---------- */
  function begin(){
    on = true;
    document.head.appendChild(el('style', 'mq-ny-css', CSS));
    
  }
  function end(){
    on = false; phase = null; parts = []; rockets = []; cv = null;
    ['mq-ny-hello', 'mq-ny-css', 'mq-ny-fx', 'mq-ny-bar', 'mq-ny-year', 'mq-ny-pop'].forEach(drop);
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
    if(t < showEnd){ if(t > nextShow){ nextShow = t + 450; launch(innerWidth * (.1 + Math.random() * .8), innerHeight * (.1 + Math.random() * .4), 50, 260); } }
    else if(phase === 'eve' && target - t < 60000 && t > nextAuto){
      /* only the last minute before midnight */
      nextAuto = t + 1400;
      launch(innerWidth * (.08 + Math.random() * .84), innerHeight * (.1 + Math.random() * .3), 36, 160);
    }
    if(phase === 'day' && t < confettiEnd && t > nextFlake){ nextFlake = t + 160; canvas(); flake(); wake(); }
  }
  addEventListener('resize', size);
  setInterval(tick, 250); tick();
})();
