/* Marqit: features shared by the website and the iPhone app. */
(function(){
  if(window.__mqShared) return; window.__mqShared = 1;
  // Team matchups: a photo strip of each team's home city (free Wikimedia Commons photos) above the team badges.
  var CITY = {
    'Hawks':'Atlanta','Falcons':'Atlanta','Braves':'Atlanta','Celtics':'Boston','Bruins':'Boston','Red Sox':'Boston','Patriots':'Boston',
    'Nets':'Brooklyn','Hornets':'Charlotte, North Carolina','Bulls':'Chicago','Bears':'Chicago','Blackhawks':'Chicago','Cubs':'Chicago','White Sox':'Chicago',
    'Cavaliers':'Cleveland','Cavs':'Cleveland','Browns':'Cleveland','Guardians':'Cleveland','Mavericks':'Dallas','Mavs':'Dallas','Cowboys':'Dallas','Stars':'Dallas','Rangers':'Arlington, Texas',
    'Nuggets':'Denver','Broncos':'Denver','Avalanche':'Denver','Rockies':'Denver','Pistons':'Detroit','Lions':'Detroit','Red Wings':'Detroit','Tigers':'Detroit',
    'Warriors':'San Francisco','49ers':'San Francisco','Sharks':'San Jose, California','Rockets':'Houston','Texans':'Houston','Astros':'Houston',
    'Pacers':'Indianapolis','Colts':'Indianapolis','Clippers':'Los Angeles','Lakers':'Los Angeles','Rams':'Los Angeles','Chargers':'Los Angeles','Dodgers':'Los Angeles','Angels':'Anaheim, California','Ducks':'Anaheim, California',
    'Grizzlies':'Memphis, Tennessee','Heat':'Miami','Dolphins':'Miami','Marlins':'Miami','Bucks':'Milwaukee','Brewers':'Milwaukee',
    'Timberwolves':'Minneapolis','Wolves':'Minneapolis','Vikings':'Minneapolis','Twins':'Minneapolis','Wild':'Saint Paul, Minnesota',
    'Pelicans':'New Orleans','Saints':'New Orleans','Knicks':'New York City','Islanders':'New York City','Mets':'New York City','Yankees':'New York City',
    'Thunder':'Oklahoma City','Magic':'Orlando, Florida','76ers':'Philadelphia','Sixers':'Philadelphia','Eagles':'Philadelphia','Flyers':'Philadelphia','Phillies':'Philadelphia',
    'Suns':'Phoenix, Arizona','Diamondbacks':'Phoenix, Arizona','Trail Blazers':'Portland, Oregon','Blazers':'Portland, Oregon','Spurs':'San Antonio','Padres':'San Diego',
    'Raptors':'Toronto','Maple Leafs':'Toronto','Blue Jays':'Toronto','Jazz':'Salt Lake City','Mammoth':'Salt Lake City','Wizards':'Washington, D.C.','Commanders':'Washington, D.C.','Capitals':'Washington, D.C.','Nationals':'Washington, D.C.',
    'Ravens':'Baltimore','Orioles':'Baltimore','Bills':'Buffalo, New York','Sabres':'Buffalo, New York','Bengals':'Cincinnati','Reds':'Cincinnati','Packers':'Green Bay, Wisconsin',
    'Jaguars':'Jacksonville, Florida','Chiefs':'Kansas City, Missouri','Royals':'Kansas City, Missouri','Raiders':'Las Vegas','Golden Knights':'Las Vegas','Steelers':'Pittsburgh','Penguins':'Pittsburgh','Pirates':'Pittsburgh',
    'Seahawks':'Seattle','Kraken':'Seattle','Mariners':'Seattle','Buccaneers':'Tampa, Florida','Bucs':'Tampa, Florida','Lightning':'Tampa, Florida','Titans':'Nashville, Tennessee','Predators':'Nashville, Tennessee',
    'Flames':'Calgary','Oilers':'Edmonton','Canadiens':'Montreal','Senators':'Ottawa','Canucks':'Vancouver','Jets':'','Blues':'St. Louis','Hurricanes':'Raleigh, North Carolina','Blue Jackets':'Columbus, Ohio','Devils':'Newark, New Jersey'
  };
  CITY['Jets'] = ''; // New York Jets vs Winnipeg Jets: skip rather than guess
  var cityBusy = false, cityTimer = null;
  function cityCacheGet(c){ try{ var v = JSON.parse(localStorage.getItem('mqCity:' + c) || 'null'); if(v && v.t > Date.now() - 14 * 864e5) return v; }catch(e){} return null; }
  async function cityPhotos(cities){
    var out = {}, need = [];
    cities.forEach(function(c){ var v = cityCacheGet(c); if(v) out[c] = v.u; else need.push(c); });
    if(need.length){
      try{
        var r = await fetch('https://en.wikipedia.org/w/api.php?action=query&redirects=1&prop=pageimages&piprop=thumbnail&pithumbsize=520&format=json&origin=*&titles=' + encodeURIComponent(need.join('|')));
        var j = await r.json(), q = j && j.query || {};
        var back = {}; (q.normalized || []).forEach(function(n){ back[n.to] = n.from; });
        var red = {}; (q.redirects || []).forEach(function(n){ red[n.to] = n.from; });
        Object.keys(q.pages || {}).forEach(function(k){
          var pg = q.pages[k], src = pg.thumbnail && pg.thumbnail.source, orig = red[pg.title] || pg.title; orig = back[orig] || orig;
          var ok = src && /^https:\/\/(?:upload|thumb)\.wikimedia\.org\/wikipedia\/commons\//i.test(src) && !/(map|flag|seal|logo|location|coat|emblem|locator|icon)/i.test(src.split('/').pop());
          var c = need.indexOf(orig) >= 0 ? orig : need.filter(function(n){ return n.toLowerCase() === (orig || '').toLowerCase(); })[0];
          if(c){ out[c] = ok ? src : ''; try{ localStorage.setItem('mqCity:' + c, JSON.stringify({ u: out[c], t: Date.now() })); }catch(e){} }
        });
      }catch(e){}
    }
    return out;
  }
  var st3 = document.createElement('style');
  st3.textContent =
    '.mq-hero{display:flex;height:84px;border-radius:12px;overflow:hidden;margin:0 0 10px;position:relative;background:#0f141b}' +
    '.mq-hero>div{flex:1;background-size:cover;background-position:center;position:relative;min-width:0}' +
    '.mq-hero>div+div{border-left:2px solid rgba(0,0,0,.55)}' +
    '.mq-hero:after{content:"";position:absolute;inset:0;background:linear-gradient(180deg,rgba(8,12,18,.05),rgba(8,12,18,.55))}';
  document.head.appendChild(st3);
  async function applyCityHeroes(){
    if(cityBusy) return; cityBusy = true;
    try{
      var ms = [].slice.call(document.querySelectorAll('.mq-matchup')).filter(function(m){ return !m.previousElementSibling || !m.previousElementSibling.classList.contains('mq-hero'); }).filter(function(m){ return !m.getAttribute('data-hero'); });
      if(!ms.length) return;
      var want = {};
      ms.forEach(function(m){ [].slice.call(m.querySelectorAll('.mq-team span')).forEach(function(sp){ var c = CITY[(sp.textContent || '').trim()]; if(c) want[c] = 1; }); });
      var photos = await cityPhotos(Object.keys(want));
      ms.forEach(function(m){
        m.setAttribute('data-hero', '1');
        var urls = [].slice.call(m.querySelectorAll('.mq-team span')).map(function(sp){ var c = CITY[(sp.textContent || '').trim()]; return c && photos[c] || ''; });
        var have = urls.filter(Boolean); if(!have.length) return;
        if(have.length === 1) urls = [have[0], have[0]];
        var h = document.createElement('div'); h.className = 'mq-hero';
        urls.forEach(function(u){ var d = document.createElement('div'); d.style.backgroundImage = 'url("' + u + '")'; h.appendChild(d); });
        m.parentNode.insertBefore(h, m);
      });
    }catch(e){} finally { cityBusy = false; }
  }
  function queueCity(){ clearTimeout(cityTimer); cityTimer = setTimeout(applyCityHeroes, 400); }
  try{ new MutationObserver(queueCity).observe(document.documentElement, { childList: true, subtree: true }); }catch(e){}
  queueCity();
})();

/* Group invite landing: a friend opens https://playmarqit.com/?group=CODE on an iPhone in Safari.
   Show a short banner with the code and a one-tap App Store button. The app itself auto-joins in-app. */
(function(){
  try{
    var inApp = false;
    try{ inApp = !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform()); }catch(e){}
    if(inApp) return;
    var code = new URLSearchParams(location.search).get('group');
    if(!code || !/^[a-zA-Z0-9_-]{1,32}$/.test(code)) return;
    if(!/iPhone|iPad|iPod/i.test(navigator.userAgent)) return;
    try{ if(sessionStorage.getItem('mqInviteBannerOff')) return; }catch(e){}
    var show = function(){
      if(document.getElementById('mq-invite-banner')) return;
      var b = document.createElement('div');
      b.id = 'mq-invite-banner';
      b.style.cssText = 'position:fixed;left:10px;right:10px;bottom:calc(10px + env(safe-area-inset-bottom));z-index:99999;background:#17191D;color:#F4F4F1;border:1px solid #2C2F37;border-radius:16px;padding:14px 14px 12px;box-shadow:0 10px 30px rgba(0,0,0,.45);font-family:inherit;';
      b.innerHTML = '<div style="font-weight:700;font-size:16px;margin-bottom:2px">You’re invited to Marqit</div>' +
        '<div style="font-size:13px;color:#A8ABB3;margin-bottom:10px">Three quick calls a day with friends. Free.</div>' +
        '<div style="display:flex;gap:8px"><a id="mq-inv-app" href="https://apps.apple.com/app/id6840437189" style="flex:1;text-align:center;background:#F6C430;color:#17191D;font-weight:700;border-radius:10px;padding:12px 10px;text-decoration:none;font-size:15px">Get the free app</a>' +
        '<button id="mq-inv-web" type="button" style="flex:0 0 auto;background:transparent;color:#F4F4F1;border:1px solid #3a3e47;border-radius:10px;padding:12px 14px;font-size:15px;cursor:pointer">Play on web</button></div>';
      document.body.appendChild(b);
      document.getElementById('mq-inv-app').addEventListener('click', function(){
        try{ navigator.clipboard.writeText(code.toUpperCase()); }catch(e){}
      });
      document.getElementById('mq-inv-web').addEventListener('click', function(){
        try{ sessionStorage.setItem('mqInviteBannerOff', '1'); }catch(e){}
        b.remove();
      });
    };
    if(document.body) show(); else document.addEventListener('DOMContentLoaded', show);
  }catch(e){}
})();

/* "Get the iPhone app" link for iPhone visitors on the website (not inside the app). */
(function(){
  try{
    var inApp = false;
    try{ inApp = !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform()); }catch(e){}
    if(inApp || !/iPhone|iPad|iPod/i.test(navigator.userAgent)) return;
    var add = function(){
      var anchor = document.getElementById('goal-banner');
      if(!anchor || document.getElementById('mq-getapp-link')) return;
      var a = document.createElement('a');
      a.id = 'mq-getapp-link';
      a.href = 'https://apps.apple.com/app/id6840437189';
      a.textContent = 'Get the free iPhone app';
      a.style.cssText = 'display:block;margin:0 0 12px;padding:12px 16px;border-radius:12px;background:#F6C430;color:#17191D;font-weight:700;font-size:15px;text-align:center;text-decoration:none;';
      anchor.parentNode.insertBefore(a, anchor);
    };
    if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', add); else add();
  }catch(e){}
})();

// Sharing first: once the day's calls are in, the results card jumps to the top of Play (above the questions),
// with the invite card right under it, and the share button is the biggest thing on screen.
(function(){
  function run(){
    var sec = document.getElementById('share-section');
    var dq = document.getElementById('daily-questions-container');
    if(!sec || !dq || !dq.parentNode) return;
    var goal = document.getElementById('goal-banner');
    function place(){
      if(sec.style.display === 'none' || !sec.style.display && getComputedStyle(sec).display === 'none') return;
      var anchor = goal || dq;
      if(sec.nextElementSibling !== anchor || sec.parentNode !== dq.parentNode){
        dq.parentNode.insertBefore(sec, anchor);
        sec.classList.add('mq-share-top');
        var day = new Date().toISOString().slice(0,10), k = 'mqShareJump:' + day, seen = false;
        try{ seen = sessionStorage.getItem(k); sessionStorage.setItem(k, '1'); }catch(e){}
        if(!seen){ setTimeout(function(){ try{ sec.scrollIntoView({ behavior:'smooth', block:'start' }); }catch(e){} }, 350); }
      }
    }
    try{ new MutationObserver(place).observe(sec, { attributes:true, attributeFilter:['style'] }); }catch(e){}
    place();
  }
  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run); else run();
})();
