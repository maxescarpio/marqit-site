/* Holiday looks, 2027. Each one switches itself on for its own day (player's own clock) and off again.
 * Preview any of them: ?hd=biggame | stpatrick | madness | easter | aprilfools | mothers | memorial | fathers
 * Feb 14 is one theme: the Big Game plus Valentine hearts. No league logos or trademarked event names.
 * Effects float above the page and ignore taps; the scores strip is never touched. New Year lives in newyear.js. */
(function(){
  if(window.__mqHolidays) return; window.__mqHolidays = true;
  var H = {
    biggame:   { on:[2,14], a:'#FFD45E', b:'#FF5C8A', bg:'linear-gradient(180deg,#0E3B22,#14532D)', lines:1, kicker:'Big Game Sunday \u00B7 Valentine\u2019s Day', title:'Game Day', sub:'Make your three before kickoff.', fall:['\u2665','\u2665','\uD83C\uDFC8'], every:650,
                 third:['\uD83C\uDFC8','\u2728','\u2665'], share:{ label:'Send my picks to my crush', head:'BE MY', big:'CO-PICKER', line:'I made my three. Your turn.', msg:'Happy Valentine\u2019s Day. I made my three picks, your turn:' } },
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
  var pv = (location.search.match(/[?&]hd=([a-z]+)(&|$)/) || [])[1];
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
