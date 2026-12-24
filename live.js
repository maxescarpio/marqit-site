// Live tracker and result score (owner, Dec 17). Reads ESPN's public scores feed.
// Shows nothing unless it can match the question, the game and the player.
(function(){
  if(window.__mqLive) return; window.__mqLive = true;
  var NBA = ['basketball/nba'], FB = ['football/nfl', 'football/college-football'];
  var BASE = 'https://site.api.espn.com/apis/site/v2/sports/';
  var STATS = { 'points': ['', 'PTS'], 'rebounds': ['', 'REB'], 'assists': ['', 'AST'],
    'passing yards': ['passing', 'YDS'], 'rushing yards': ['rushing', 'YDS'], 'receiving yards': ['receiving', 'YDS'],
    'receptions': ['receiving', 'REC'], 'passing touchdowns': ['passing', 'TD'],
    'blocks': ['', 'BLK'], 'steals': ['', 'STL'], 'three-pointers': ['', '3PT'] };

  function parse(q){
    var m;
    // The day or bowl name at the end is not part of the opponent's name.
    var night = (q.match(/(Sunday|Monday|Thursday) Night Football/) || [])[0];
    q = q.replace(/ (?:on (?:Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday)(?: Night Football)?|in the [^?]*Bowl)\?$/, '?');
    if(night && /^Will the (?:Sunday|Monday|Thursday) Night Football game have more than [\d.]+ total points\?$/.test(q))
      return { stat: 'total', day: night.split(' ')[0], line: +q.match(/more than ([\d.]+)/)[1], leagues: ['football/nfl'] };
    if((m = q.match(/^Will the (.+?) defeat the (.+?)(?: by more than ([\d.]+) points)?\?$/)))
      return { stat: 'win', team: m[1], opp: m[2], line: m[3] ? +m[3] : 0, leagues: FB.concat(NBA) };
    if((m = q.match(/^Will (.+?) score a touchdown against (?:the )?(.+?)\?$/))) return { player: m[1], stat: 'touchdown', line: 0.5, opp: m[2], leagues: FB };
    if((m = q.match(/^Will (.+?) throw more than ([\d.]+) touchdown passes against (?:the )?(.+?)\?$/))) return { player: m[1], stat: 'passing touchdowns', line: +m[2], opp: m[3], leagues: FB };
    m = q.match(/^Will (.+?) (?:score|have|record|grab|dish out|throw for|rush for|make|catch|block) (?:more than |over )([\d.]+) (points|rebounds|assists|blocks|steals|three-pointers|passing yards|rushing yards|receiving yards|receptions) against (?:the )?(.+?)\?$/);
    if(!m) return null;
    return { player: m[1], stat: m[3], line: +m[2], opp: m[4], leagues: STATS[m[3]][0] ? FB : NBA };
  }

  function plain(name){ return (name || '').normalize('NFD').replace(/[\u0300-\u036f]/g, ''); }

  function value(box, p){
    var total = 0, found = false;
    (box && box.players || []).forEach(function(team){
      (team.statistics || []).forEach(function(group){
        var want = p.stat === 'touchdown' ? (group.name === 'rushing' || group.name === 'receiving') && 'TD'
          : (group.name || '') === STATS[p.stat][0] && STATS[p.stat][1];
        if(!want) return;
        var i = (group.labels || []).indexOf(want);
        (group.athletes || []).forEach(function(a){
          if(i < 0 || !a.athlete || plain(a.athlete.displayName) !== plain(p.player)) return;
          var n = parseFloat(a.stats[i]);
          if(!isNaN(n)){ total += n; found = true; }
        });
      });
    });
    return found ? total : null;
  }

  function get(url){ return fetch(url).then(function(r){ if(!r.ok) throw 0; return r.json(); }); }
  var boards = {}, games = {};
  function once(store, key, url){
    var hit = store[key];
    if(hit && Date.now() - hit.at < 25000) return hit.p;
    var p = get(url); store[key] = { at: Date.now(), p: p };
    p.catch(function(){ delete store[key]; });
    return p;
  }

  function has(ev, name){ return ev.competitions[0].competitors.some(function(c){ return c.team.displayName === name || c.team.name === name || c.team.shortDisplayName === name; }); }

  // Looks through the question's leagues in order and returns the first game that fits.
  function find(p, i){
    var league = p.leagues[i];
    if(!league) return Promise.resolve(null);
    var query = [];
    if(window.mqLiveDate) query.push('dates=' + window.mqLiveDate);
    if(league === 'football/college-football') query.push('groups=80', 'limit=300');
    return once(boards, league, BASE + league + '/scoreboard' + (query.length ? '?' + query.join('&') : '')).then(function(b){
      var events = b.events || [];
      var ev = p.stat === 'total'
        // The board can hold a whole week, so keep that night's games. The night game starts last.
        ? events.filter(function(e){ return new Date(e.date).toLocaleDateString('en-US', { weekday: 'long', timeZone: 'America/New_York' }) === p.day; })
            .sort(function(x, y){ return new Date(y.date) - new Date(x.date); })[0]
        : events.filter(function(e){ return has(e, p.opp) && (!p.team || has(e, p.team)); })[0];
      return ev ? { ev: ev, league: league } : find(p, i + 1);
    });
  }

  function show(el, text, when, fill, hit){
    var box = el.querySelector('.lv-text');
    if(box.textContent !== text) box.textContent = text;
    el.querySelector('.lv-when').textContent = when;
    el.querySelector('i').style.width = Math.max(0, Math.min(100, Math.round(fill * 100))) + '%';
    el.classList.toggle('lv-hit', hit);
    el.hidden = false;
  }

  // Team questions: the score comes straight from the scoreboard.
  function teams(el, p, ev){
    var over = ev.status.type.state === 'post', when = over ? 'Final' : ev.status.type.shortDetail;
    var list = ev.competitions[0].competitors;
    if(p.stat === 'total'){
      var sum = list.reduce(function(t, c){ return t + (+c.score || 0); }, 0), need = Math.floor(p.line) + 1, yes = sum > p.line;
      show(el, sum + ' total points' + (yes ? '. There it is.' : over ? '. Fell short.' : ', needs ' + need + '.'), when, sum / need, yes);
      return;
    }
    var us = list.filter(function(c){ return c.team.displayName === p.team; })[0];
    var them = list.filter(function(c){ return c !== us; })[0];
    var margin = (+us.score || 0) - (+them.score || 0), by = Math.floor(p.line) + 1, good = margin > p.line;
    var text = us.team.shortDisplayName + ' ' + us.score + ', ' + them.team.shortDisplayName + ' ' + them.score;
    if(over) text += good ? '. There it is.' : '. Fell short.';
    else if(p.line) text += good ? '. Covering.' : ', needs to lead by ' + by + '.';
    else text += good ? '. Leading.' : margin ? '. Trailing.' : '. Tied.';
    show(el, text, when, good ? 1 : margin > 0 ? margin / by : 0, good);
  }

  function track(el, p){
    find(p, 0).then(function(found){
      if(!found || found.ev.status.type.state === 'pre') return;
      var ev = found.ev;
      if(p.stat === 'win' || p.stat === 'total') return teams(el, p, ev);
      return once(games, ev.id, BASE + found.league + '/summary?event=' + ev.id).then(function(s){
        var n = value(s.boxscore, p);
        // A player with no touches yet is zero for touchdowns only; otherwise say nothing.
        if(n === null){ if(p.stat !== 'touchdown') return; n = 0; }
        var over = ev.status.type.state === 'post', hit = n > p.line;
        var need = Math.floor(p.line) + 1;
        var label = p.stat === 'touchdown' ? (n === 1 ? 'touchdown' : 'touchdowns') : p.stat;
        show(el, n + ' ' + label + (hit ? '. There it is.' : over ? '. Fell short.' : ', needs ' + need + '.'),
          over ? 'Final' : ev.status.type.shortDetail, n / need, hit);
      });
    }).catch(function(){});
  }

  function tick(){
    if(document.hidden) return;
    [].forEach.call(document.querySelectorAll('p'), function(q){
      var p = parse((q.textContent || '').trim());
      if(!p || !q.offsetParent) return;
      var row = q.parentElement;
      var qrow = q.closest('.mq-qrow');
      /* The result line always goes UNDER the photo+question row, never inside it (inside it squeezes the question into a thin column). */
      if(qrow){ [].forEach.call(qrow.querySelectorAll('.mq-live'), function(x){ x.remove(); }); }
      var anchor = qrow ? qrow : (row.querySelector('img') && !row.querySelector('button') ? row : q);
      var el = anchor.nextElementSibling;
      if(!el || !el.classList.contains('mq-live')){
        el = document.createElement('div');
        el.className = 'mq-live'; el.hidden = true;
        el.innerHTML = '<div><span class="lv-text"></span><span class="lv-when"></span></div><b><i></i></b>';
        anchor.parentNode.insertBefore(el, anchor.nextSibling);
      }
      track(el, p);
    });
  }

  // Result score on the "Yesterday" sheet.
  function score(){
    var sheet = document.getElementById('results-sheet');
    if(!sheet || sheet.hidden || !window.mqSb || sheet.querySelector('#mq-beat')) return;
    var tiles = sheet.querySelector('.rs-tiles');
    if(!tiles) return;
    var line = document.createElement('div'); line.id = 'mq-beat'; line.className = 'rs-tile'; line.hidden = true;
    tiles.appendChild(line);
    var day = new Date(Date.now() - 864e5).toLocaleDateString('en-CA', { timeZone: 'America/New_York' });
    window.mqSb.rpc('get_my_beat', { p_date: day }).then(function(r){
      var row = r && r.data && r.data[0];
      if(!row || row.players < 5 || row.beat < 1) return;
      line.innerHTML = '<b>' + (Number(row.beat) || 0) + '%</b><span>players beat</span>';
      line.hidden = false;
    }, function(){});
  }

  window.mqLive = { parse: parse, value: value };
  setTimeout(tick, 1500); setInterval(tick, 30000); setInterval(score, 1000);
  document.addEventListener('visibilitychange', tick);
})();
