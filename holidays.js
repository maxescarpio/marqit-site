/* Holiday looks, 2027. Each one switches itself on for its own day (player's own clock) and off again.
 * Preview any of them: ?hd=valentine | stpatrick | madness | easter | aprilfools | mothers | memorial | fathers
 * Feb 14 is Valentine's Day only, drawn in the style of the Christmas theme at the end of v3.js. No league logos or trademarked event names.
 * Effects float above the page and ignore taps; the scores strip is never touched. New Year lives in newyear.js. */
(function(){
  if(window.__mqHolidays) return; window.__mqHolidays = true;
  var H = {
    stpatrick: { on:[3,17], a:'#3DDC84', b:'#FFD45E', bg:'linear-gradient(135deg,#06351F,#0B5A33)', kicker:'St. Patrick\u2019s Day', title:'Feeling Lucky?', sub:'Make all three and find the pot of gold.', fall:['\u2618\uFE0F','\uD83C\uDF40'], every:600,
                 third:['\uD83E\uDE99','\uD83C\uDF40','\uD83E\uDE99'], prize:'\uD83C\uDF08\uD83E\uDE99' },
    madness:   { on:[3,18], a:'#FF8A2A', b:'#FFFFFF', bg:'linear-gradient(135deg,#8A4B16,#B56A25)', court:1, kicker:'Tournament tip-off', title:'Bracket Day', sub:'Three calls. No busted brackets yet.', fall:['\uD83C\uDFC0'], every:1100, third:['\uD83C\uDFC0','\uD83D\uDD25'] },
    easter:    { on:[3,28], a:'#F7A8C9', b:'#9ED9F5', bg:'linear-gradient(135deg,#6C5B9E,#C76E98)', kicker:'Happy Easter', title:'Egg Hunt', sub:'', fall:['\uD83C\uDF38'], every:1200, third:['\uD83D\uDC23','\uD83C\uDF38'], eggs:5 },
    aprilfools:{ on:[4,1],  a:'#C58BFF', b:'#FFD45E', bg:'linear-gradient(135deg,#3B1D6E,#5B2A86)', kicker:'April 1', title:'Nothing Weird Here', sub:'Totally normal day. Make your three.', fall:[], third:['\uD83E\uDD21','\uD83C\uDF89'], prank:1 },
    mothers:   { on:[5,9],  a:'#FF9EBB', b:'#FFE3EC', bg:'linear-gradient(135deg,#7A2E52,#B4527A)', kicker:'Happy Mother\u2019s Day', title:'For Mom', sub:'Make your three, then send her a card.', fall:['\uD83C\uDF38','\uD83C\uDF37','\uD83C\uDF3C'], every:700, third:['\uD83D\uDC90','\u2665'],
                 share:{ label:'Send Mom a card', head:'HAPPY', big:'MOTHER\u2019S DAY', line:'Thanks for always picking me.', msg:'Happy Mother\u2019s Day, Mom. Make your three picks with me:' } },
    memorial:  { on:[5,31], a:'#FFFFFF', b:'#B22234', bg:'linear-gradient(180deg,#14213D,#1D2D50)', kicker:'Memorial Day', title:'We Remember', sub:'Honoring those who gave their lives in service.', fall:[] },
    fathers:   { on:[6,20], a:'#FFB347', b:'#FF5A36', bg:'linear-gradient(135deg,#2B2B2F,#5A2A14)', kicker:'Happy Father\u2019s Day', title:'Dad\u2019s Day Cookout', sub:'Picks are on the grill. Send Dad a card.', fall:['\uD83C\uDF2D','\uD83C\uDF54','\uD83D\uDD25'], every:900, third:['\uD83D\uDD25','\uD83C\uDF54'],
                 share:{ label:'Send Dad a card', head:'HAPPY', big:'FATHER\u2019S DAY', line:'Bet you can\u2019t out-pick me.', msg:'Happy Father\u2019s Day, Dad. Bet you can\u2019t out-pick me:' } }
  };
  /* ---------- Feb 14: Valentine's Day, same pieces as the Christmas theme ---------- */
  function valentine(preview){
    var root = document.createElement('div'); root.id = 'mq-val';
    var css = document.createElement('style'); css.id = 'mq-val-css';
    css.textContent =
      '#mq-val canvas{position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:9000}' +
      '#mq-vfly{position:fixed;left:0;top:17vh;width:400px;overflow:visible;pointer-events:none;z-index:9001;transform:translateX(-440px);animation:mqvfly 22s linear 1.5s infinite;filter:drop-shadow(0 6px 10px rgba(0,0,0,.45))}' +
      '#mq-vfly .g1{animation:mqvg .5s steps(1) infinite}#mq-vfly .g2{animation:mqvg2 .5s steps(1) infinite}@keyframes mqvg{0%{opacity:1}50%{opacity:0}}@keyframes mqvg2{0%{opacity:0}50%{opacity:1}}' +
      '#mq-vfly .bob{animation:mqvbob 1s ease-in-out infinite}@keyframes mqvbob{50%{transform:translateY(-4px)}}#mq-vfly .sp{animation:mqvsp 1.2s ease-in-out infinite}@keyframes mqvsp{50%{opacity:.15}}' +
      '#mq-vlights{position:fixed;left:0;right:0;top:0;pointer-events:none;z-index:8999}#mq-vlights .lb{animation:mqvsp 1.8s ease-in-out infinite}#mq-vlights .l1,#mq-vlights .l3{animation-delay:-.9s}' +
      '#daily-questions-container .predict-card{position:relative}#daily-questions-container .predict-card::after{content:"";position:absolute;left:10px;right:10px;top:-3px;height:15px;pointer-events:none;background:url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 width=%2780%27 height=%2715%27%3E%3Cpath fill=%27%23FF8FB1%27 d=%27M0 0h80v4c-6 0-5 8-10 8s-4-7-10-7-5 5-11 5-4-4-9-4-4 9-10 9-4-9-10-9-5 6-11 6-3-5-8-5S6 9 3 8 1 4 0 4z%27/%3E%3Cpath fill=%27%23fff%27 opacity=%27.75%27 d=%27M8 2h9v2H8zM42 2h7v2h-7z%27/%3E%3C/svg%3E") repeat-x}' +
      '.mq-vpop{position:fixed;pointer-events:none;z-index:9003;font-size:17px;color:#FF4D6D;animation:mqvpop .75s ease-out forwards}@keyframes mqvpop{to{transform:translate(var(--dx),var(--dy)) scale(1.3);opacity:0}}' +
      '@keyframes mqvfly{0%{transform:translate(-440px,36px) rotate(-3deg)}22%{transform:translate(35vw,-18px) rotate(-1deg)}45%{transform:translate(108vw,4px) rotate(2deg)}100%{transform:translate(108vw,4px)}}' +
      '#mq-vhi{position:fixed;right:12px;bottom:calc(env(safe-area-inset-bottom,0px) + 96px);z-index:9002;display:flex;align-items:flex-end;gap:8px;animation:mqvup .6s ease-out both}' +
      '@keyframes mqvup{from{transform:translateY(160%);opacity:0}to{transform:none;opacity:1}}' +
      '#mq-vhi .say{background:#fff;color:#1D2026;border-radius:14px;padding:10px 34px 10px 14px;font:700 15px/1.3 Barlow,sans-serif;position:relative;margin-bottom:30px;box-shadow:0 8px 24px rgba(0,0,0,.45)}' +
      '#mq-vhi .say b{display:block;font:800 22px/1.1 "Big Shoulders Display",sans-serif;text-transform:uppercase;color:#D62F55}' +
      '#mq-vhi button{position:absolute;top:2px;right:4px;border:0;background:none;color:#6b7280;font-size:20px;line-height:1;padding:6px;cursor:pointer}' +
      '#mq-vhi svg{width:96px;flex:none}' +
      'nav #nav-home-link{overflow:visible}#mq-vpin{position:absolute;width:34px;pointer-events:none;transform:rotate(-14deg)}' +
      '@media (max-width:899px){#mq-vfly{width:270px}#mq-vpin{width:29px}#mq-vlights{width:154vw;max-width:none !important;transform:scale(.65);transform-origin:0 0}}' +
      '@media (prefers-reduced-motion:reduce){#mq-val canvas,#mq-vfly,.mq-vpop{display:none}#mq-vlights .lb{animation:none}#mq-vhi{animation:none}}';
    var HEART = 'M0 4C-2-1-9-1-9 4c0 4 5 7 9 11 4-4 9-7 9-11 0-5-7-5-9 0z';
    function heart(x, y, k, fill, cls, d){ return '<g transform="translate(' + x + ' ' + y + ') scale(' + k + ')"><path' + (cls ? ' class="' + cls + '" style="animation-delay:' + d + 's"' : '') + ' fill="' + fill + '" d="' + HEART + '"/></g>'; }
    function dove(x, d){
      return '<g transform="translate(' + x + ' 8)"><g class="bob" style="animation-delay:' + d + 's">' +
        '<path d="M6 46L-10 38l5 10-9 4 18 2z" fill="#E4EAF4"/>' +
        '<path class="g1" style="animation-delay:' + d + 's" d="M20 45C12 30 8 18 10 6c10 6 14 12 16 18 2-6 7-11 14-13-1 14-7 26-16 36z" fill="#E4EAF4"/>' +
        '<ellipse cx="22" cy="49" rx="20" ry="10.500" fill="#fff"/><circle cx="43" cy="39" r="9" fill="#fff"/>' +
        '<path class="g2" style="animation-delay:' + d + 's" d="M18 46C8 52 2 62 2 74c11-3 17-9 20-15 2 5 7 9 13 10 1-10-4-18-12-25z" fill="#E4EAF4"/>' +
        '<circle cx="46" cy="37" r="1.700" fill="#1D2026"/><path d="M51 39l9 2-9 4z" fill="#F6A445"/>' +
        '<path d="M36 46q7 5 14-1" stroke="#D62F55" stroke-width="3" fill="none"/>' + heart(43, 47, .55, '#FF4D6D') + '</g></g>';
    }
    var FLY = '<svg id="mq-vfly" viewBox="-34 0 374 90" aria-hidden="true">' +
      heart(-24, 56, .8, '#FF8FB1', 'sp', 0) + heart(-9, 42, .5, '#FFC2D4', 'sp', .3) + heart(-2, 66, .65, '#FF4D6D', 'sp', .6) + heart(10, 52, .4, '#fff', 'sp', .9) +
      '<g class="bob">' +
      /* cupid riding in a heart carriage */
      '<path d="M44 40c-13-3-24-13-22-24 7 1 11 4 13 8 0-7 4-12 10-13 4 8 5 18-1 29z" fill="#fff"/>' +
      '<path d="M50 57c0-15 6-22 15-22s15 8 15 22z" fill="#F2C6A5"/><circle cx="66" cy="27" r="10" fill="#F2C6A5"/>' +
      '<path d="M56 26c-3-11 8-17 16-12 6 1 7 7 4 10-1-4-4-5-7-4-4 3-8 1-9 1-2 1-3 3-4 5z" fill="#E0A23A"/>' +
      '<ellipse cx="66" cy="10" rx="9" ry="2.600" fill="none" stroke="#F6C445" stroke-width="2"/>' +
      '<circle cx="70" cy="26" r="1.400" fill="#1D2026"/><circle cx="72" cy="31" r="2.200" fill="#FF9DA8"/><path d="M67 32q3 2 5 0" stroke="#7A3A2A" stroke-width="1" fill="none"/>' +
      '<path d="M82 14q17 20 0 40" stroke="#C98A3A" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M82 14L74 36l8 18" stroke="#F3E6D3" stroke-width=".900" fill="none"/>' +
      '<path d="M62 36l26-1" stroke="#E6C79C" stroke-width="2"/>' + heart(92, 29, .55, '#FF4D6D') + '<path d="M62 36l-6-4M62 36l-6 4" stroke="#fff" stroke-width="2"/>' +
      '<path d="M64 44q10 0 18-9" stroke="#F2C6A5" stroke-width="5" fill="none" stroke-linecap="round"/>' +
      '<path d="M14 40c8-9 22-6 27 5 3 7 9 10 17 10h16c9 0 12-7 17-14 8-5 16 2 12 9-2 3-6 2-5-1 0 18-17 29-36 29H42c-20 0-33-17-28-38z" fill="#D62F55"/>' +
      '<path d="M14 40c8-9 22-6 27 5 3 7 9 10 17 10h16c9 0 12-7 17-14" stroke="#F6C445" stroke-width="3" fill="none" stroke-linecap="round"/>' +
      '<path d="M24 63q11 8 23 0t24-1" stroke="#F6C445" stroke-width="1.800" fill="none"/>' + heart(56, 60, .9, '#FF8FB1') +
      '<path d="M36 74v7M74 74v7M20 81h70c17 0 20-17 7-17-8 0-8 10-1 9" stroke="#F6C445" stroke-width="3.600" fill="none" stroke-linecap="round"/></g>' +
      '<path d="M94 42Q125 66 165 54T228 55T290 55" stroke="#FF8FB1" stroke-width="1.800" fill="none"/>' +
      dove(132, 0) + dove(202, -.17) + dove(272, -.34) + '</svg>';
    var LIGHTS = '<svg id="mq-vlights" aria-hidden="true" width="100%" height="26"><defs><pattern id="mqvstr" width="120" height="26" patternUnits="userSpaceOnUse">' +
      '<path d="M0 2q15 9 30 0t30 0t30 0t30 0" stroke="#7A3B52" stroke-width="1.600" fill="none"/>' +
      [['#FF4D6D', 15], ['#FF8FB1', 45], ['#FFFFFF', 75], ['#E0335E', 105]].map(function(c, i){ return '<g class="lb l' + i + '"><circle cx="' + c[1] + '" cy="13" r="10" fill="' + c[0] + '" opacity=".2"/><path d="M' + c[1] + ' 5v4" stroke="#7A3B52" stroke-width="1.600"/>' + heart(c[1], 10, .72, c[0]) + '</g>'; }).join('') +
      '</pattern></defs><rect width="100%" height="26" fill="url(#mqvstr)"/></svg>';
    var PIN = '<svg id="mq-vpin" viewBox="0 0 50 38" aria-hidden="true"><path d="M2 31L14 24M36 13L48 6" stroke="#E6C79C" stroke-width="2.600" stroke-linecap="round"/>' +
      '<path d="M2 31l1-8M2 31l8 1M6 28.500l1-7M6 28.500l7 1" stroke="#fff" stroke-width="2" stroke-linecap="round"/><path d="M50 5L40 6l6 8z" fill="#F6C445"/>' +
      heart(25, 8, 1.55, '#FF4D6D') + '<path d="M16 13q1-5 6-4" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round" opacity=".8"/></svg>';
    var BEAR = '<svg viewBox="0 0 100 110" aria-hidden="true"><g fill="#B0744A"><circle cx="27" cy="22" r="13"/><circle cx="73" cy="22" r="13"/><path d="M16 110c0-30 14-44 34-44s34 14 34 44z"/><circle cx="50" cy="44" r="30"/></g>' +
      '<g fill="#E2B98F"><circle cx="27" cy="22" r="6.500"/><circle cx="73" cy="22" r="6.500"/><ellipse cx="50" cy="55" rx="15" ry="11"/></g>' +
      '<circle cx="39" cy="40" r="3.400" fill="#1D2026"/><circle cx="61" cy="40" r="3.400" fill="#1D2026"/><ellipse cx="50" cy="50" rx="5" ry="3.600" fill="#3B2418"/><path d="M43 58q7 6 14 0" stroke="#3B2418" stroke-width="1.800" fill="none" stroke-linecap="round"/>' +
      heart(50, 76, 2.5, '#E0335E') + '<g fill="#8A5434"><circle cx="27" cy="92" r="9"/><circle cx="73" cy="92" r="9"/></g></svg>';
    document.head.appendChild(css); document.body.appendChild(root);
    var cv = document.createElement('canvas'); root.appendChild(cv);
    var g = cv.getContext('2d'), bits = [], W = 0, Ht = 0, last = 0, shape = new Path2D(HEART);
    var tones = ['rgba(255,143,177,.75)', 'rgba(255,77,109,.7)', 'rgba(255,255,255,.6)'];
    function size(){ W = cv.width = innerWidth; Ht = cv.height = innerHeight; var n = W < 700 ? 24 : 48; bits = [];
      for(var i = 0; i < n; i++) bits.push({ x: Math.random() * W, y: Math.random() * Ht, k: .25 + Math.random() * .3, v: 18 + Math.random() * 30, p: Math.random() * 6, c: tones[i % 3] }); }
    function draw(t){
      var dt = Math.min((t - last) / 1000 || 0, .05); last = t;
      g.clearRect(0, 0, W, Ht);
      bits.forEach(function(f){ f.y += f.v * dt; f.p += dt; f.x += Math.sin(f.p) * 12 * dt; if(f.y > Ht + 8){ f.y = -10; f.x = Math.random() * W; } g.save(); g.translate(f.x, f.y); g.scale(f.k, f.k); g.fillStyle = f.c; g.fill(shape); g.restore(); });
      requestAnimationFrame(draw);
    }
    size(); addEventListener('resize', size); requestAnimationFrame(draw);
    root.insertAdjacentHTML('beforeend', FLY + LIGHTS);
    /* the heart string hangs just under the scores strip, never over it */
    var hang = function(){ var l = document.getElementById('mq-vlights'), st = document.getElementById('sched-today'); if(!l) return; l.style.visibility = st && st.offsetHeight ? '' : 'hidden'; if(st) l.style.top = Math.max(0, Math.round(st.getBoundingClientRect().bottom)) + 'px'; };
    hang(); addEventListener('scroll', hang, { passive: true }); addEventListener('resize', hang); setInterval(hang, 250);
    document.addEventListener('click', function(e){
      if(!e.target.closest || !e.target.closest('#daily-questions-container .opt')) return;
      for(var i = 0; i < 12; i++){
        var p = document.createElement('span'), a = i / 12 * 6.283, r = 36 + Math.random() * 34;
        p.className = 'mq-vpop'; p.textContent = '\u2665'; p.style.left = e.clientX + 'px'; p.style.top = e.clientY + 'px';
        p.style.setProperty('--dx', Math.cos(a) * r + 'px'); p.style.setProperty('--dy', Math.sin(a) * r + 'px');
        root.appendChild(p); setTimeout(p.remove.bind(p), 800);
      }
    }, true);
    var send = window.mqShare;
    if(send) window.mqShare = function(m, btn){ if(/^Marqit \u00b7 /.test(m)) m = '\uD83D\uDC98 My Valentine calls\n' + m; return send(m, btn); };
    var home = document.getElementById('nav-home-link'), logo = home && home.querySelector('img');
    if(logo){
      logo.insertAdjacentHTML('afterend', PIN);
      var sit = function(){ var h = document.getElementById('mq-vpin'); if(h){ h.style.left = (logo.offsetLeft - 16) + 'px'; h.style.top = (logo.offsetTop - 14) + 'px'; } };
      sit(); addEventListener('resize', sit); addEventListener('load', sit); setTimeout(sit, 1500); setTimeout(sit, 4000);
    }
    var seen = false; try{ seen = localStorage.getItem('mq_val_2027') === '1'; }catch(e){}
    if(!seen || preview) setTimeout(function(){
      var s = document.createElement('div'); s.id = 'mq-vhi';
      s.innerHTML = '<div class="say"><button type="button" aria-label="Close">\u00d7</button><b>Happy Valentine\u2019s Day!</b>Make your three calls today.</div>' + BEAR;
      root.appendChild(s);
      try{ localStorage.setItem('mq_val_2027', '1'); }catch(e){}
      var bye = function(){ s.remove(); };
      s.querySelector('button').onclick = bye; setTimeout(bye, 9000);
    }, 2500);
  }

  var pv = (location.search.match(/[?&]hd=([a-z]+)(&|$)/) || [])[1];
  var today = new Date();
  if(pv === 'valentine' || pv === 'biggame' || (!pv && today.getFullYear() === 2027 && today.getMonth() === 1 && today.getDate() === 14)){ valentine(!!pv); return; }
  var key = pv && H[pv] ? pv : null;
  if(!key){
    var d = new Date();
    if(d.getFullYear() === 2027) Object.keys(H).forEach(function(k){ if(H[k].on[0] === d.getMonth() + 1 && H[k].on[1] === d.getDate()) key = k; });
  }
  if(!key) return;
  var T = H[key], calm = false, found = 0;
  try{ calm = matchMedia('(prefers-reduced-motion: reduce)').matches; }catch(e){}
  var F = '"Big Shoulders Display",Barlow,sans-serif';

  var css = '#mq-hd-top{position:fixed;left:0;right:0;top:0;height:4px;z-index:9001;pointer-events:none;background:repeating-linear-gradient(90deg,' + T.a + ' 0 28px,' + T.b + ' 28px 56px)}' +
    '#mq-hd-bar{box-sizing:border-box;position:relative;overflow:hidden;width:min(560px,calc(100% - 40px));margin:12px auto;padding:16px;border-radius:16px;text-align:center;color:#fff;border:2px solid ' + T.a + ';background:' + T.bg + ';font:600 13px/1.35 Barlow,sans-serif}' +
    (T.lines ? '#mq-hd-bar:before{content:"";position:absolute;inset:0;background:repeating-linear-gradient(90deg,transparent 0 46px,rgba(255,255,255,.14) 46px 48px)}' : '') +
    (T.court ? '#mq-hd-bar:before{content:"";position:absolute;left:50%;top:50%;width:130px;height:130px;margin:-67px 0 0 -67px;border:2px solid rgba(255,255,255,.3);border-radius:50%}#mq-hd-bar:after{content:"";position:absolute;left:50%;top:0;bottom:0;border-left:2px solid rgba(255,255,255,.3)}' : '') +
    '#mq-hd-bar>*{position:relative;z-index:1}#mq-hd-bar small{display:block;letter-spacing:.14em;text-transform:uppercase;font-size:11px;opacity:.85}' +
    '#mq-hd-bar b{display:block;font:800 34px/1.05 ' + F + ';text-transform:uppercase;color:' + T.a + ';text-shadow:0 2px 0 rgba(0,0,0,.35)}' +
    '#mq-hd-bar button{margin-top:10px;border:0;border-radius:10px;background:' + T.a + ';color:#1D2026;font:800 14px Barlow,sans-serif;padding:11px 18px;cursor:pointer}' +
    '#daily-questions-container .predict-card{box-shadow:0 0 0 2px ' + T.a + ',0 8px 22px rgba(0,0,0,.25)}' +
    '#mq-hd-fx{position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:9000}' +
    '.mq-hd-egg{position:fixed;z-index:8999;width:30px;height:38px;border:0;padding:0;cursor:pointer;border-radius:50% 50% 50% 50%/60% 60% 40% 40%;box-shadow:0 2px 6px rgba(0,0,0,.35)}' +
    '#mq-hd-prize{position:fixed;left:50%;top:42%;z-index:9002;font-size:84px;pointer-events:none;animation:mqhdpop 2.2s ease forwards}@keyframes mqhdpop{0%{transform:translate(-50%,-50%) scale(.2);opacity:0}25%{transform:translate(-50%,-50%) scale(1.15);opacity:1}80%{transform:translate(-50%,-50%) scale(1);opacity:1}100%{transform:translate(-50%,-90%);opacity:0}}' +
    (T.prank ? 'img.logo{transform:rotate(180deg)}.mq-hd-dodge{animation:mqhddodge .5s ease}@keyframes mqhddodge{30%{transform:translateX(14px) rotate(5deg)}65%{transform:translateX(-12px) rotate(-4deg)}}' : '');

  function el(tag, id, html){ var e = document.createElement(tag); if(id) e.id = id; if(html) e.innerHTML = html; return e; }

  /* ---------- falling and bursting pieces ---------- */
  var cv, g, parts = [], raf = 0, last = 0, W = 0, Ht = 0;
  function size(){ if(!cv) return; W = cv.width = innerWidth; Ht = cv.height = innerHeight; }
  function wake(){ if(!raf && cv){ last = 0; raf = requestAnimationFrame(frame); } }
  function frame(t){
    raf = 0; var dt = last ? Math.min((t - last) / 1000, .05) : .016; last = t;
    g.clearRect(0, 0, W, Ht);
    for(var i = parts.length - 1; i >= 0; i--){
      var p = parts[i];
      p.x += p.vx * dt; p.y += p.vy * dt; p.vy += p.g * dt; p.r += p.s * dt;
      if(p.y > Ht + 40){ parts.splice(i, 1); continue; }
      g.save(); g.translate(p.x, p.y); g.rotate(Math.sin(p.r) * .5); g.globalAlpha = p.al; g.fillStyle = T.b;
      g.font = p.px + 'px sans-serif'; g.textAlign = 'center'; g.fillText(p.c, 0, 0); g.restore();
    }
    if(parts.length) raf = requestAnimationFrame(frame);
  }
  function any(a){ return a[Math.floor(Math.random() * a.length)]; }
  function drip(){
    if(document.hidden || !T.fall.length) return;
    parts.push({ c: any(T.fall), x: Math.random() * W, y: -30, vx: (Math.random() - .5) * 24, vy: 45 + Math.random() * 40, g: 0, r: Math.random() * 6, s: 1.5, px: 16 + Math.random() * 12, al: .8 });
    wake();
  }
  function celebrate(){
    if(T.prize){ var z = el('div', 'mq-hd-prize', T.prize); document.body.appendChild(z); setTimeout(function(){ z.remove(); }, 2300); }
    if(!cv || !T.third) return;
    for(var i = 0; i < 70; i++) parts.push({ c: any(T.third), x: W / 2, y: Ht * .55, vx: (Math.random() - .5) * 520, vy: -180 - Math.random() * 480, g: 620, r: Math.random() * 6, s: 6, px: 18 + Math.random() * 16, al: 1 });
    wake();
  }

  /* ---------- share card ---------- */
  function card(){
    var S = T.share, c = document.createElement('canvas'); c.width = 1080; c.height = 1350;
    var x = c.getContext('2d'), m = T.bg.match(/#[0-9A-Fa-f]{6}/g), gr = x.createLinearGradient(0, 0, 1080, 1350);
    gr.addColorStop(0, m[0]); gr.addColorStop(1, m[1]); x.fillStyle = gr; x.fillRect(0, 0, 1080, 1350);
    x.strokeStyle = T.a; x.lineWidth = 14; x.strokeRect(46, 46, 988, 1258); x.textAlign = 'center';
    function text(t, y, px, col){ x.fillStyle = col; x.font = '800 ' + px + 'px ' + F; x.fillText(t, 540, y, 920); }
    text('MARQIT', 180, 90, '#FFFFFF'); text(T.fall.join('  '), 420, 130, '#FFFFFF');
    text(S.head, 630, 120, '#FFFFFF'); text(S.big, 790, 150, T.a); text(S.line, 940, 62, '#FFFFFF'); text('playmarqit.com', 1220, 56, T.a);
    return c;
  }
  function share(btn){
    var msg = T.share.msg + '\nplaymarqit.com';
    var words = function(){ if(window.mqShare) window.mqShare(msg, btn); };
    try{ if(window.mqTrack) window.mqTrack('share_holiday'); }catch(e){}
    try{
      var url = card().toDataURL('image/png'), bin = atob(url.split(',')[1]), a = new Uint8Array(bin.length);
      for(var i = 0; i < bin.length; i++) a[i] = bin.charCodeAt(i);
      var file = new File([a], 'marqit-card.png', { type: 'image/png' });
      if(navigator.canShare && navigator.canShare({ files: [file] })){
        navigator.share({ files: [file], text: msg }).catch(function(e){ if(!e || e.name !== 'AbortError') words(); });
        return;
      }
    }catch(e){}
    words();
  }

  /* ---------- page pieces ---------- */
  function eggText(){ return found >= T.eggs ? 'You found all ' + T.eggs + ' eggs!' : found + ' of ' + T.eggs + ' eggs found. Look along the edges.'; }
  function bar(){
    var box = document.getElementById('daily-questions-container');
    if(!box || !box.parentNode || document.getElementById('mq-hd-bar')) return;
    var b = el('div', 'mq-hd-bar', '<small></small><b></b><span></span>');
    b.children[0].textContent = T.kicker; b.children[1].textContent = T.title; b.children[2].textContent = T.eggs ? eggText() : T.sub;
    if(T.share){ var br = el('br'), btn = el('button'); btn.type = 'button'; btn.textContent = T.share.label; btn.onclick = function(){ share(btn); }; b.appendChild(br); b.appendChild(btn); }
    box.parentNode.insertBefore(b, box);
  }
  function eggs(){
    var colors = ['#F7A8C9', '#9ED9F5', '#FFE08A', '#B8E6A8', '#C9B1FF'], spots = [['left', 36], ['right', 48], ['left', 61], ['right', 70], ['left', 82]];
    spots.slice(0, T.eggs).forEach(function(s, i){
      var e = el('button'); e.className = 'mq-hd-egg'; e.type = 'button'; e.setAttribute('aria-label', 'Hidden egg');
      e.style[s[0]] = '2px'; e.style.top = s[1] + '%'; e.style.background = 'repeating-linear-gradient(0deg,' + colors[i] + ' 0 9px,#fff 9px 13px)';
      e.onclick = function(){ e.remove(); found++; var t = document.querySelector('#mq-hd-bar span'); if(t) t.textContent = eggText(); if(found >= T.eggs) celebrate(); };
      document.body.appendChild(e);
    });
  }
  function picked(){ return document.querySelectorAll('#daily-questions-container .predict-card.pick-yes, #daily-questions-container .predict-card.pick-no').length; }
  document.addEventListener('click', function(e){
    var opt = e.target.closest && e.target.closest('#daily-questions-container .opt');
    if(!opt || calm) return;
    /* April 1: the button wiggles after the tap, so the pick itself is never affected */
    if(T.prank){ opt.classList.remove('mq-hd-dodge'); void opt.offsetWidth; opt.classList.add('mq-hd-dodge'); }
    if(picked() < 3) setTimeout(function(){ if(picked() >= 3) celebrate(); }, 250);
  }, true);

  function start(){
    var st = el('style', 'mq-hd-css'); st.textContent = css; document.head.appendChild(st);
    document.body.appendChild(el('div', 'mq-hd-top'));
    if(!calm){
      cv = el('canvas', 'mq-hd-fx'); cv.setAttribute('aria-hidden', 'true'); document.body.appendChild(cv); g = cv.getContext('2d'); size(); addEventListener('resize', size);
      if(T.fall.length) setInterval(drip, T.every);
    }
    if(T.eggs) eggs();
    bar(); setInterval(bar, 500);
  }
  start();
})();
