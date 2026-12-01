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
