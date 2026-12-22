// Live tracker and result score (owner, Dec 17). Reads ESPN's public scores feed.
// Shows nothing unless it can match the question, the game and the player.
(function(){
  if(window.__mqLive) return; window.__mqLive = true;
  var LEAGUES = ['basketball/nba', 'football/nfl'];
  var BASE = 'https://site.api.espn.com/apis/site/v2/sports/';
  var STATS = { 'points': ['', 'PTS'], 'rebounds': ['', 'REB'], 'assists': ['', 'AST'],
    'passing yards': ['passing', 'YDS'], 'rushing yards': ['rushing', 'YDS'], 'receiving yards': ['receiving', 'YDS'],
    'receptions': ['receiving', 'REC'], 'passing touchdowns': ['passing', 'TD'] };

  function parse(q){
    var m, stat, line;
    if((m = q.match(/^Will (.+?) score a touchdown against (?:the )?(.+?)\?$/))) return { player: m[1], stat: 'touchdown', line: 0.5, opp: m[2], league: 'football/nfl' };
    if((m = q.match(/^Will (.+?) throw more than ([\d.]+) touchdown passes against (?:the )?(.+?)\?$/))) return { player: m[1], stat: 'passing touchdowns', line: +m[2], opp: m[3], league: 'football/nfl' };
    m = q.match(/^Will (.+?) (?:score|have|record|grab|dish out|throw for|rush for|make|catch) (?:more than |over )([\d.]+) (points|rebounds|assists|passing yards|rushing yards|receiving yards|receptions) against (?:the )?(.+?)\?$/);
    if(!m) return null;
    stat = m[3]; line = +m[2];
    return { player: m[1], stat: stat, line: line, opp: m[4], league: STATS[stat][0] || stat === 'receptions' ? 'football/nfl' : 'basketball/nba' };
  }

  function value(box, p){
    var total = 0, found = false;
    (box && box.players || []).forEach(function(team){
      (team.statistics || []).forEach(function(group){
        var want = p.stat === 'touchdown' ? (group.name === 'rushing' || group.name === 'receiving') && 'TD'
          : (group.name || '') === STATS[p.stat][0] && STATS[p.stat][1];
        if(!want) return;
        var i = (group.labels || []).indexOf(want);
        (group.athletes || []).forEach(function(a){
          if(i < 0 || !a.athlete || a.athlete.displayName !== p.player) return;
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

  function track(el, p){
    var day = window.mqLiveDate ? '?dates=' + window.mqLiveDate : '';
    once(boards, p.league, BASE + p.league + '/scoreboard' + day).then(function(b){
      var ev = (b.events || []).filter(function(e){
        return e.competitions[0].competitors.some(function(c){ return c.team.displayName === p.opp; });
      })[0];
      if(!ev || ev.status.type.state === 'pre') return;
      return once(games, ev.id, BASE + p.league + '/summary?event=' + ev.id).then(function(s){
        var n = value(s.boxscore, p);
        // A player with no touches yet is zero for touchdowns only; otherwise say nothing.
        if(n === null){ if(p.stat !== 'touchdown') return; n = 0; }
        var over = ev.status.type.state === 'post', hit = n > p.line;
        var need = Math.floor(p.line) + 1;
        var label = p.stat === 'touchdown' ? (n === 1 ? 'touchdown' : 'touchdowns') : p.stat;
        var text = n + ' ' + label + (hit ? '. There it is.' : over ? '. Fell short.' : ', needs ' + need + '.');
        var box = el.querySelector('.lv-text');
        if(box.textContent !== text) box.textContent = text;
        el.querySelector('.lv-when').textContent = over ? 'Final' : ev.status.type.shortDetail;
        el.querySelector('i').style.width = Math.min(100, Math.round(n / need * 100)) + '%';
        el.classList.toggle('lv-hit', hit);
        el.hidden = false;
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
