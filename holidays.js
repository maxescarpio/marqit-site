/* Holiday looks, 2027, all drawn like the Christmas theme at the end of v3.js: something flying across, a light string,
 * a topper on each card, a piece on the logo, soft falling bits, a burst on each pick and one hello character.
 * Each switches itself on for its own day (player's own clock) and off again.
 * Preview: ?hd=valentine | stpatrick | madness | easter | aprilfools | mothers | memorial | fathers
 * No league logos or trademarked event names. Effects ignore taps; the scores strip is never covered. New Year lives in newyear.js. */
(function(){
  if(window.__mqHolidays) return; window.__mqHolidays = true;
  var DAYS = { valentine:[2,14], stpatrick:[3,17], madness:[3,18], easter:[3,28], aprilfools:[4,1], mothers:[5,9], memorial:[5,31], fathers:[6,20] };
  var pv = (location.search.match(/[?&]hd=([a-z]+)(&|$)/) || [])[1];
  if(pv === 'biggame') pv = 'valentine';
  var key = pv && DAYS[pv] ? pv : null;
  if(!key){
    var today = new Date();
    if(today.getFullYear() === 2027) Object.keys(DAYS).forEach(function(k){ if(DAYS[k][0] === today.getMonth() + 1 && DAYS[k][1] === today.getDate()) key = k; });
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
  /* a flapping bird: dove, chick or duck */
  function bird(x, d, body, wing, extra){
    return '<g transform="translate(' + x + ' 8)"><g class="bob" style="animation-delay:' + d + 's">' +
      '<path d="M6 46L-10 38l5 10-9 4 18 2z" fill="' + wing + '"/>' +
      '<path class="g1" style="animation-delay:' + d + 's" d="M20 45C12 30 8 18 10 6c10 6 14 12 16 18 2-6 7-11 14-13-1 14-7 26-16 36z" fill="' + wing + '"/>' +
      '<ellipse cx="22" cy="49" rx="20" ry="10.5" fill="' + body + '"/><circle cx="43" cy="39" r="9" fill="' + body + '"/>' +
      '<path class="g2" style="animation-delay:' + d + 's" d="M18 46C8 52 2 62 2 74c11-3 17-9 20-15 2 5 7 9 13 10 1-10-4-18-12-25z" fill="' + wing + '"/>' +
      '<circle cx="46" cy="37" r="1.7" fill="#1D2026"/><path d="M51 39l9 2-9 4z" fill="#F6802A"/>' + (extra || '') + '</g></g>';
  }
  function team(body, wing, extra, rein){ return '<path d="M94 42Q125 66 165 54T228 55T290 55" stroke="' + rein + '" stroke-width="1.8" fill="none"/>' + bird(132, 0, body, wing, extra) + bird(202, -.17, body, wing, extra) + bird(272, -.34, body, wing, extra); }
  /* a light string: one drawn item every 30px */
  function string(wire, cols, item){
    return '<svg id="mq-hlights" aria-hidden="true" width="100%" height="26"><defs><pattern id="mqhstr" width="120" height="26" patternUnits="userSpaceOnUse">' +
      '<path d="M0 2q15 9 30 0t30 0t30 0t30 0" stroke="' + wire + '" stroke-width="1.6" fill="none"/>' +
      cols.map(function(c, i){ var x = 15 + i * 30; return '<g class="lb l' + i + '"><circle cx="' + x + '" cy="14" r="10" fill="' + c + '" opacity=".2"/><path d="M' + x + ' 5v4" stroke="' + wire + '" stroke-width="1.6"/>' + item(x, c) + '</g>'; }).join('') +
      '</pattern></defs><rect width="100%" height="26" fill="url(#mqhstr)"/></svg>';
  }
  function egg(x, y, k, c){ return '<g transform="translate(' + x + ' ' + y + ') scale(' + k + ')"><path fill="' + c + '" d="M0-8C5-8 8 0 8 3c0 5-4 8-8 8s-8-3-8-8c0-3 3-11 8-11z"/><path d="M-7 2l3.5-3 3.5 3 3.5-3 3.5 3" stroke="#fff" stroke-width="1.8" fill="none"/></g>'; }
  function ball(x, y, r){ return '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="#E87722"/><path d="M' + (x - r) + ' ' + y + 'h' + 2 * r + 'M' + x + ' ' + (y - r) + 'v' + 2 * r + 'M' + (x - r * .7) + ' ' + (y - r * .7) + 'q' + r * .7 + ' ' + r * .7 + ' 0 ' + r * 1.4 + 'M' + (x + r * .7) + ' ' + (y - r * .7) + 'q-' + r * .7 + ' ' + r * .7 + ' 0 ' + r * 1.4 + '" stroke="#5A2A0C" stroke-width="' + r * .11 + '" fill="none"/>'; }
  function bloom(x, y, r, c){ var s = ''; for(var i = 0; i < 6; i++){ var a = i * 1.047; s += '<circle cx="' + (x + Math.cos(a) * r).toFixed(1) + '" cy="' + (y + Math.sin(a) * r).toFixed(1) + '" r="' + (r * .8).toFixed(1) + '" fill="' + c + '"/>'; } return s + '<circle cx="' + x + '" cy="' + y + '" r="' + (r * .7).toFixed(1) + '" fill="#FFD45E"/>'; }
  function flag(x, y, w, h){ var s = '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" fill="#fff"/>'; for(var i = 0; i < 7; i += 2) s += '<rect x="' + x + '" y="' + (y + i * h / 7) + '" width="' + w + '" height="' + h / 7 + '" fill="#B22234"/>'; return s + '<rect x="' + x + '" y="' + y + '" width="' + w * .45 + '" height="' + h * 4 / 7 + '" fill="#3C3B6E"/>'; }
  function poppy(x, y, r){ var s = ''; [[-1,0],[1,0],[0,-1],[0,1]].forEach(function(p){ s += '<circle cx="' + (x + p[0] * r * .7) + '" cy="' + (y + p[1] * r * .7) + '" r="' + r + '" fill="#C8102E"/>'; }); return s + '<circle cx="' + x + '" cy="' + y + '" r="' + r * .6 + '" fill="#1D2026"/>'; }
  function banner(x, w, fill, ink, words){ return '<path d="M' + x + ' 30h' + w + 'l-10 15 10 15H' + x + 'z" fill="' + fill + '"/><text x="' + (x + w / 2) + '" y="51" text-anchor="middle" fill="' + ink + '" font-family="Barlow,sans-serif" font-weight="800" font-size="16" textLength="' + (w - 34) + '" lengthAdjust="spacingAndGlyphs">' + words + '</text>'; }

  function theme(k){
    if(k === 'valentine'){
    function dove(x, d){
      return '<g transform="translate(' + x + ' 8)"><g class="bob" style="animation-delay:' + d + 's">' +
        '<path d="M6 46L-10 38l5 10-9 4 18 2z" fill="#E4EAF4"/>' +
        '<path class="g1" style="animation-delay:' + d + 's" d="M20 45C12 30 8 18 10 6c10 6 14 12 16 18 2-6 7-11 14-13-1 14-7 26-16 36z" fill="#E4EAF4"/>' +
        '<ellipse cx="22" cy="49" rx="20" ry="10.500" fill="#fff"/><circle cx="43" cy="39" r="9" fill="#fff"/>' +
        '<path class="g2" style="animation-delay:' + d + 's" d="M18 46C8 52 2 62 2 74c11-3 17-9 20-15 2 5 7 9 13 10 1-10-4-18-12-25z" fill="#E4EAF4"/>' +
        '<circle cx="46" cy="37" r="1.700" fill="#1D2026"/><path d="M51 39l9 2-9 4z" fill="#F6A445"/>' +
        '<path d="M36 46q7 5 14-1" stroke="#D62F55" stroke-width="3" fill="none"/>' + heart(43, 47, .55, '#FF4D6D') + '</g></g>';
    }
    var FLY = '<svg id="mq-hfly" viewBox="-34 0 374 90" aria-hidden="true">' +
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
    var PIN = '<svg id="mq-hpin" viewBox="0 0 50 38" aria-hidden="true"><path d="M2 31L14 24M36 13L48 6" stroke="#E6C79C" stroke-width="2.600" stroke-linecap="round"/>' +
      '<path d="M2 31l1-8M2 31l8 1M6 28.500l1-7M6 28.500l7 1" stroke="#fff" stroke-width="2" stroke-linecap="round"/><path d="M50 5L40 6l6 8z" fill="#F6C445"/>' +
      heart(25, 8, 1.55, '#FF4D6D') + '<path d="M16 13q1-5 6-4" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round" opacity=".8"/></svg>';
    var BEAR = '<svg viewBox="0 0 100 110" aria-hidden="true"><g fill="#B0744A"><circle cx="27" cy="22" r="13"/><circle cx="73" cy="22" r="13"/><path d="M16 110c0-30 14-44 34-44s34 14 34 44z"/><circle cx="50" cy="44" r="30"/></g>' +
      '<g fill="#E2B98F"><circle cx="27" cy="22" r="6.500"/><circle cx="73" cy="22" r="6.500"/><ellipse cx="50" cy="55" rx="15" ry="11"/></g>' +
      '<circle cx="39" cy="40" r="3.400" fill="#1D2026"/><circle cx="61" cy="40" r="3.400" fill="#1D2026"/><ellipse cx="50" cy="50" rx="5" ry="3.600" fill="#3B2418"/><path d="M43 58q7 6 14 0" stroke="#3B2418" stroke-width="1.800" fill="none" stroke-linecap="round"/>' +
      heart(50, 76, 2.5, '#E0335E') + '<g fill="#8A5434"><circle cx="27" cy="92" r="9"/><circle cx="73" cy="92" r="9"/></g></svg>';
      return { fly: FLY, pin: PIN, hi: BEAR, lights: string('#7A3B52', ['#FF4D6D','#FF8FB1','#FFFFFF','#E0335E'], function(x, c){ return heart(x, 10, .72, c); }),
        top: '#FF8FB1', bits: HEART, tones: ['rgba(255,143,177,.75)','rgba(255,77,109,.7)','rgba(255,255,255,.6)'], pop: '\u2665', popC: '#FF4D6D', ink: '#D62F55',
        title: 'Happy Valentine\u2019s Day!', text: 'Make your three calls today.', share: '\uD83D\uDC98 My Valentine calls', send: ['Send to my crush', 'Happy Valentine\u2019s Day. I made my three picks, your turn:\nplaymarqit.com'] };
    }
    if(k === 'stpatrick') return {
      fly: svgFly(['#FF5A52','#FF9F2E','#FFD45E','#3DDC84','#4A90D9','#9B6BD6'].map(function(c, i){ return '<path d="M-30 ' + (36 + i * 6) + 'q60 -12 120 0t120 0t50 0" stroke="' + c + '" stroke-width="6" fill="none" stroke-linecap="round" opacity=".92"/>'; }).join('') +
        '<g class="bob"><circle cx="274" cy="24" r="11" fill="#F2C6A5"/><path d="M263 26q11 20 22 0-5 5-11 2-6 3-11-2z" fill="#D9641E"/><circle cx="270" cy="22" r="1.5" fill="#1D2026"/><circle cx="279" cy="22" r="1.5" fill="#1D2026"/><path d="M262 16h24v-4h-4V0h-16v12h-4z" fill="#1F8A4C"/><path d="M266 9h16v3h-16z" fill="#1D2026"/><rect x="271" y="8" width="6" height="5" fill="#F6C445"/>' +
        '<path d="M262 40q-14 2-20-8" stroke="#1F8A4C" stroke-width="6" fill="none" stroke-linecap="round"/><g fill="#FFD45E" stroke="#C9971B"><circle cx="262" cy="38" r="7"/><circle cx="276" cy="35" r="8"/><circle cx="290" cy="39" r="7"/></g>' +
        '<path d="M250 42h52c4 26-8 40-26 40s-30-14-26-40z" fill="#2B2F36"/><rect x="246" y="38" width="60" height="8" rx="4" fill="#3A3F49"/><path d="M264 52q-6 12 2 22" stroke="#fff" stroke-width="3" fill="none" opacity=".35" stroke-linecap="round"/>' + shape(276, 52, 1, '#3DDC84', CLOVER) + '</g>'),
      pin: svgPin('<path d="M6 30h38v5H6z" fill="#146B39"/><path d="M13 30V6h24v24z" fill="#1F8A4C"/><path d="M13 21h24v6H13z" fill="#1D2026"/><rect x="21" y="20" width="8" height="8" fill="none" stroke="#F6C445" stroke-width="2"/>' + shape(34, 4, .7, '#3DDC84', CLOVER)),
      hi: svgHi('<path d="M16 110c0-24 14-36 34-36s34 12 34 36z" fill="#1F8A4C"/><circle cx="50" cy="52" r="23" fill="#F2C6A5"/><path d="M26 54c0 28 12 36 24 36s24-8 24-36c-6 10-14 9-24 4-10 5-18 6-24-4z" fill="#D9641E"/>' + eyes(48) + '<circle cx="50" cy="55" r="4.5" fill="#E58F7B"/><path d="M20 34h60v-6H70V4H30v24H20z" fill="#1F8A4C"/><path d="M30 20h40v7H30z" fill="#1D2026"/><rect x="44" y="18" width="12" height="11" fill="none" stroke="#F6C445" stroke-width="3"/>' + shape(50, 84, 1.1, '#3DDC84', CLOVER)),
      lights: string('#2F5A3A', ['#3DDC84','#FFD45E','#7CF0A8','#FFFFFF'], function(x, c){ return shape(x, 8, .8, c, CLOVER); }),
      top: '#F6C445', bits: CLOVER, tones: ['rgba(61,220,132,.7)','rgba(124,240,168,.55)','rgba(255,212,94,.7)'], pop: '\u2618', popC: '#3DDC84', ink: '#1F8A4C',
      title: 'Happy St. Patrick\u2019s Day!', text: 'Feeling lucky? Make your three.', share: '\u2618\uFE0F My lucky calls' };
    if(k === 'madness') return {
      fly: svgFly(trail(DOT, ['#FF8A2A','#FFB066','#E87722']) + '<g class="bob">' + banner(16, 170, '#FFFFFF', '#B5501A', 'TIP-OFF TIME') + '<path d="M186 45h36" stroke="#E6C79C" stroke-width="1.8"/>' +
        '<path d="M226 30l-10-16 24 8zM226 60l-10 16 24-8z" fill="#C4332F"/>' + ball(270, 45, 34).replace(/r="34"/, 'r="34"') + '<rect x="258" y="80" width="24" height="9" rx="4" fill="#2B2F36"/></g>'),
      pin: svgPin(ball(25, 19, 15)),
      hi: svgHi('<path d="M16 110c0-26 14-40 34-40s34 14 34 40z" fill="#fff"/><path d="M28 77v33M39 72v38M61 72v38M72 77v33" stroke="#1D2026" stroke-width="5"/><circle cx="50" cy="46" r="24" fill="#C98F6B"/><path d="M26 40c2-30 46-30 48 0-14-8-34-8-48 0z" fill="#1D2026"/>' + eyes(46) + '<path d="M42 60q8 5 16 0" stroke="#5A2A1A" stroke-width="2" fill="none"/><rect x="52" y="60" width="16" height="9" rx="4" fill="#C9D0DA"/><path d="M34 70q16 24 32 0" stroke="#F6C445" stroke-width="2" fill="none"/>' + ball(84, 94, 13)),
      lights: string('#6B4A32', ['#FF8A2A','#FFFFFF','#FF8A2A','#FFD45E'], function(x, c){ return ball(x, 15, 7); }),
      top: '#FF8A2A', bits: DOT, tones: ['rgba(255,138,42,.6)','rgba(232,119,34,.45)','rgba(255,255,255,.4)'], pop: '\u25CF', popC: '#FF8A2A', ink: '#C2581A',
      title: 'It\u2019s tournament time!', text: 'Three calls. No busted brackets yet.', share: '\uD83C\uDFC0 My tournament calls' };
    if(k === 'easter'){
      var bunny = '<g fill="#fff"><ellipse cx="58" cy="10" rx="4.5" ry="13" transform="rotate(-10 58 10)"/><ellipse cx="72" cy="10" rx="4.5" ry="13" transform="rotate(12 72 10)"/><circle cx="65" cy="30" r="12"/><path d="M50 58c0-16 6-22 15-22s15 8 15 22z"/></g><g fill="#F7A8C9"><ellipse cx="58" cy="10" rx="2" ry="9" transform="rotate(-10 58 10)"/><ellipse cx="72" cy="10" rx="2" ry="9" transform="rotate(12 72 10)"/><circle cx="70" cy="32" r="2.5"/></g><circle cx="68" cy="27" r="1.6" fill="#1D2026"/>';
      return {
        fly: svgFly(trail(PETAL, ['#F7A8C9','#9ED9F5','#FFE08A']) + '<g class="bob">' + egg(26, 40, 1.3, '#9ED9F5') + egg(40, 36, 1.5, '#FFE08A') + bunny + '<path d="M14 44h78c0 20-16 33-39 33S14 64 14 44z" fill="#C9B1FF"/><path d="M15 52l10 8 11-8 11 8 11-8 11 8 11-8 10 7" stroke="#fff" stroke-width="3" fill="none"/><rect x="12" y="41" width="82" height="7" rx="3.5" fill="#8E72D6"/><circle cx="30" cy="80" r="8" fill="#F7A8C9"/><circle cx="74" cy="80" r="8" fill="#F7A8C9"/><circle cx="30" cy="80" r="3" fill="#fff"/><circle cx="74" cy="80" r="3" fill="#fff"/></g>' + team('#FFE08A', '#F6C445', '<path d="M40 30q3-7 6 0" stroke="#F6C445" stroke-width="2" fill="none"/>', '#F7A8C9')),
        pin: svgPin('<g fill="#fff" stroke="#E7E0EA"><ellipse cx="17" cy="19" rx="7" ry="18" transform="rotate(-14 17 19)"/><ellipse cx="33" cy="19" rx="7" ry="18" transform="rotate(14 33 19)"/></g><g fill="#F7A8C9"><ellipse cx="17" cy="19" rx="3" ry="12" transform="rotate(-14 17 19)"/><ellipse cx="33" cy="19" rx="3" ry="12" transform="rotate(14 33 19)"/></g>'),
        hi: svgHi('<g fill="#fff"><ellipse cx="36" cy="22" rx="10" ry="24" transform="rotate(-10 36 22)"/><ellipse cx="64" cy="22" rx="10" ry="24" transform="rotate(10 64 22)"/><circle cx="50" cy="56" r="26"/><path d="M22 110c0-22 12-32 28-32s28 10 28 32z"/></g><g fill="#F7A8C9"><ellipse cx="36" cy="22" rx="4" ry="16" transform="rotate(-10 36 22)"/><ellipse cx="64" cy="22" rx="4" ry="16" transform="rotate(10 64 22)"/><ellipse cx="50" cy="62" rx="5" ry="3.5"/></g>' + eyes(52) + '<path d="M44 70q6 5 12 0" stroke="#7A5A6A" stroke-width="2" fill="none"/>' + egg(34, 92, 1.1, '#9ED9F5') + egg(52, 96, 1.2, '#FFE08A') + egg(70, 92, 1.1, '#C9B1FF') + '<path d="M22 98h56l-6 12H28z" fill="#B0744A"/>'),
        lights: string('#5C7A4A', ['#F7A8C9','#9ED9F5','#FFE08A','#C9B1FF'], function(x, c){ return egg(x, 15, .85, c); }),
        top: '#7BC96F', grass: 1, bits: PETAL, tones: ['rgba(247,168,201,.75)','rgba(158,217,245,.65)','rgba(255,255,255,.55)'], pop: '\u273F', popC: '#F7A8C9', ink: '#8E5BB5',
        title: 'Happy Easter!', text: 'Find the 5 hidden eggs along the edges.', share: '\uD83D\uDC23 My Easter calls', eggs: 5 };
    }
    if(k === 'aprilfools') return {
      fly: svgFly(trail(DOT, ['#C58BFF','#7CC4FF','#FFD45E']) + '<g class="bob"><circle cx="54" cy="28" r="12" fill="#F2C6A5"/><path d="M42 24C30 20 26 8 30 2c8 4 14 10 18 14C50 4 54 0 56 0s8 6 8 16c4-6 12-12 20-12 2 10-6 18-18 20z" fill="#7B3FC4"/><g fill="#FFD45E"><circle cx="30" cy="3" r="3.5"/><circle cx="56" cy="1" r="3.5"/><circle cx="84" cy="5" r="3.5"/></g><circle cx="50" cy="27" r="1.5" fill="#1D2026"/><circle cx="59" cy="27" r="1.5" fill="#1D2026"/><circle cx="55" cy="32" r="3" fill="#FF4B45"/><path d="M48 36q6 5 13 0" stroke="#7A3A2A" stroke-width="1.5" fill="none"/>' +
        '<path d="M14 46h82c0 20-12 30-30 30H44c-18 0-30-10-30-30z" fill="#F4F8FF"/><rect x="10" y="42" width="90" height="8" rx="4" fill="#fff" stroke="#C9D0DA"/><g fill="#fff" stroke="#C9D0DA"><circle cx="26" cy="40" r="6"/><circle cx="36" cy="38" r="8"/><circle cx="76" cy="39" r="7"/><circle cx="86" cy="41" r="5"/></g><path d="M30 76l-6 10M80 76l6 10" stroke="#F6C445" stroke-width="5" stroke-linecap="round"/></g>' + team('#FFD45E', '#F2B92E', '', '#C58BFF')),
      pin: svgPin('<path d="M10 34C2 28 0 14 5 8c8 4 13 10 16 16C21 12 24 4 27 3s8 8 8 20c3-6 8-13 14-13 2 10-4 20-10 24z" fill="#7B3FC4"/><rect x="9" y="30" width="32" height="6" rx="3" fill="#F6C445"/><g fill="#FFD45E"><circle cx="5" cy="8" r="4"/><circle cx="27" cy="4" r="4"/><circle cx="47" cy="11" r="3.5"/></g>'),
      hi: svgHi('<path d="M16 110c0-24 14-36 34-36s34 12 34 36z" fill="#7B3FC4"/><path d="M28 80l11 12 11-12 11 12 11-12" stroke="#FFD45E" stroke-width="5" fill="none"/><circle cx="50" cy="54" r="24" fill="#F2C6A5"/><path d="M26 48C8 42 4 24 10 14c12 6 22 14 28 22C40 16 46 6 50 6s12 12 12 30c8-10 18-18 28-22 4 12-2 28-16 34-14-8-34-8-48 0z" fill="#3DB6C9"/><g fill="#FFD45E"><circle cx="10" cy="14" r="5"/><circle cx="50" cy="7" r="5"/><circle cx="90" cy="14" r="5"/></g>' + eyes(52) + '<circle cx="50" cy="60" r="6" fill="#FF4B45"/><path d="M38 68q12 12 24 0" stroke="#7A3A2A" stroke-width="2.5" fill="none"/>'),
      lights: string('#54406B', ['#C58BFF','#FFD45E','#7CC4FF','#FF5A52'], function(x, c){ return '<path d="M' + (x - 8) + ' 9h16l-8 16z" fill="' + c + '"/>'; }),
      top: '#C58BFF', bits: BIT, tones: ['rgba(197,139,255,.7)','rgba(255,212,94,.7)','rgba(124,196,255,.7)'], pop: '\u2605', popC: '#FFD45E', ink: '#6B2FB0',
      title: 'Nothing weird here', text: 'Totally normal day. Make your three.', share: '\uD83E\uDD21 My calls (no fooling)', prank: 1 };
    if(k === 'mothers'){
      function fly1(x, y, d, c){ return '<g transform="translate(' + x + ' ' + y + ')"><g class="bob" style="animation-delay:' + d + 's"><g class="g1" style="animation-delay:' + d + 's" fill="' + c + '"><ellipse cx="-11" cy="-9" rx="12" ry="11" transform="rotate(-25 -11 -9)"/><ellipse cx="11" cy="-9" rx="12" ry="11" transform="rotate(25 11 -9)"/><ellipse cx="-8" cy="9" rx="8" ry="7"/><ellipse cx="8" cy="9" rx="8" ry="7"/></g><g class="g2" style="animation-delay:' + d + 's" fill="' + c + '"><ellipse cx="-6" cy="-9" rx="6" ry="11" transform="rotate(-18 -6 -9)"/><ellipse cx="6" cy="-9" rx="6" ry="11" transform="rotate(18 6 -9)"/><ellipse cx="-4" cy="9" rx="4" ry="7"/><ellipse cx="4" cy="9" rx="4" ry="7"/></g><ellipse cx="0" cy="0" rx="2.5" ry="13" fill="#4A2A3A"/><path d="M0-12l-5-7M0-12l5-7" stroke="#4A2A3A" stroke-width="1.5"/></g></g>'; }
      var posy = '<path d="M40 40L58 66M58 30v36M76 40L58 66M46 32l12 34M70 30L58 66" stroke="#3E8E5A" stroke-width="3" fill="none"/>' + bloom(38, 38, 7, '#FF8FB1') + bloom(52, 26, 8, '#FF5A7A') + bloom(68, 25, 7, '#FFFFFF') + bloom(80, 38, 7, '#C9A1FF') + bloom(58, 42, 8, '#FF9EBB') + '<path d="M40 52h36L64 82H52z" fill="#F4E3C8"/><path d="M46 62h24" stroke="#D6457A" stroke-width="5"/><path d="M58 62l-9-6v12zM58 62l9-6v12z" fill="#D6457A"/>';
      return {
        fly: svgFly(trail(PETAL, ['#FF8FB1','#FFC2D4','#C9A1FF']) + '<g class="bob">' + posy + '</g><path d="M80 52Q120 70 160 48T226 46T292 42" stroke="#FF8FB1" stroke-width="1.8" fill="none"/>' + fly1(162, 46, 0, '#FF8FB1') + fly1(230, 44, -.2, '#C9A1FF') + fly1(298, 42, -.4, '#FFD45E')),
        pin: svgPin(bloom(25, 19, 9, '#FF8FB1')),
        hi: svgHi('<path d="M50 60L32 96M50 60v36M50 60l18 36M36 46l14 50M66 46L50 96" stroke="#3E8E5A" stroke-width="3.5" fill="none"/>' + bloom(28, 44, 11, '#FF8FB1') + bloom(72, 44, 11, '#C9A1FF') + bloom(50, 24, 13, '#FF5A7A') + bloom(36, 66, 10, '#FFFFFF') + bloom(65, 66, 10, '#FF9EBB') + bloom(50, 48, 11, '#FFC2D4') + '<path d="M28 80h44l-10 30H38z" fill="#F4E3C8"/><path d="M50 92l-13-9v18zM50 92l13-9v18z" fill="#D6457A"/>'),
        lights: string('#4F7A52', ['#FF8FB1','#C9A1FF','#FFFFFF','#FF5A7A'], function(x, c){ return bloom(x, 15, 4.6, c); }),
        top: '#FF9EBB', bits: PETAL, tones: ['rgba(255,143,177,.75)','rgba(201,161,255,.65)','rgba(255,255,255,.55)'], pop: '\u273F', popC: '#FF8FB1', ink: '#B43A6C',
        title: 'Happy Mother\u2019s Day!', text: 'Make your three, then send Mom some love.', share: '\uD83D\uDC90 My Mother\u2019s Day calls', send: ['Send Mom a card', 'Happy Mother\u2019s Day, Mom. Make your three picks with me:\nplaymarqit.com'] };
    }
    if(k === 'memorial') return {
      fly: '', quiet: 1, pin: svgPin('<path d="M10 4v32" stroke="#C9D0DA" stroke-width="3" stroke-linecap="round"/>' + flag(12, 5, 32, 21)),
      hi: svgHi(poppy(50, 40, 17) + '<path d="M50 62v46" stroke="#3E8E5A" stroke-width="5"/><path d="M50 92q-22-2-26-18 20-2 26 14z" fill="#3E8E5A"/>'),
      lights: string('#8A93A6', ['#B22234','#FFFFFF','#3C5AA8','#FFFFFF'], function(x, c){ return '<path d="M' + (x - 11) + ' 9h22a11 13 0 0 1-22 0z" fill="' + c + '"/>'; }),
      top: '#B22234', bits: null, tones: [], pop: '', popC: '#fff', ink: '#14213D',
      title: 'Memorial Day', text: 'Honoring those who gave their lives in service.' };
    return {
      fly: svgFly('<g class="bob">' + banner(0, 214, '#FFB347', '#3A1D0C', 'HAPPY FATHER\u2019S DAY') + '<path d="M214 45h34" stroke="#E6C79C" stroke-width="1.8"/>' +
        '<path d="M248 46l-8-22h16l12 18z" fill="#A82622"/><ellipse cx="288" cy="48" rx="42" ry="14" fill="#D0342F"/><circle cx="286" cy="32" r="8" fill="#F2C6A5"/><path d="M278 30q8-12 17-2z" fill="#6B4A32"/><path d="M282 36q4 3 8 0" stroke="#4A2A1A" stroke-width="2.5" fill="none"/><path d="M272 40h30" stroke="#7CC4FF" stroke-width="3"/><path d="M276 52h26l-12 22h-14z" fill="#F6C445"/><circle cx="286" cy="66" r="6" fill="#2B2F36"/><g class="g1"><ellipse cx="332" cy="48" rx="3" ry="22" fill="#E8EEF5"/></g><g class="g2"><ellipse cx="332" cy="48" rx="3" ry="9" fill="#E8EEF5"/></g><circle cx="330" cy="48" r="4" fill="#2B2F36"/></g>'),
      pin: svgPin('<path d="M13 34V22C4 22 4 8 15 10c2-10 18-10 20 0 11-2 11 12 2 12v12z" fill="#fff"/><path d="M13 29h24" stroke="#C9D0DA" stroke-width="2"/>'),
      hi: svgHi('<path d="M16 110c0-26 14-38 34-38s34 12 34 38z" fill="#4A6FA5"/><path d="M32 82h36v28H32z" fill="#D0342F"/><circle cx="50" cy="48" r="25" fill="#C98F6B"/><path d="M26 34c6-28 44-24 48 2-12-10-32-10-48-2z" fill="#3B2418"/>' + eyes(46) + '<path d="M50 56c-6-4-16 0-18 7 8 3 14 0 18-3 4 3 10 6 18 3-2-7-12-11-18-7z" fill="#3B2418"/><path d="M43 68q7 4 14 0" stroke="#5A2A1A" stroke-width="2" fill="none"/><rect x="84" y="62" width="4" height="30" fill="#C9D0DA"/><path d="M78 50h16v12c0 6-16 6-16 0z" fill="#8A93A6"/>'),
      lights: string('#6B4A32', ['#FFB347','#7CC4FF','#FF5A36','#FFFFFF'], function(x, c){ return '<path d="M' + (x - 8) + ' 9h16l-8 16z" fill="' + c + '"/>'; }),
      top: '#FFB347', bits: DOT, tones: ['rgba(255,179,71,.6)','rgba(255,90,54,.5)','rgba(255,255,255,.3)'], pop: '\u2605', popC: '#FFB347', ink: '#B4501E',
      title: 'Happy Father\u2019s Day!', text: 'Picks are on the grill.', share: '\uD83C\uDF54 My Father\u2019s Day calls', send: ['Send Dad a card', 'Happy Father\u2019s Day, Dad. Bet you can\u2019t out-pick me:\nplaymarqit.com'] };
  }

  function start(T, preview){
    var root = document.createElement('div'); root.id = 'mq-hd';
    var css = document.createElement('style'); css.id = 'mq-hd-css';
    css.textContent =
      '#mq-hd canvas{position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:9000}' +
      '#mq-hfly{position:fixed;left:0;top:17vh;width:400px;overflow:visible;pointer-events:none;z-index:9001;transform:translateX(-440px);animation:mqhfly 22s linear 1.5s infinite;filter:drop-shadow(0 6px 10px rgba(0,0,0,.45))}' +
      '#mq-hfly .g1{animation:mqhg .5s steps(1) infinite}#mq-hfly .g2{animation:mqhg2 .5s steps(1) infinite}@keyframes mqhg{0%{opacity:1}50%{opacity:0}}@keyframes mqhg2{0%{opacity:0}50%{opacity:1}}' +
      '#mq-hfly .bob{animation:mqhbob 1s ease-in-out infinite}@keyframes mqhbob{50%{transform:translateY(-4px)}}#mq-hfly .sp{animation:mqhsp 1.2s ease-in-out infinite}@keyframes mqhsp{50%{opacity:.15}}' +
      '#mq-hlights{position:fixed;left:0;right:0;top:0;pointer-events:none;z-index:8999}#mq-hlights .lb{animation:mqhsp 1.8s ease-in-out infinite}#mq-hlights .l1,#mq-hlights .l3{animation-delay:-.9s}' +
      '#daily-questions-container .predict-card{position:relative}#daily-questions-container .predict-card::after{content:"";position:absolute;left:10px;right:10px;top:-3px;height:15px;pointer-events:none;background:url("data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="80" height="15"><path fill="' + T.top + '" d="' + (T.grass ? 'M0 0h80v5l-4 9-4-8-4 6-4-7-4 9-4-8-4 5-4-6-4 8-4-7-4 6-4-7-4 9-4-8-4 6-4-7-4 8-4-7-4 5z' : 'M0 0h80v4c-6 0-5 8-10 8s-4-7-10-7-5 5-11 5-4-4-9-4-4 9-10 9-4-9-10-9-5 6-11 6-3-5-8-5S6 9 3 8 1 4 0 4z') + '"/></svg>') + '") repeat-x}' +
      '.mq-hpop{position:fixed;pointer-events:none;z-index:9003;font-size:17px;color:' + T.popC + ';animation:mqhpop .75s ease-out forwards}@keyframes mqhpop{to{transform:translate(var(--dx),var(--dy)) scale(1.3);opacity:0}}' +
      '@keyframes mqhfly{0%{transform:translate(-440px,36px) rotate(-3deg)}22%{transform:translate(35vw,-18px) rotate(-1deg)}45%{transform:translate(108vw,4px) rotate(2deg)}100%{transform:translate(108vw,4px)}}' +
      '#mq-hhi{position:fixed;right:12px;bottom:calc(env(safe-area-inset-bottom,0px) + 96px);z-index:9002;display:flex;align-items:flex-end;gap:8px;animation:mqhup .6s ease-out both}' +
      '@keyframes mqhup{from{transform:translateY(160%);opacity:0}to{transform:none;opacity:1}}' +
      '#mq-hhi .say{background:#fff;color:#1D2026;border-radius:14px;padding:10px 34px 10px 14px;font:700 15px/1.3 Barlow,sans-serif;position:relative;margin-bottom:30px;box-shadow:0 8px 24px rgba(0,0,0,.45)}' +
      '#mq-hhi .say b{display:block;font:800 22px/1.1 "Big Shoulders Display",sans-serif;text-transform:uppercase;color:' + T.ink + '}' +
      '#mq-hhi button{position:absolute;top:2px;right:4px;border:0;background:none;color:#6b7280;font-size:20px;line-height:1;padding:6px;cursor:pointer}' +
      '#mq-hhi svg{width:96px;flex:none}' +
      'nav #nav-home-link{overflow:visible}#mq-hpin{position:absolute;width:34px;pointer-events:none;transform:rotate(-14deg)}' +
      '@media (max-width:899px){#mq-hfly{width:270px}#mq-hpin{width:29px}#mq-hlights{width:154vw;max-width:none !important;transform:scale(.65);transform-origin:0 0}}' +
      (T.prank ? 'img.logo{transform:rotate(180deg)}.mq-hd-dodge{animation:mqhddodge .5s ease}@keyframes mqhddodge{30%{transform:translateX(14px) rotate(5deg)}65%{transform:translateX(-12px) rotate(-4deg)}}' : '') +
      '.mq-hd-egg{position:fixed;z-index:8999;width:32px;height:40px;border:0;padding:0;background:none;cursor:pointer}' +
      '#mq-hhi .go{display:block;position:static;margin-top:8px;border-radius:9px;background:' + T.ink + ';color:#fff;font:800 14px Barlow,sans-serif;padding:9px 14px}' +
      '@media (prefers-reduced-motion:reduce){#mq-hd canvas,#mq-hfly,.mq-hpop{display:none}#mq-hlights .lb{animation:none}#mq-hhi{animation:none}}';
    document.head.appendChild(css); document.body.appendChild(root);
    var cv = document.createElement('canvas'); root.appendChild(cv);
    var g = cv.getContext('2d'), bits = [], W = 0, Ht = 0, last = 0, path = T.bits ? new Path2D(T.bits) : null;
    function size(){ W = cv.width = innerWidth; Ht = cv.height = innerHeight; var n = !path ? 0 : (W < 700 ? 24 : 48); bits = [];
      for(var i = 0; i < n; i++) bits.push({ x: Math.random() * W, y: Math.random() * Ht, k: .25 + Math.random() * .3, v: 18 + Math.random() * 30, p: Math.random() * 6, c: T.tones[i % 3] }); }
    function draw(t){
      var dt = Math.min((t - last) / 1000 || 0, .05); last = t;
      g.clearRect(0, 0, W, Ht);
      bits.forEach(function(f){ f.y += f.v * dt; f.p += dt; f.x += Math.sin(f.p) * 12 * dt; if(f.y > Ht + 8){ f.y = -10; f.x = Math.random() * W; } g.save(); g.translate(f.x, f.y); g.scale(f.k, f.k); g.fillStyle = f.c; g.fill(path); g.restore(); });
      requestAnimationFrame(draw);
    }
    size(); addEventListener('resize', size); requestAnimationFrame(draw);
    root.insertAdjacentHTML('beforeend', T.fly + T.lights);
    /* the heart string hangs just under the scores strip, never over it */
    var hang = function(){ var l = document.getElementById('mq-hlights'), st = document.getElementById('sched-today'); if(!l) return; l.style.visibility = st && st.offsetHeight ? '' : 'hidden'; if(st) l.style.top = Math.max(0, Math.round(st.getBoundingClientRect().bottom)) + 'px'; };
    hang(); addEventListener('scroll', hang, { passive: true }); addEventListener('resize', hang); setInterval(hang, 250);
    document.addEventListener('click', function(e){
      var opt = e.target.closest && e.target.closest('#daily-questions-container .opt');
      if(!opt || !T.pop) return;
      /* April 1: the button wiggles after the tap, so the pick itself is never affected */
      if(T.prank){ opt.classList.remove('mq-hd-dodge'); void opt.offsetWidth; opt.classList.add('mq-hd-dodge'); }
      for(var i = 0; i < 12; i++){
        var p = document.createElement('span'), a = i / 12 * 6.283, r = 36 + Math.random() * 34;
        p.className = 'mq-hpop'; p.textContent = T.pop; p.style.left = e.clientX + 'px'; p.style.top = e.clientY + 'px';
        p.style.setProperty('--dx', Math.cos(a) * r + 'px'); p.style.setProperty('--dy', Math.sin(a) * r + 'px');
        root.appendChild(p); setTimeout(p.remove.bind(p), 800);
      }
    }, true);
    var send = window.mqShare;
    if(send && T.share) window.mqShare = function(m, btn){ if(/^Marqit \u00b7 /.test(m)) m = T.share + '\n' + m; return send(m, btn); };
    var home = document.getElementById('nav-home-link'), logo = home && home.querySelector('img');
    if(logo){
      logo.insertAdjacentHTML('afterend', T.pin);
      var sit = function(){ var h = document.getElementById('mq-hpin'); if(h){ h.style.left = (logo.offsetLeft - 16) + 'px'; h.style.top = (logo.offsetTop - 14) + 'px'; } };
      sit(); addEventListener('resize', sit); addEventListener('load', sit); setTimeout(sit, 1500); setTimeout(sit, 4000);
    }
    var seen = false; try{ seen = localStorage.getItem('mq_hd_' + key + '_2027') === '1'; }catch(e){}
    if(!seen || preview) setTimeout(function(){
      var s = document.createElement('div'); s.id = 'mq-hhi';
      s.innerHTML = '<div class="say"><button type="button" class="x" aria-label="Close">\u00d7</button><b></b><span></span></div>' + T.hi;
      s.querySelector('b').textContent = T.title; s.querySelector('span').textContent = T.text;
      if(T.send){ var go = document.createElement('button'); go.type = 'button'; go.className = 'go'; go.textContent = T.send[0]; go.onclick = function(){ if(send) send(T.send[1], go); }; s.querySelector('.say').appendChild(go); }
      root.appendChild(s);
      try{ localStorage.setItem('mq_hd_' + key + '_2027', '1'); }catch(e){}
      var bye = function(){ s.remove(); };
      s.querySelector('.x').onclick = bye; setTimeout(bye, T.send ? 15000 : 9000);
    }, 2500);
    /* Easter: five eggs hidden along the edges */
    if(T.eggs){
      var found = 0, spots = [['left',36],['right',47],['left',59],['right',69],['left',80]], cols = ['#F7A8C9','#9ED9F5','#FFE08A','#B8E6A8','#C9B1FF'];
      spots.forEach(function(sp, i){
        var b = document.createElement('button'); b.type = 'button'; b.className = 'mq-hd-egg'; b.setAttribute('aria-label', 'Hidden egg');
        b.innerHTML = '<svg viewBox="-10 -10 20 23" width="28" height="34">' + egg(0, 0, 1, cols[i]) + '</svg>'; b.style[sp[0]] = '0'; b.style.top = sp[1] + '%';
        b.onclick = function(){ b.remove(); found++; var msg = document.createElement('div'); msg.id = 'mq-hhi'; msg.innerHTML = '<div class="say"><b></b></div>'; msg.querySelector('b').textContent = found === 5 ? 'You found all 5!' : found + ' of 5 eggs'; root.appendChild(msg); setTimeout(function(){ msg.remove(); }, 1600); };
        root.appendChild(b);
      });
    }
  }

  start(theme(key), !!pv);
})();
