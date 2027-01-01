/* Holiday looks, 2027. Every holiday is its own idea; the one shared piece is the character who says hello bottom right.
 * Each goes live at 9:00 AM Eastern on its day and switches off at 9:00 AM the next morning.
 * Preview: ?hd=valentine | stpatrick | madness | easter | aprilfools | mothers | memorial | fathers
 * No league logos or trademarked event names. Decorations ignore taps; the scores strip is never covered. New Year lives in newyear.js. */
(function(){
  if(window.__mqHolidays) return; window.__mqHolidays = true;
  var DAYS = { valentine:[2,14], stpatrick:[3,17], madness:[3,18], easter:[3,28], aprilfools:[4,1], mothers:[5,9], memorial:[5,31], fathers:[6,20] };
  var pv = (location.search.match(/[?&]hd=([a-z]+)(&|$)/) || [])[1];
  if(pv === 'biggame') pv = 'valentine';
  var key = pv && DAYS[pv] ? pv : null;
  if(!key){
    /* live from 9:00 AM Eastern on the day until 9:00 AM the next morning (14:00 UTC in February, 13:00 UTC after clocks change Mar 14) */
    var now = Date.now();
    Object.keys(DAYS).forEach(function(k){ var on = Date.UTC(2027, DAYS[k][0] - 1, DAYS[k][1], DAYS[k][0] < 3 ? 14 : 13); if(now >= on && now < on + 864e5) key = k; });
  }
  if(!key) return;
  var HEART = 'M0 4C-2-1-9-1-9 4c0 4 5 7 9 11 4-4 9-7 9-11 0-5-7-5-9 0z';
  var CLOVER = 'M0 7C-4 2-10 4-9 8c0 4 6 4 9 1-1 3 0 6 3 8l1-2c-2-2-3-4-3-6 3 3 9 3 9-1 1-4-5-6-9-1 4-4 2-10-1-9-3-1-4 5 1 9z';
  var DOT = 'M-6 6a6 6 0 1 0 12 0a6 6 0 1 0-12 0';
  var PETAL = 'M0-2C7 0 9 10 0 16C-9 10-7 0 0-2z';
  var BIT = 'M-4 2h8v9h-8z';
  function heart(x, y, k, fill, cls, d){ return '<g transform="translate(' + x + ' ' + y + ') scale(' + k + ')"><path' + (cls ? ' class="' + cls + '" style="animation-delay:' + d + 's"' : '') + ' fill="' + fill + '" d="' + HEART + '"/></g>'; }
  function shape(x, y, k, fill, d, cls, delay){ return '<g transform="translate(' + x + ' ' + y + ') scale(' + k + ')"><path' + (cls ? ' class="' + cls + '" style="animation-delay:' + delay + 's"' : '') + ' fill="' + fill + '" d="' + d + '"/></g>'; }
  function trail(d, cols){ return shape(-24, 56, .8, cols[0], d, 'sp', 0) + shape(-9, 42, .5, cols[1], d, 'sp', .3) + shape(-2, 66, .65, cols[2], d, 'sp', .6) + shape(10, 50, .4, '#fff', d, 'sp', .9); }
  function svgFly(inner){ return '<svg id="mq-hfly" viewBox="-34 0 374 90" aria-hidden="true">' + inner + '</svg>'; }
  function svgPin(inner){ return '<svg id="mq-hpin" viewBox="0 0 50 38" aria-hidden="true">' + inner + '</svg>'; }
  function svgHi(inner){ return '<svg viewBox="0 0 100 110" aria-hidden="true">' + inner + '</svg>'; }
  function eyes(y){ return '<circle cx="40" cy="' + y + '" r="3" fill="#1D2026"/><circle cx="60" cy="' + y + '" r="3" fill="#1D2026"/>'; }
  function egg(x, y, k, c){ return '<g transform="translate(' + x + ' ' + y + ') scale(' + k + ')"><path fill="' + c + '" d="M0-8C5-8 8 0 8 3c0 5-4 8-8 8s-8-3-8-8c0-3 3-11 8-11z"/><path d="M-7 2l3.5-3 3.5 3 3.5-3 3.5 3" stroke="#fff" stroke-width="1.8" fill="none"/></g>'; }
  function ball(x, y, r){ return '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="#E87722"/><path d="M' + (x - r) + ' ' + y + 'h' + 2 * r + 'M' + x + ' ' + (y - r) + 'v' + 2 * r + 'M' + (x - r * .7) + ' ' + (y - r * .7) + 'q' + r * .7 + ' ' + r * .7 + ' 0 ' + r * 1.4 + 'M' + (x + r * .7) + ' ' + (y - r * .7) + 'q-' + r * .7 + ' ' + r * .7 + ' 0 ' + r * 1.4 + '" stroke="#5A2A0C" stroke-width="' + r * .11 + '" fill="none"/>'; }
  function bloom(x, y, r, c){ var s = ''; for(var i = 0; i < 6; i++){ var a = i * 1.047; s += '<circle cx="' + (x + Math.cos(a) * r).toFixed(1) + '" cy="' + (y + Math.sin(a) * r).toFixed(1) + '" r="' + (r * .8).toFixed(1) + '" fill="' + c + '"/>'; } return s + '<circle cx="' + x + '" cy="' + y + '" r="' + (r * .7).toFixed(1) + '" fill="#FFD45E"/>'; }
  function flag(x, y, w, h){ var s = '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" fill="#fff"/>'; for(var i = 0; i < 7; i += 2) s += '<rect x="' + x + '" y="' + (y + i * h / 7) + '" width="' + w + '" height="' + h / 7 + '" fill="#B22234"/>'; return s + '<rect x="' + x + '" y="' + y + '" width="' + w * .45 + '" height="' + h * 4 / 7 + '" fill="#3C3B6E"/>'; }
  function poppy(x, y, r){ var s = ''; [[-1,0],[1,0],[0,-1],[0,1]].forEach(function(p){ s += '<circle cx="' + (x + p[0] * r * .7) + '" cy="' + (y + p[1] * r * .7) + '" r="' + r + '" fill="#C8102E"/>'; }); return s + '<circle cx="' + x + '" cy="' + y + '" r="' + r * .6 + '" fill="#1D2026"/>'; }

  /* ---------- the hello characters ---------- */
  var HELLO = {
    valentine: { ink: '#D62F55', title: 'Happy Valentine\u2019s Day!', text: 'Every pick gets sealed with love.', share: '\uD83D\uDC98 My Valentine calls', send: ['Send to my crush', 'Happy Valentine\u2019s Day. I made my three picks, your turn:\nplaymarqit.com'],
      art: '<svg viewBox="0 0 100 110" aria-hidden="true"><g fill="#B0744A"><circle cx="27" cy="22" r="13"/><circle cx="73" cy="22" r="13"/><path d="M16 110c0-30 14-44 34-44s34 14 34 44z"/><circle cx="50" cy="44" r="30"/></g>' +
      '<g fill="#E2B98F"><circle cx="27" cy="22" r="6.500"/><circle cx="73" cy="22" r="6.500"/><ellipse cx="50" cy="55" rx="15" ry="11"/></g>' +
      '<circle cx="39" cy="40" r="3.400" fill="#1D2026"/><circle cx="61" cy="40" r="3.400" fill="#1D2026"/><ellipse cx="50" cy="50" rx="5" ry="3.600" fill="#3B2418"/><path d="M43 58q7 6 14 0" stroke="#3B2418" stroke-width="1.800" fill="none" stroke-linecap="round"/>' +
      heart(50, 76, 2.5, '#E0335E') + '<g fill="#8A5434"><circle cx="27" cy="92" r="9"/><circle cx="73" cy="92" r="9"/></g></svg>' },
    stpatrick: { ink: '#1F8A4C', title: 'Happy St. Patrick\u2019s Day!', text: 'Each pick drops gold in the pot.', share: '\u2618\uFE0F My lucky calls', send: null,
      art: svgHi('<path d="M16 110c0-24 14-36 34-36s34 12 34 36z" fill="#1F8A4C"/><circle cx="50" cy="52" r="23" fill="#F2C6A5"/><path d="M26 54c0 28 12 36 24 36s24-8 24-36c-6 10-14 9-24 4-10 5-18 6-24-4z" fill="#D9641E"/>' + eyes(48) + '<circle cx="50" cy="55" r="4.5" fill="#E58F7B"/><path d="M20 34h60v-6H70V4H30v24H20z" fill="#1F8A4C"/><path d="M30 20h40v7H30z" fill="#1D2026"/><rect x="44" y="18" width="12" height="11" fill="none" stroke="#F6C445" stroke-width="3"/>' + shape(50, 84, 1.1, '#3DDC84', CLOVER)) },
    madness: { ink: '#C2581A', title: 'It\u2019s tournament time!', text: 'Sink all three. Beat the buzzer.', share: '\uD83C\uDFC0 My tournament calls', send: null,
      art: svgHi('<path d="M16 110c0-26 14-40 34-40s34 14 34 40z" fill="#fff"/><path d="M28 77v33M39 72v38M61 72v38M72 77v33" stroke="#1D2026" stroke-width="5"/><circle cx="50" cy="46" r="24" fill="#C98F6B"/><path d="M26 40c2-30 46-30 48 0-14-8-34-8-48 0z" fill="#1D2026"/>' + eyes(46) + '<path d="M42 60q8 5 16 0" stroke="#5A2A1A" stroke-width="2" fill="none"/><rect x="52" y="60" width="16" height="9" rx="4" fill="#C9D0DA"/><path d="M34 70q16 24 32 0" stroke="#F6C445" stroke-width="2" fill="none"/>' + ball(84, 94, 13)) },
    easter: { ink: '#8E5BB5', title: 'Happy Easter!', text: 'Crack three picks and find 5 hidden eggs.', share: '\uD83D\uDC23 My Easter calls', send: null,
      art: svgHi('<g fill="#fff"><ellipse cx="36" cy="22" rx="10" ry="24" transform="rotate(-10 36 22)"/><ellipse cx="64" cy="22" rx="10" ry="24" transform="rotate(10 64 22)"/><circle cx="50" cy="56" r="26"/><path d="M22 110c0-22 12-32 28-32s28 10 28 32z"/></g><g fill="#F7A8C9"><ellipse cx="36" cy="22" rx="4" ry="16" transform="rotate(-10 36 22)"/><ellipse cx="64" cy="22" rx="4" ry="16" transform="rotate(10 64 22)"/><ellipse cx="50" cy="62" rx="5" ry="3.5"/></g>' + eyes(52) + '<path d="M44 70q6 5 12 0" stroke="#7A5A6A" stroke-width="2" fill="none"/>' + egg(34, 92, 1.1, '#9ED9F5') + egg(52, 96, 1.2, '#FFE08A') + egg(70, 92, 1.1, '#C9B1FF') + '<path d="M22 98h56l-6 12H28z" fill="#B0744A"/>') },
    aprilfools: { ink: '#6B2FB0', title: 'Nothing weird here', text: 'Totally normal day. Trust me.', share: '\uD83E\uDD21 My calls (no fooling)', send: null,
      art: svgHi('<path d="M16 110c0-24 14-36 34-36s34 12 34 36z" fill="#7B3FC4"/><path d="M28 80l11 12 11-12 11 12 11-12" stroke="#FFD45E" stroke-width="5" fill="none"/><circle cx="50" cy="54" r="24" fill="#F2C6A5"/><path d="M26 48C8 42 4 24 10 14c12 6 22 14 28 22C40 16 46 6 50 6s12 12 12 30c8-10 18-18 28-22 4 12-2 28-16 34-14-8-34-8-48 0z" fill="#3DB6C9"/><g fill="#FFD45E"><circle cx="10" cy="14" r="5"/><circle cx="50" cy="7" r="5"/><circle cx="90" cy="14" r="5"/></g>' + eyes(52) + '<circle cx="50" cy="60" r="6" fill="#FF4B45"/><path d="M38 68q12 12 24 0" stroke="#7A3A2A" stroke-width="2.5" fill="none"/>') },
    mothers: { ink: '#B43A6C', title: 'Happy Mother\u2019s Day!', text: 'Every pick makes the garden bloom.', share: '\uD83D\uDC90 My Mother\u2019s Day calls', send: ['Send Mom a card', 'Happy Mother\u2019s Day, Mom. Make your three picks with me:\nplaymarqit.com'],
      art: svgHi('<path d="M50 60L32 96M50 60v36M50 60l18 36M36 46l14 50M66 46L50 96" stroke="#3E8E5A" stroke-width="3.5" fill="none"/>' + bloom(28, 44, 11, '#FF8FB1') + bloom(72, 44, 11, '#C9A1FF') + bloom(50, 24, 13, '#FF5A7A') + bloom(36, 66, 10, '#FFFFFF') + bloom(65, 66, 10, '#FF9EBB') + bloom(50, 48, 11, '#FFC2D4') + '<path d="M28 80h44l-10 30H38z" fill="#F4E3C8"/><path d="M50 92l-13-9v18zM50 92l13-9v18z" fill="#D6457A"/>') },
    memorial: { ink: '#14213D', title: 'Memorial Day', text: 'Honoring those who gave their lives in service.', share: null, send: null,
      art: svgHi(poppy(50, 40, 17) + '<path d="M50 62v46" stroke="#3E8E5A" stroke-width="5"/><path d="M50 92q-22-2-26-18 20-2 26 14z" fill="#3E8E5A"/>') },
    fathers: { ink: '#B4501E', title: 'Happy Father\u2019s Day!', text: 'Every pick puts a burger on the grill.', share: '\uD83C\uDF54 My Father\u2019s Day calls', send: ['Send Dad a card', 'Happy Father\u2019s Day, Dad. Bet you can\u2019t out-pick me:\nplaymarqit.com'],
      art: svgHi('<path d="M16 110c0-26 14-38 34-38s34 12 34 38z" fill="#4A6FA5"/><path d="M32 82h36v28H32z" fill="#D0342F"/><circle cx="50" cy="48" r="25" fill="#C98F6B"/><path d="M26 34c6-28 44-24 48 2-12-10-32-10-48-2z" fill="#3B2418"/>' + eyes(46) + '<path d="M50 56c-6-4-16 0-18 7 8 3 14 0 18-3 4 3 10 6 18 3-2-7-12-11-18-7z" fill="#3B2418"/><path d="M43 68q7 4 14 0" stroke="#5A2A1A" stroke-width="2" fill="none"/><rect x="84" y="62" width="4" height="30" fill="#C9D0DA"/><path d="M78 50h16v12c0 6-16 6-16 0z" fill="#8A93A6"/>') }
  };

  var HI = HELLO[key], calm = false, root, pickers = [], tickers = [];
  try{ calm = matchMedia('(prefers-reduced-motion: reduce)').matches; }catch(e){}
  function add(html, parent){ var t = document.createElement('div'); t.innerHTML = html; var n = t.firstChild; (parent || root).appendChild(n); return n; }
  function later(n, ms){ setTimeout(function(){ n.remove(); }, ms); }
  function cards(){ return [].slice.call(document.querySelectorAll('#daily-questions-container .predict-card')); }
  function isPicked(c){ return c.classList.contains('pick-yes') || c.classList.contains('pick-no'); }
  function count(){ return cards().filter(isPicked).length; }
  function stripBottom(){ var s = document.getElementById('sched-today'); return s ? Math.max(0, Math.round(s.getBoundingClientRect().bottom)) : 0; }
  /* a piece of scenery sitting in the page just above the questions */
  function scene(html){ var box = document.getElementById('daily-questions-container'); if(!box || !box.parentNode) return null;
    var n = document.getElementById('mq-scene'); if(n) return n; var t = document.createElement('div'); t.innerHTML = '<div id="mq-scene">' + html + '</div>'; return box.parentNode.insertBefore(t.firstChild, box); }
  function onCards(cls, make){ cards().forEach(function(c){ if(!c.querySelector(':scope > .' + cls)){ var n = add('<div class="' + cls + '">' + make(c) + '</div>', c); n.setAttribute('aria-hidden', 'true'); } }); }
  function onLogo(id, html, dx, dy){ var home = document.getElementById('nav-home-link'), logo = home && home.querySelector('img'); if(!logo) return;
    var n = document.getElementById(id); if(!n) n = add(html, home); n.style.cssText += ';position:absolute;pointer-events:none;left:' + (logo.offsetLeft + dx) + 'px;top:' + (logo.offsetTop + dy) + 'px'; }
  function toss(from, to, html, ms, spin){
    if(calm) return; var a = from.getBoundingClientRect(), b = to.getBoundingClientRect();
    var n = add('<div style="position:fixed;pointer-events:none;z-index:9003;left:' + (a.left + a.width / 2 - 18) + 'px;top:' + (a.top - 10) + 'px">' + html + '</div>');
    var dx = b.left + b.width / 2 - a.left - a.width / 2, dy = b.top + b.height / 2 - a.top;
    if(n.animate) n.animate([{ transform: 'translate(0,0)' }, { transform: 'translate(' + dx / 2 + 'px,' + (Math.min(dy, 0) - 90) + 'px) rotate(' + spin / 2 + 'deg)', offset: .5 }, { transform: 'translate(' + dx + 'px,' + dy + 'px) rotate(' + spin + 'deg)' }], { duration: ms, easing: 'ease-in-out', fill: 'forwards' });
    later(n, ms + 60);
  }
  var base = 'nav #nav-home-link{overflow:visible}#daily-questions-container .predict-card{position:relative}#mq-scene{width:min(560px,calc(100% - 40px));margin:8px auto 14px;pointer-events:none}#mq-scene svg{display:block;width:100%;height:auto;max-height:110px;overflow:visible}' +
    '#mq-hello{position:fixed;right:12px;bottom:calc(env(safe-area-inset-bottom,0px) + 96px);z-index:9004;display:flex;align-items:flex-end;gap:8px;animation:mqup .6s ease-out both}@keyframes mqup{from{transform:translateY(160%);opacity:0}to{transform:none;opacity:1}}' +
    '#mq-hello .say{background:#fff;color:#1D2026;border-radius:14px;padding:10px 34px 10px 14px;font:700 15px/1.3 Barlow,sans-serif;position:relative;margin-bottom:30px;max-width:250px;box-shadow:0 8px 24px rgba(0,0,0,.45)}' +
    '#mq-hello .say b{display:block;font:800 22px/1.1 "Big Shoulders Display",sans-serif;text-transform:uppercase}#mq-hello .x{position:absolute;top:2px;right:4px;border:0;background:none;color:#6b7280;font-size:20px;line-height:1;padding:6px;cursor:pointer}' +
    '#mq-hello .go{display:block;margin-top:8px;border:0;border-radius:9px;color:#fff;font:800 14px Barlow,sans-serif;padding:9px 14px;cursor:pointer}#mq-hello>svg{width:96px;flex:none}' +
    '@media (prefers-reduced-motion:reduce){#mq-holiday *,#mq-scene *,#mq-hello{animation:none !important}}';

  var SCENES = {};

  /* ---------- Valentine: heart balloons float up, bows on the cards, a wax seal stamps each pick, Cupid's arrow flies by ---------- */
  SCENES.valentine = function(){
    var css = '.mq-bal{position:fixed;bottom:-130px;pointer-events:none;z-index:9000;animation:mqrise linear infinite}@keyframes mqrise{0%{transform:translate(0,0) rotate(-6deg)}50%{transform:translate(16px,-60vh) rotate(7deg)}100%{transform:translate(-4px,-125vh) rotate(-6deg)}}' +
      '.mq-bow{position:absolute;right:-9px;top:-18px;width:62px;pointer-events:none;transform:rotate(16deg);z-index:2}' +
      '.mq-seal{position:absolute;right:14px;top:34px;width:62px;pointer-events:none;z-index:3;animation:mqstamp .45s cubic-bezier(.3,1.6,.5,1) both}@keyframes mqstamp{from{transform:scale(3.2) rotate(-40deg);opacity:0}to{transform:scale(1) rotate(-12deg);opacity:.95}}' +
      '.mq-arrow{position:fixed;left:0;pointer-events:none;z-index:9001;width:150px;animation:mqshot 1.7s linear both}@keyframes mqshot{from{transform:translateX(-180px) rotate(-7deg)}to{transform:translateX(110vw) rotate(7deg)}}';
    var tones = ['#FF4D6D','#FF8FB1','#D62F55','#FFC2D4'];
    if(!calm) [[3,13,0,44],[10,17,6,32],[86,15,3,40],[93,19,9,30],[80,21,12,34],[1,23,14,28]].forEach(function(b, i){
      add('<svg class="mq-bal" style="left:' + b[0] + 'vw;width:' + b[3] + 'px;animation-duration:' + b[1] + 's;animation-delay:-' + b[2] + 's" viewBox="-12 -4 24 60">' + shape(0, 4, 1.2, tones[i % 4], HEART) + '<path d="M0 22q-6 9 0 17t0 17" stroke="#E6C79C" stroke-width=".8" fill="none"/><path d="M-5 6q1-5 6-4" stroke="#fff" stroke-width="1.6" fill="none" opacity=".7" stroke-linecap="round"/></svg>');
    });
    function shot(){ var a = add('<svg class="mq-arrow" style="top:' + (stripBottom() + 60 + Math.random() * innerHeight * .4) + 'px" viewBox="0 0 150 30"><path d="M22 15h104" stroke="#E6C79C" stroke-width="3"/><path d="M146 15l-24-10 6 10-6 10z" fill="#F6C445"/><path d="M22 15L8 6h16l14 9-14 9H8z" fill="#fff"/>' + heart(3, 10, .5, '#FF8FB1') + heart(-12, 14, .35, '#FF4D6D') + '</svg>'); later(a, 1800); }
    if(!calm){ setTimeout(shot, 1200); setInterval(function(){ if(!document.hidden) shot(); }, 9000); }
    tickers.push(function(){
      onCards('mq-bow', function(){ return '<svg viewBox="0 0 60 44"><path d="M28 18C16 2 2 2 3 14s13 13 25 7zM32 18C44 2 58 2 57 14s-13 13-25 7z" fill="#E0335E"/><path d="M28 22L16 42l10-4 4 6 4-20zM32 22l12 20-10-4-4 6-2-20z" fill="#B91F48"/><circle cx="30" cy="20" r="6" fill="#FF4D6D"/></svg>'; });
      cards().forEach(function(c){ var s = c.querySelector(':scope > .mq-seal'); if(isPicked(c) && !s) add('<div class="mq-seal"><svg viewBox="0 0 60 60"><path d="M30 2c6 0 8 5 13 6s11 1 12 8-2 8 0 14 6 9 2 15-9 3-12 8-7 7-15 5-10 3-16 0-4-8-8-12-6-7-4-14 0-9 0-13 4-8 10-9 10-8 18-8z" fill="#B91F48"/><circle cx="30" cy="30" r="19" fill="#D62F55"/>' + shape(30, 22, 1.25, '#FFC2D4', HEART) + '</svg></div>', c); else if(!isPicked(c) && s) s.remove(); });
    });
    return css;
  };

  /* ---------- St. Patrick: a rainbow over the questions, gold coins flip from each pick into the pot ---------- */
  SCENES.stpatrick = function(){
    var css = '#daily-questions-container .predict-card{outline:2px dashed #F6C445;outline-offset:4px}.mq-gold{opacity:0;transition:opacity .4s .7s}.mq-gold.on{opacity:1}' +
      '#mq-scene .glint{animation:mqglint 1.4s ease-in-out infinite}@keyframes mqglint{50%{opacity:.1}}#mq-scene .peek{animation:mqpeek 5s ease-in-out infinite}@keyframes mqpeek{0%,55%,100%{transform:translateY(26px)}65%,90%{transform:translateY(0)}}';
    var arcs = ['#FF5A52','#FF9F2E','#FFD45E','#3DDC84','#4A90D9','#9B6BD6'].map(function(c, i){ var r = 150 - i * 9; return '<path d="M' + (180 - r) + ' 160a' + r + ' ' + r + ' 0 0 1 ' + 2 * r + ' 0" stroke="' + c + '" stroke-width="9" fill="none"/>'; }).join('');
    function coins(n, y){ var s = '', i; for(i = 0; i < 4; i++) s += '<ellipse cx="' + (295 + i * 13 + (n % 2) * 6) + '" cy="' + y + '" rx="10" ry="6" fill="#FFD45E" stroke="#C9971B"/>'; return '<g class="mq-gold">' + s + '<path class="glint" d="M' + (300 + n * 12) + ' ' + (y - 16) + 'l2 6 6 2-6 2-2 6-2-6-6-2 6-2z" fill="#fff"/></g>'; }
    var html = '<svg viewBox="0 0 360 180">' + arcs + '<g fill="#F4F8FF"><circle cx="24" cy="160" r="20"/><circle cx="48" cy="150" r="24"/><circle cx="74" cy="163" r="18"/><rect x="20" y="160" width="58" height="20" rx="10"/></g>' +
      '<g class="peek"><circle cx="52" cy="122" r="13" fill="#F2C6A5"/><path d="M40 124q12 22 24 0-6 5-12 1-6 4-12-1z" fill="#D9641E"/><circle cx="47" cy="120" r="1.6" fill="#1D2026"/><circle cx="57" cy="120" r="1.6" fill="#1D2026"/><path d="M39 112h26v-4h-4V94H43v14h-4z" fill="#1F8A4C"/><path d="M43 102h18v4H43z" fill="#1D2026"/></g>' +
      coins(0, 134) + coins(1, 124) + coins(2, 113) + '<path d="M286 136h68c6 26-8 42-34 42s-40-16-34-42z" fill="#2B2F36"/><rect id="mq-pot" x="280" y="132" width="80" height="11" rx="5" fill="#454B57"/>' + shape(320, 152, 1.1, '#3DDC84', CLOVER) + '</svg>';
    tickers.push(function(){ scene(html); var n = count(); [].forEach.call(document.querySelectorAll('.mq-gold'), function(g, i){ g.classList.toggle('on', i < n); }); onLogo('mq-top', '<svg id="mq-top" width="34" viewBox="0 0 50 36"><path d="M6 28h38v6H6z" fill="#146B39"/><path d="M13 28V4h24v24z" fill="#1F8A4C"/><path d="M13 19h24v6H13z" fill="#1D2026"/><rect x="21" y="18" width="8" height="8" fill="none" stroke="#F6C445" stroke-width="2"/></svg>', -14, -14); });
    pickers.push(function(opt){ var pot = document.getElementById('mq-pot'); if(!pot) return; for(var i = 0; i < 6; i++) (function(i){ setTimeout(function(){ toss(opt, pot, '<svg width="30" height="30" viewBox="-12 -12 24 24"><circle r="11" fill="#FFD45E" stroke="#C9971B" stroke-width="2"/>' + shape(0, -1, .7, '#1F8A4C', CLOVER) + '</svg>', 900, 720); }, i * 90); })(i); });
    return css;
  };

  /* ---------- Tournament: hardwood cards, an arena scoreboard, every pick is a shot at the hoop ---------- */
  SCENES.madness = function(){
    var css = '#daily-questions-container .predict-card{background-color:#4A2E17 !important;background-image:repeating-linear-gradient(90deg,rgba(0,0,0,.28) 0 2px,transparent 2px 46px),repeating-linear-gradient(90deg,rgba(255,190,110,.10) 0 46px,transparent 46px 92px) !important;border:3px solid #fff !important;border-radius:6px !important}' +
      '#mq-scene .board{background:#0B0C0F;border:3px solid #3A3F49;border-radius:10px;display:flex;justify-content:space-between;align-items:center;padding:8px 16px;font:800 13px Barlow,sans-serif;letter-spacing:.14em;color:#8A93A6;text-align:center}' +
      '#mq-scene .board b{display:block;font:900 38px/1 ui-monospace,Menlo,monospace;color:#FF8A2A;text-shadow:0 0 12px rgba(255,138,42,.8)}#mq-scene .board .mid b{color:#FF4B45}' +
      '#mq-hoop{position:fixed;right:6px;width:74px;pointer-events:none;z-index:9001}#mq-hoop.swish .net{animation:mqswish .5s ease 2}@keyframes mqswish{50%{transform:scaleY(1.35)}}#mq-hoop .net{transform-origin:37px 40px}' +
      '.mq-call{position:fixed;left:0;right:0;top:40%;text-align:center;z-index:9003;pointer-events:none;font:900 italic 64px/1 "Big Shoulders Display",sans-serif;color:#fff;-webkit-text-stroke:2px #C2581A;animation:mqcall 1.5s ease both}@keyframes mqcall{0%{transform:scale(.2);opacity:0}25%{transform:scale(1.1);opacity:1}80%{opacity:1}100%{opacity:0}}';
    var hoop = add('<svg id="mq-hoop" viewBox="0 0 74 70"><rect x="10" y="2" width="54" height="36" rx="3" fill="rgba(255,255,255,.14)" stroke="#fff" stroke-width="3"/><rect x="26" y="18" width="22" height="16" fill="none" stroke="#FF8A2A" stroke-width="2.5"/><g class="net" stroke="#E8EEF5" stroke-width="1.6" fill="none"><path d="M20 40l7 24M29 40l3 24M37 40v24M45 40l-3 24M54 40l-7 24M23 50h28M26 58h22"/></g><ellipse id="mq-rim" cx="37" cy="40" rx="19" ry="4.5" fill="none" stroke="#FF5A1F" stroke-width="4"/></svg>');
    var clock = 24; setInterval(function(){ clock = clock <= 1 ? 24 : clock - 1; var c = document.getElementById('mq-clock'); if(c) c.textContent = (clock < 10 ? '0' : '') + clock; }, 1000);
    function call(t){ later(add('<div class="mq-call">' + t + '</div>'), 1600); }
    tickers.push(function(){ scene('<div class="board"><span>PICKS<b id="mq-made">0</b></span><span class="mid">SHOT CLOCK<b id="mq-clock">24</b></span><span>LEFT<b id="mq-left">3</b></span></div>'); var n = count(), m = document.getElementById('mq-made'), l = document.getElementById('mq-left'); if(m){ m.textContent = n; l.textContent = Math.max(0, 3 - n); } hoop.style.top = (stripBottom() + 168) + 'px'; });
    pickers.push(function(opt, n){ toss(opt, document.getElementById('mq-rim'), '<svg width="36" height="36" viewBox="0 0 36 36">' + ball(18, 18, 17) + '</svg>', 800, 540); setTimeout(function(){ hoop.classList.add('swish'); call(n >= 3 ? 'BUZZER BEATER!' : 'SWISH!'); setTimeout(function(){ hoop.classList.remove('swish'); }, 1100); }, calm ? 0 : 800); });
    return css;
  };

  /* ---------- Easter: a meadow with a hopping bunny, a chick hatches on every pick, five eggs hidden around the page ---------- */
  SCENES.easter = function(){
    var css = '#daily-questions-container .predict-card{border-radius:28px !important;border:3px solid #C9B1FF !important}#mq-scene{overflow:hidden;border-radius:18px;background:linear-gradient(#8FD0F5,#D9F1FF)}' +
      '#mq-scene .run{animation:mqrun 9s linear infinite}@keyframes mqrun{from{transform:translateX(-60px)}to{transform:translateX(400px)}}#mq-scene .hop{animation:mqhop .75s cubic-bezier(.3,0,.7,1) infinite}@keyframes mqhop{50%{transform:translateY(-26px)}}' +
      '.mq-egg{position:fixed;z-index:8999;border:0;padding:0;background:none;cursor:pointer}.mq-hatch{position:fixed;pointer-events:none;z-index:9003;width:70px}.mq-hatch .top{animation:mqlid .5s .35s ease-out both}@keyframes mqlid{to{transform:translate(-9px,-20px) rotate(-35deg)}}.mq-hatch .chick{animation:mqchick .5s .35s cubic-bezier(.3,1.7,.5,1) both}@keyframes mqchick{from{transform:translateY(14px);opacity:0}}' +
      '.mq-found{position:fixed;left:50%;top:45%;transform:translate(-50%,-50%);z-index:9003;background:#fff;color:#8E5BB5;border-radius:14px;padding:12px 20px;font:800 24px "Big Shoulders Display",sans-serif;pointer-events:none}';
    var flowers = ''; for(var i = 0; i < 14; i++) flowers += bloom(14 + i * 26, 82 + (i * 7) % 12, 3.6, ['#F7A8C9','#fff','#C9B1FF'][i % 3]);
    var html = '<svg viewBox="0 0 360 100" style="overflow:hidden"><circle cx="318" cy="24" r="15" fill="#FFE08A"/><path d="M0 74q60-34 130-10t120-6 110 4v40H0z" fill="#8FD67F"/><path d="M0 82q90-18 180 0t180-4v22H0z" fill="#6FBF62"/>' + flowers +
      '<g class="run"><g class="hop"><g fill="#fff"><ellipse cx="30" cy="66" rx="17" ry="13"/><circle cx="45" cy="54" r="10"/><ellipse cx="41" cy="38" rx="3.5" ry="11" transform="rotate(-14 41 38)"/><ellipse cx="50" cy="38" rx="3.5" ry="11" transform="rotate(8 50 38)"/><circle cx="12" cy="62" r="6"/><ellipse cx="24" cy="78" rx="10" ry="4"/><ellipse cx="42" cy="77" rx="6" ry="3.5"/></g><circle cx="49" cy="52" r="1.7" fill="#1D2026"/><circle cx="54" cy="57" r="1.8" fill="#F7A8C9"/></g></g></svg>';
    var found = 0, cols = ['#F7A8C9','#9ED9F5','#FFE08A','#B8E6A8','#C9B1FF'];
    [['left',34],['right',45],['left',57],['right',67],['left',78]].forEach(function(s, i){ var b = add('<button type="button" class="mq-egg" aria-label="Hidden egg" style="' + s[0] + ':0;top:' + s[1] + '%"><svg width="28" height="34" viewBox="-10 -10 20 23">' + egg(0, 0, 1, cols[i]) + '</svg></button>');
      b.onclick = function(){ b.remove(); found++; later(add('<div class="mq-found">' + (found === 5 ? 'You found all 5!' : found + ' of 5 eggs') + '</div>'), 1500); }; });
    tickers.push(function(){ scene(html); onLogo('mq-ears', '<svg id="mq-ears" width="30" viewBox="0 0 50 38"><g fill="#fff"><ellipse cx="17" cy="19" rx="7" ry="18" transform="rotate(-14 17 19)"/><ellipse cx="33" cy="19" rx="7" ry="18" transform="rotate(14 33 19)"/></g><g fill="#F7A8C9"><ellipse cx="17" cy="19" rx="3" ry="12" transform="rotate(-14 17 19)"/><ellipse cx="33" cy="19" rx="3" ry="12" transform="rotate(14 33 19)"/></g></svg>', -12, -17); });
    pickers.push(function(opt){ var r = opt.getBoundingClientRect(); later(add('<svg class="mq-hatch" style="left:' + (r.left + r.width / 2 - 35) + 'px;top:' + (r.top - 70) + 'px" viewBox="0 0 60 70"><g class="chick"><circle cx="30" cy="36" r="15" fill="#FFE08A"/><circle cx="25" cy="33" r="2" fill="#1D2026"/><circle cx="35" cy="33" r="2" fill="#1D2026"/><path d="M26 39h8l-4 5z" fill="#F6802A"/></g><path d="M10 44l7 6 6-7 7 7 7-7 6 7 7-6c0 14-9 22-20 22S10 58 10 44z" fill="#C9B1FF"/><path class="top" d="M10 44C10 26 19 12 30 12s20 14 20 32l-7 6-6-7-7 7-7-7-6 7z" fill="#F7A8C9"/></svg>'), 1900); });
    return css;
  };

  /* ---------- April Fools: the logo is upside down, the cards grow googly eyes, a crooked sign, and a fake scare on the third pick ---------- */
  SCENES.aprilfools = function(){
    var css = 'img.logo{transform:rotate(180deg)}#daily-questions-container .predict-card:nth-child(odd){transform:rotate(-1.2deg)}#daily-questions-container .predict-card:nth-child(even){transform:rotate(1.2deg)}' +
      '.mq-eyes{position:absolute;left:50%;top:-20px;width:74px;margin-left:-37px;pointer-events:none;z-index:2}#mq-scene .swing{transform-origin:70px 8px;animation:mqswing 2.6s ease-in-out infinite}@keyframes mqswing{0%,100%{transform:rotate(9deg)}50%{transform:rotate(17deg)}}' +
      '.mq-peel{position:fixed;left:0;bottom:190px;width:56px;pointer-events:none;z-index:9001;animation:mqslide 4s cubic-bezier(.2,.6,.6,1) both}@keyframes mqslide{from{transform:translateX(-70px) rotate(0)}to{transform:translateX(110vw) rotate(900deg)}}' +
      '.mq-scare{position:fixed;left:24px;right:24px;top:36%;max-width:360px;margin:0 auto;z-index:9003;pointer-events:none;background:#fff;color:#1D2026;border-radius:14px;padding:18px;text-align:center;font:800 19px Barlow,sans-serif;box-shadow:0 10px 40px rgba(0,0,0,.6)}';
    var html = '<svg viewBox="0 0 360 100"><g class="swing"><circle cx="70" cy="8" r="4" fill="#C9D0DA"/><path d="M70 8L48 40M70 8l60 30" stroke="#C9D0DA" stroke-width="1.5"/><rect x="40" y="36" width="190" height="42" rx="6" fill="#B0744A" stroke="#7A4A28" stroke-width="3"/><text x="135" y="64" text-anchor="middle" font-family="Barlow,sans-serif" font-weight="900" font-size="20" fill="#fff" transform="rotate(180 135 57)">THIS SIDE UP</text></g></svg>';
    var eyes2 = '<svg viewBox="0 0 74 40"><circle cx="20" cy="20" r="18" fill="#fff" stroke="#1D2026" stroke-width="2"/><circle cx="54" cy="20" r="18" fill="#fff" stroke="#1D2026" stroke-width="2"/><circle class="pu" cx="20" cy="24" r="8" fill="#1D2026"/><circle class="pu" cx="54" cy="24" r="8" fill="#1D2026"/></svg>';
    document.addEventListener('pointerdown', look, true); document.addEventListener('pointermove', look, true);
    function look(e){ [].forEach.call(document.querySelectorAll('.mq-eyes'), function(n){ var r = n.getBoundingClientRect(), a = Math.atan2(e.clientY - r.top - r.height / 2, e.clientX - r.left - r.width / 2); [].forEach.call(n.querySelectorAll('.pu'), function(p){ p.style.transform = 'translate(' + (Math.cos(a) * 8).toFixed(1) + 'px,' + (Math.sin(a) * 8 - 4).toFixed(1) + 'px)'; }); }); }
    function peel(){ later(add('<svg class="mq-peel" viewBox="0 0 60 50"><path d="M30 6c6 8 6 16 2 22 10-2 20 2 24 12-10-4-18-2-24 4-6-6-14-8-28-2 4-12 14-16 24-14-4-6-4-14 2-22z" fill="#FFD45E" stroke="#C9971B" stroke-width="2"/></svg>'), 4100); }
    if(!calm){ setTimeout(peel, 3500); setInterval(function(){ if(!document.hidden) peel(); }, 12000); }
    var scared = false;
    tickers.push(function(){ scene(html); onCards('mq-eyes', function(){ return eyes2; }); });
    pickers.push(function(opt, n){ if(n < 3 || scared) return; scared = true; var s = add('<div class="mq-scare">Uh oh. All your picks were deleted.</div>'); setTimeout(function(){ s.textContent = 'April Fools! Your picks are fine.'; }, 1900); later(s, 3900); });
    return css;
  };

  /* ---------- Mother's Day: vines climb both sides of the screen and burst into bloom with every pick, a hummingbird visits ---------- */
  SCENES.mothers = function(){
    var css = '#daily-questions-container .predict-card{box-shadow:0 0 0 2px #FFD6E4,0 0 0 6px rgba(255,158,187,.35) !important}' +
      '.mq-vine{position:fixed;bottom:0;width:54px;height:72vh;pointer-events:none;z-index:9000}.mq-vine.r{right:0;transform:scaleX(-1)}.mq-vine.l{left:0}.mq-vine .stem{stroke-dasharray:900;animation:mqgrow 3s ease-out both}@keyframes mqgrow{from{stroke-dashoffset:900}to{stroke-dashoffset:0}}' +
      '.mq-bl{transform-box:fill-box;transform-origin:center;transform:scale(0);transition:transform .7s cubic-bezier(.3,1.8,.5,1)}.mq-bl.on{transform:scale(1)}' +
      '.mq-hum{position:fixed;left:0;width:66px;pointer-events:none;z-index:9001;animation:mqhum 14s ease-in-out infinite}@keyframes mqhum{0%{transform:translate(-80px,0)}20%,34%{transform:translate(12vw,26px)}55%,70%{transform:translate(70vw,-6px)}100%{transform:translate(120vw,10px)}}.mq-hum .w{transform-origin:30px 26px;animation:mqwing .12s linear infinite}@keyframes mqwing{50%{transform:scaleY(.2)}}';
    var tone = ['#FF8FB1','#C9A1FF','#FFFFFF','#FF5A7A'];
    var spots = [[18,360],[34,300],[12,230],[36,165],[16,100],[32,40]];
    var vine = '<svg viewBox="0 0 54 420" preserveAspectRatio="xMinYMax slice"><path class="stem" d="M14 420C46 360-6 320 24 260S44 180 18 130 40 60 20 0" stroke="#3E8E5A" stroke-width="4" fill="none"/>' +
      [[26,390,30],[10,320,-30],[34,240,35],[12,190,-35],[32,110,30],[18,55,-30]].map(function(l){ return '<ellipse cx="' + l[0] + '" cy="' + l[1] + '" rx="11" ry="5.5" fill="#55A870" transform="rotate(' + l[2] + ' ' + l[0] + ' ' + l[1] + ')"/>'; }).join('') +
      spots.map(function(s, i){ return '<g class="mq-bl" data-n="' + (i % 3) + '">' + bloom(s[0], s[1], 7.5, tone[i % 4]) + '</g>'; }).join('') + '</svg>';
    add('<div class="mq-vine l">' + vine + '</div>'); add('<div class="mq-vine r">' + vine + '</div>');
    var hum = add('<svg class="mq-hum" viewBox="0 0 66 50"><path d="M4 40l18-10 2 8z" fill="#1F7A5A"/><ellipse cx="30" cy="30" rx="14" ry="8" fill="#2FB58A" transform="rotate(-18 30 30)"/><circle cx="43" cy="22" r="7" fill="#1F8A6A"/><path d="M39 27q5 6 10-1" fill="#E0335E"/><circle cx="45" cy="20" r="1.4" fill="#fff"/><path d="M49 22h16" stroke="#2B2F36" stroke-width="1.6"/><path class="w" d="M30 26C16 18 14 6 18 2c10 4 16 12 16 22z" fill="#8FE3C8"/></svg>');
    tickers.push(function(){ var n = count(); hum.style.top = (stripBottom() + 70) + 'px'; [].forEach.call(document.querySelectorAll('.mq-bl'), function(b){ b.classList.toggle('on', +b.getAttribute('data-n') < n); });
      scene('<svg viewBox="0 0 360 70"><path d="M60 14h222l18 21-18 21H60z" fill="#F4E3C8"/><circle cx="286" cy="35" r="4" fill="#14161B"/><path d="M290 34q22-18 44 4" stroke="#D6457A" stroke-width="2" fill="none"/><text x="164" y="45" text-anchor="middle" font-family="Snell Roundhand,Segoe Script,cursive" font-size="30" font-weight="700" fill="#B43A6C">Love you, Mom</text></svg>'); });
    return css;
  };

  /* ---------- Memorial Day: still and quiet. A waving flag, a candle, no effects on picks ---------- */
  SCENES.memorial = function(){
    var css = '#daily-questions-container .predict-card{border-top:4px solid #B22234 !important}#mq-scene .wave{animation:mqwave 4s ease-in-out infinite}@keyframes mqwave{50%{transform:translateY(3px) skewY(-1.2deg)}}' +
      '.mq-candle{position:fixed;left:10px;bottom:calc(env(safe-area-inset-bottom,0px) + 150px);width:30px;pointer-events:none;z-index:9000}.mq-candle .fl{transform-origin:15px 24px;animation:mqfl 1.3s ease-in-out infinite}@keyframes mqfl{30%{transform:scale(.9,1.12) rotate(3deg)}65%{transform:scale(1.06,.92) rotate(-3deg)}}';
    var stripes = ''; for(var i = 0; i < 13; i++) stripes += '<rect x="0" y="' + (i * 6) + '" width="360" height="6" fill="' + (i % 2 ? '#F4F8FF' : '#B22234') + '"/>';
    var stars = ''; for(var r = 0; r < 5; r++) for(var c = 0; c < (r % 2 ? 5 : 6); c++) stars += '<circle cx="' + (11 + c * 22 + (r % 2) * 11) + '" cy="' + (6 + r * 8) + '" r="2.2" fill="#fff"/>';
    var html = '<svg viewBox="0 0 360 132"><g class="wave">' + stripes + '<rect width="140" height="42" fill="#3C3B6E"/>' + stars + '</g><text x="180" y="112" text-anchor="middle" font-family="Big Shoulders Display,Barlow,sans-serif" font-weight="800" font-size="26" letter-spacing="4" fill="#fff">WE REMEMBER</text></svg>';
    add('<svg class="mq-candle" viewBox="0 0 30 70"><path class="fl" d="M15 4c7 9 8 14 0 20-8-6-7-11 0-20z" fill="#FFB347"/><path d="M15 14c3 4 3 6 0 9-3-3-3-5 0-9z" fill="#FFF3C4"/><path d="M15 24v5" stroke="#1D2026" stroke-width="2"/><rect x="6" y="28" width="18" height="40" rx="3" fill="#F4F0E6"/></svg>');
    tickers.push(function(){ scene(html); });
    return css;
  };

  /* ---------- Father's Day: a backyard grill, a burger flies onto it with every pick ---------- */
  SCENES.fathers = function(){
    var css = '#daily-questions-container .predict-card{border:5px solid #C4332F !important;border-image:repeating-linear-gradient(45deg,#C4332F 0 10px,#F4F0E6 10px 20px) 5 !important}' +
      '#mq-scene .smoke{animation:mqsmoke 3s ease-out infinite;transform-box:fill-box;transform-origin:center}@keyframes mqsmoke{from{opacity:.55;transform:translateY(0) scale(.6)}to{opacity:0;transform:translateY(-46px) scale(1.9)}}#mq-scene .fire{animation:mqfire .5s ease-in-out infinite;transform-origin:180px 92px}@keyframes mqfire{50%{transform:scaleY(1.4)}}.mq-patty{opacity:0;transition:opacity .2s .75s}.mq-patty.on{opacity:1}';
    var smoke = [150,180,212].map(function(x, i){ return '<circle class="smoke" style="animation-delay:-' + i + 's" cx="' + x + '" cy="52" r="10" fill="#C9D0DA"/>'; }).join('');
    function patty(x){ return '<g class="mq-patty"><path d="M' + (x - 17) + ' 68q17-20 34 0z" fill="#E0A458"/><rect x="' + (x - 18) + '" y="68" width="36" height="6" rx="3" fill="#6B3A1F"/><path d="M' + (x - 16) + ' 74h32l-5 5-6-4-6 5-6-5-6 4z" fill="#FFD45E"/></g>'; }
    var html = '<svg viewBox="0 0 360 150"><g fill="#6B4A32">' + [6,36,66,276,306,336].map(function(x){ return '<path d="M' + x + ' 140V62l9-10 9 10v78z"/>'; }).join('') + '</g><path d="M0 138h360v12H0z" fill="#4F8A4A"/>' + smoke +
      '<g class="fire"><path d="M140 92q6-16 12 0 7-18 14 0 8-20 15 0 7-17 13 0 8-19 15 0 6-14 11 0z" fill="#FF8A2A"/></g><path d="M114 82h132c-4 26-30 40-66 40s-62-14-66-40z" fill="#2B2F36"/><rect id="mq-grate" x="110" y="78" width="140" height="7" rx="3" fill="#8A93A6"/><path d="M144 118l-14 26M216 118l14 26M180 122v22" stroke="#8A93A6" stroke-width="5" stroke-linecap="round"/>' + patty(140) + patty(180) + patty(220) + '</svg>';
    tickers.push(function(){ scene(html); var n = count(); [].forEach.call(document.querySelectorAll('.mq-patty'), function(p, i){ p.classList.toggle('on', i < n); }); });
    pickers.push(function(opt){ var g = document.getElementById('mq-grate'); if(g) toss(opt, g, '<svg width="40" height="24" viewBox="-20 -12 40 24"><rect x="-18" y="-6" width="36" height="12" rx="6" fill="#6B3A1F"/><path d="M-10-3l6 6M2-3l6 6" stroke="#3B2012" stroke-width="2"/></svg>', 850, 1080); });
    return css;
  };

  /* ---------- start ---------- */
  function start(){
    var style = document.createElement('style'); style.id = 'mq-holiday-css'; document.head.appendChild(style);
    root = document.createElement('div'); root.id = 'mq-holiday'; document.body.appendChild(root);
    style.textContent = base + SCENES[key]();
    function tick(){ tickers.forEach(function(f){ f(); }); }
    tick(); setInterval(tick, 300);
    document.addEventListener('click', function(e){
      var opt = e.target.closest && e.target.closest('#daily-questions-container .opt'); if(!opt) return;
      var was = count();
      setTimeout(function(){ var n = count(); tick(); if(n > was) pickers.forEach(function(f){ f(opt, n); }); }, 120);
    }, true);
    var send = window.mqShare;
    if(send && HI.share) window.mqShare = function(m, btn){ if(/^Marqit \u00b7 /.test(m)) m = HI.share + '\n' + m; return send(m, btn); };
    var seen = false; try{ seen = localStorage.getItem('mq_hello_' + key) === '1'; }catch(e){}
    if(!seen || pv) setTimeout(function(){
      var s = add('<div id="mq-hello"><div class="say"><button type="button" class="x" aria-label="Close">\u00d7</button><b></b><span></span></div><svg viewBox="0 0 100 110" aria-hidden="true"></svg></div>');
      s.querySelector('b').textContent = HI.title; s.querySelector('b').style.color = HI.ink; s.querySelector('span').textContent = HI.text;
      s.querySelector(':scope > svg').outerHTML = HI.art;
      if(HI.send){ var go = document.createElement('button'); go.type = 'button'; go.className = 'go'; go.style.background = HI.ink; go.textContent = HI.send[0]; go.onclick = function(){ if(send) send(HI.send[1], go); }; s.querySelector('.say').appendChild(go); }
      try{ localStorage.setItem('mq_hello_' + key, '1'); }catch(e){}
      var bye = function(){ s.remove(); }; s.querySelector('.x').onclick = bye; setTimeout(bye, HI.send ? 15000 : 9000);
    }, 2500);
  }
  start();
})();
