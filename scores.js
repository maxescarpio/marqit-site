// Marqit Scores hub (Dec 21). Lives inside #page-schedule (tab label "Scores").
// Data: ESPN public scoreboard + summary feeds. Everything is read-only and fails quietly.
(function(){
  if(window.__mqScores) return; window.__mqScores = true;
  var B = 'https://site.api.espn.com/apis/site/v2/sports/';
  var BV2 = 'https://site.api.espn.com/apis/v2/sports/';
  var LG = [
    ['NFL','football/nfl'],['NBA','basketball/nba'],['NHL','hockey/nhl'],
    ['NCAAF','football/college-football'],['NCAAM','basketball/mens-college-basketball'],
    ['EPL','soccer/eng.1'],['MLS','soccer/usa.1'],['MLB','baseball/mlb']
  ];
  var st = { lg: -1, day: 0, mode: 'scores', filter: 'all', open: null, tab: 'sum', data: null, timer: null, sum: {} };
  var root, favs;
  favs = [];
  function saveFavs(){ try{ localStorage.setItem('mq_fav_teams', JSON.stringify(favs)); }catch(e){} }

  function esc(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
  function ymd(d){ return d.getFullYear() + ('0' + (d.getMonth() + 1)).slice(-2) + ('0' + d.getDate()).slice(-2); }
  function dayDate(n){ var d = new Date(); d.setDate(d.getDate() + n); return d; }
  function get(url){ return fetch(url).then(function(r){ if(!r.ok) throw 0; return r.json(); }); }

  function lgOf(ev){ return LG[ev && ev.__lg != null ? ev.__lg : Math.max(0, st.lg)][1]; }
  function lgName(i){ return i < 0 ? 'Top' : LG[i][0]; }
  /* "Top" reads every league for the day; a league tab reads just its own */
  function fetchDay(lg, day){
    var at = function(i, d){ return get(B + LG[i][1] + '/scoreboard?dates=' + ymd(dayDate(d))).then(function(j){ (j.events || []).forEach(function(e){ e.__lg = i; }); return j.events || []; }); };
    var one = function(i){
      if(day !== 0 || new Date().getHours() >= 6) return at(i, day);
      return Promise.all([at(i, day), at(i, -1).catch(function(){ return []; })]).then(function(r){ return r[1].filter(isLive).concat(r[0]); });
    };
    if(lg >= 0) return one(lg).then(function(ev){ return { events: ev }; });
    return Promise.all(LG.map(function(l, i){ return one(i).catch(function(){ return []; }); })).then(function(all){ return { events: [].concat.apply([], all) }; });
  }

  function css(){
    if(document.getElementById('mq-sc-css')) return;
    var s = document.createElement('style'); s.id = 'mq-sc-css';
    s.textContent = [
      'html body #page-schedule #sched-title,html body #page-schedule #sched-chips,html body #page-schedule #sched-days,html body #page-schedule #sched-list{display:none!important}',
      '#mq-sc{padding:4px 0 90px;color:#F4F4F1}',
      '#mq-sc .sc-h{font:800 30px/1 "Big Shoulders Display",sans-serif;text-transform:uppercase;letter-spacing:.02em;margin:6px 0 12px}',
      '#mq-sc .sc-row{display:flex;gap:8px;overflow-x:auto;scrollbar-width:none;padding:2px 0 10px;-webkit-overflow-scrolling:touch}',
      '#mq-sc .sc-row::-webkit-scrollbar{display:none}',
      '#mq-sc .sc-chip{flex:none;border:1px solid #2C2F37;background:#1D2026;color:#A8ABB3;border-radius:999px;padding:7px 14px;font:700 13px "Barlow",sans-serif;cursor:pointer;margin:0}',
      '#mq-sc .sc-chip.on{background:#fff;color:#17191D;border-color:#fff}',
      '#mq-sc .sc-day{flex:none;min-width:52px;text-align:center;border:1px solid #2C2F37;background:#1D2026;color:#A8ABB3;border-radius:10px;padding:6px 8px;font:600 12px/1.25 "Barlow",sans-serif;cursor:pointer;margin:0}',
      '#mq-sc .sc-day b{display:block;font-size:15px;color:#F4F4F1}',
      '#mq-sc .sc-day.on{border-color:#3E9B5F;background:rgba(62,155,95,.14)}',
      '#mq-sc .sc-modes{display:flex;gap:6px;margin:2px 0 12px}',
      '#mq-sc .sc-mode{flex:1;border:0;border-bottom:3px solid transparent;background:none;color:#A8ABB3;font:700 14px "Barlow",sans-serif;padding:8px 0;cursor:pointer;margin:0}',
      '#mq-sc .sc-mode.on{color:#fff;border-bottom-color:#fff}',
      '#mq-sc .sc-sec{font:700 12px "Barlow",sans-serif;letter-spacing:.12em;text-transform:uppercase;color:#7b818c;margin:14px 2px 8px}',
      '#mq-sc .sc-game{border:1px solid #2C2F37;background:#1D2026;border-radius:12px;margin-bottom:10px;overflow:hidden}',
      '#mq-sc .sc-top{display:flex;align-items:center;justify-content:space-between;padding:10px 14px 0;font:700 12px "Barlow",sans-serif;color:#A8ABB3}',
      '#mq-sc .sc-live{color:#E5533F;display:inline-flex;align-items:center;gap:6px}',
      '#mq-sc .sc-live i{width:7px;height:7px;border-radius:50%;background:#E5533F;animation:mqScP 1.4s infinite}',
      '@keyframes mqScP{50%{opacity:.25}}',
      '#mq-sc .sc-close{color:#58C494}',
      '#mq-sc .sc-body{width:100%;display:block;box-sizing:border-box;text-align:left;color:inherit;padding:8px 14px 12px;margin:0;cursor:pointer}',
      '#mq-sc .sc-t{display:flex;align-items:center;gap:10px;padding:5px 0}',
      '#mq-sc .sc-t img{width:30px;height:30px;object-fit:contain;flex:none}',
      '#mq-sc .sc-t .n{flex:1;min-width:0;font:700 17px "Barlow",sans-serif;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '#mq-sc .sc-t .r{font:500 12px "Barlow",sans-serif;color:#7b818c;margin-left:6px}',
      '#mq-sc .sc-t .s{font:800 28px/1 "Big Shoulders Display",sans-serif;min-width:40px;text-align:right;font-variant-numeric:tabular-nums}',
      '#mq-sc .sc-t.lose .n,#mq-sc .sc-t.lose .s{color:#7b818c}',
      '#mq-sc .sc-star{background:none;border:0;color:#7b818c;font-size:18px;cursor:pointer;padding:0 2px;margin:0;line-height:1}',
      '#mq-sc .sc-star.on{color:#58C494}',
      '#mq-sc .sc-wp{height:5px;border-radius:3px;background:#2C2F37;margin:8px 14px 0;display:flex;overflow:hidden}',
      '#mq-sc .sc-wp i{display:block;height:100%}',
      '#mq-sc .sc-det{border-top:1px solid #2C2F37;padding:10px 14px 14px;background:#17191D}',
      '#mq-sc .sc-tabs{display:flex;gap:6px;margin-bottom:10px}',
      '#mq-sc .sc-tab{flex:1;border:1px solid #2C2F37;background:#1D2026;color:#A8ABB3;border-radius:8px;padding:7px 0;font:700 13px "Barlow",sans-serif;cursor:pointer;margin:0}',
      '#mq-sc .sc-tab.on{background:#fff;color:#17191D}',
      '#mq-sc table{width:100%;border-collapse:collapse;font:600 13px "Barlow",sans-serif;font-variant-numeric:tabular-nums}',
      '#mq-sc td,#mq-sc th{padding:5px 4px;text-align:center;border-bottom:1px solid #23262d}',
      '#mq-sc th{color:#7b818c;font-weight:700;font-size:11px}',
      '#mq-sc td:first-child,#mq-sc th:first-child{text-align:left}',
      '#mq-sc .sc-lead{display:flex;align-items:center;gap:10px;padding:7px 0;border-bottom:1px solid #23262d}',
      '#mq-sc .sc-lead img{width:34px;height:34px;border-radius:50%;object-fit:cover;background:#262A31;flex:none}',
      '#mq-sc .sc-lead .a{flex:1;min-width:0;font:700 14px "Barlow",sans-serif}',
      '#mq-sc .sc-lead .a span{display:block;font:500 11px "Barlow",sans-serif;color:#7b818c}',
      '#mq-sc .sc-lead .v{font:700 13px "Barlow",sans-serif;color:#F4F4F1;text-align:right}',
      '#mq-sc .sc-bar{display:flex;align-items:center;gap:8px;margin:7px 0;font:600 12px "Barlow",sans-serif;color:#A8ABB3}',
      '#mq-sc .sc-bar .l,#mq-sc .sc-bar .rr{width:54px;color:#F4F4F1;font-variant-numeric:tabular-nums}',
      '#mq-sc .sc-bar .rr{text-align:right}',
      '#mq-sc .sc-bar .m{flex:1;text-align:center}',
      '#mq-sc .sc-play{padding:7px 0;border-bottom:1px solid #23262d;font:500 13px/1.35 "Barlow",sans-serif;color:#C9CBD1}',
      '#mq-sc .sc-play b{color:#7b818c;font-size:11px;display:block}',
      '#mq-sc .sc-empty{padding:30px 10px;text-align:center;color:#7b818c;font:500 14px "Barlow",sans-serif}',
      '#mq-sc .sc-note{margin:6px 2px;font:500 11px "Barlow",sans-serif;color:#5d626c;text-align:center}',
      '#mq-sc .sc-t{position:relative;padding-left:0}',
      '#mq-sc .sc-t .lg{position:relative;width:38px;height:38px;border-radius:50%;flex:none;display:flex;align-items:center;justify-content:center;overflow:hidden}',
      '#mq-sc .sc-t .lg b{font:800 11px "Barlow",sans-serif;color:#fff;letter-spacing:.02em}',
      '#mq-sc .sc-t .lg img{position:absolute;inset:4px;width:30px;height:30px;object-fit:contain}',
      '#mq-sc .sc-t img{width:30px;height:30px}',
      '#mq-sc .sc-game{border-radius:10px}',
      '#mq-sc .sc-chip{border-radius:8px;padding:6px 12px;background:none;border:1px solid #2C2F37}',
      '#mq-sc .sc-chip.on{background:#3E9B5F;border-color:#3E9B5F;color:#fff}',
      '#mq-sc .sc-day{border-radius:8px;background:none}',
      '#mq-sc .sc-day.on{background:#3E9B5F;border-color:#3E9B5F}',
      '#mq-sc .sc-day.on,#mq-sc .sc-day.on b{color:#fff}',
      '#mq-sc .sc-tab.on{background:#3E9B5F;border-color:#3E9B5F;color:#fff}',
      '#mq-sc .sc-h{display:none}',
      '#mq-sc .sc-t .n{display:flex;flex-direction:column;align-items:flex-start;justify-content:center;white-space:normal;overflow:visible;line-height:1.15}',
      '#mq-sc .sc-t .n .nm{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}',
      '#mq-sc .sc-t .n .r{margin:2px 0 0;font:500 12px "Barlow",sans-serif}',
      '#mq-sc .sc-t .n .ball{display:inline-block;margin:3px 0 0}',
      '#mq-sc .sc-f{gap:18px;padding:0 2px 8px}',
      '#mq-sc .sc-star{display:none!important}',
      '#mq-sc .sc-sec{color:#9097A3;letter-spacing:.08em;margin:18px 2px 6px}',
      '#mq-sc .sc-det{max-height:300px;overflow-y:auto;-webkit-overflow-scrolling:touch;border-top:1px solid #2C2F37}',
      '#mq-sc .sc-det .sc-empty{padding:14px}',
      /* Jan 1, owner: stats never stretch across the screen */
      'html body #mq-sc .sc-det>*{max-width:520px;margin-left:auto!important;margin-right:auto!important}',
      '#mq-sc .sc-lead .a em{font:500 11px "Barlow",sans-serif;font-style:normal;color:#7b818c}',
      '#mq-sc .sc-lead .a span b{color:#F4F4F1;font-weight:700}',
      '#mq-sc .sc-t .r .ab{color:#C9CCD2;font-weight:800;letter-spacing:.04em}',
      '#mq-sc .sc-t .lg b{display:none!important}',
      '#mq-sc .sc-t .lg.nologo b{display:block!important}',
      '#mq-sc #sc-lg{gap:22px!important;border-bottom:1px solid #2C2F37;padding:0!important;margin-bottom:0}',
      '#mq-sc .sc-chip{flex:none;background:none!important;border:0!important;border-radius:0!important;border-bottom:2px solid transparent!important;margin:0!important;padding:10px 0 9px!important;font:700 15px "Barlow",sans-serif!important;color:#7b818c!important}',
      '#mq-sc .sc-chip.on{color:#fff!important;border-bottom-color:#58C494!important}',
      '#page-schedule .wrap > *:not(#mq-sc){display:none!important}',
      '#mq-sc .sc-cal{display:flex;align-items:stretch;border-bottom:1px solid #2C2F37;margin:0 0 4px}',
      '#mq-sc #sc-days{flex:1;min-width:0;display:flex;gap:0!important;padding:0!important;overflow-x:auto;scroll-snap-type:x mandatory;scrollbar-width:none}',
      '#mq-sc #sc-days .sc-day{flex:0 0 calc(100% / 11);min-width:0!important;scroll-snap-align:start;background:none!important;border:0!important;border-radius:0!important;border-bottom:3px solid transparent!important;margin:0!important;padding:10px 0 9px!important;font:700 11px/1.3 "Barlow",sans-serif!important;letter-spacing:.08em;text-transform:uppercase;color:#7b818c!important;text-align:center;cursor:pointer}',
      '#mq-sc #sc-days .sc-day b{display:block;font:700 14px/1.3 "Barlow",sans-serif!important;color:#C9CCD2!important;letter-spacing:.02em;white-space:nowrap}',
      '#mq-sc #sc-days .sc-day.on{border-bottom-color:#58C494!important;color:#fff!important}',
      '#mq-sc #sc-days .sc-day.on b{color:#fff!important;font-weight:800!important}',
      '#mq-sc .sc-arr{flex:0 0 32px;background:none;border:0;margin:0;padding:0;color:#C9CCD2;font:400 28px/1 "Barlow",sans-serif;cursor:pointer}',
      '#mq-sc .sc-pick{position:relative;flex:0 0 42px;display:flex;align-items:center;justify-content:center;color:#C9CCD2;border-left:1px solid #2C2F37;cursor:pointer;margin:0}',
      '#mq-sc .sc-pick input{position:absolute;inset:0;width:100%;height:100%;opacity:0;margin:0;padding:0;border:0;cursor:pointer}',
      '#mq-sc .sc-pick input::-webkit-calendar-picker-indicator{position:absolute;inset:0;width:100%;height:100%;opacity:0;cursor:pointer}',
      '@media (max-width:560px){#mq-sc .sc-arr{display:none}#mq-sc #sc-days .sc-day{flex-basis:20%}}',
      '@media (min-width:561px) and (max-width:900px){#mq-sc #sc-days .sc-day{flex-basis:calc(100% / 7)}}',
      '#mq-sc .sc-date{font:800 24px/1.15 "Big Shoulders Display",sans-serif;color:#fff;margin:14px 2px 0;letter-spacing:.2px}',
      '#mq-sc .sc-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(320px,100%),1fr));gap:0 10px;align-items:start}',
      '#mq-sc .sc-pre{display:flex;align-items:center;gap:12px}',
      '#mq-sc .sc-teams{flex:1;min-width:0}',
      '#mq-sc .sc-pre .sc-t .s{display:none}',
      '#mq-sc .sc-t .n .nm{white-space:normal;overflow:visible;text-overflow:clip}',
      '#mq-sc .sc-when{flex:0 0 auto;min-width:70px;text-align:right;border-left:1px solid #2C2F37;padding:6px 0 6px 12px}',
      '#mq-sc .sc-when b{display:block;font:700 15px "Barlow",sans-serif;color:#fff;white-space:nowrap}',
      '#mq-sc .sc-when span{display:block;margin-top:3px;font:600 12px "Barlow",sans-serif;color:#7b818c;max-width:110px}',
      '#mq-sc .sc-next{margin:14px 0 0;min-height:44px;padding:0 18px;background:none;border:1px solid #3E9B5F;border-radius:10px;color:#58C494;font:700 15px "Barlow",sans-serif;cursor:pointer}',
      '#mq-sc .sc-game{background:#1D2026!important;border:1px solid #2C2F37!important;border-radius:10px!important;margin-bottom:10px!important}',
      '#mq-sc .sc-tabs{gap:22px!important;border-bottom:1px solid #2C2F37;padding:0 14px}',
      '#mq-sc .sc-tab{flex:none!important;background:none!important;border:0!important;border-radius:0!important;border-bottom:2px solid transparent!important;padding:10px 0 9px!important;color:#7b818c!important;font:700 14px "Barlow",sans-serif!important}',
      '#mq-sc .sc-tab.on{background:none!important;color:#fff!important;border-bottom-color:#58C494!important}',
      '#mq-sc .sc-link{background:none;border:0;border-bottom:2px solid transparent;color:#7b818c;font:700 14px "Barlow",sans-serif;padding:4px 0;margin:0;cursor:pointer;flex:none}',
      '#mq-sc .sc-link.on{color:#fff;border-bottom-color:#3E9B5F}',
      '#mq-sc .sc-row{padding-bottom:8px}',
      '#mq-sc{max-width:760px;margin:0 auto}',
      '#mq-sc .sc-grid{display:block}',
      '#mq-sc .sc-card{background:#1D2026;border:1px solid #2C2F37;border-radius:14px;overflow:hidden;margin:12px 0 0}',
      '#mq-sc .sc-ch{display:flex;align-items:center;justify-content:space-between;padding:12px 14px 10px;border-bottom:1px solid #2C2F37;font:800 20px/1 "Big Shoulders Display",sans-serif;text-transform:uppercase;letter-spacing:.03em;color:#fff}',
      '#mq-sc .sc-ch button{background:none;border:0;margin:0;padding:4px 0;color:#58C494;font:700 14px "Barlow",sans-serif;cursor:pointer}',
      '#mq-sc .sc-ch.live{color:#E5533F}',
      '#mq-sc .sc-game{background:none!important;border:0!important;border-radius:0!important;margin:0!important;border-bottom:1px solid #2C2F37!important}',
      '#mq-sc .sc-card > .sc-game:last-child{border-bottom:0!important}',
      '#mq-sc .sc-body{padding:10px 0 10px 14px;display:block}',
      '#mq-sc .sc-ev{font:600 12px "Barlow",sans-serif;color:#8d929d;margin:0 14px 4px 0}',
      '#mq-sc .sc-line{display:flex;align-items:stretch}',
      '#mq-sc .sc-teams{flex:1;min-width:0}',
      '#mq-sc .sc-t{display:flex;align-items:center;gap:10px;padding:4px 0}',
      '#mq-sc .sc-t .lg{width:28px;height:28px;background:none!important;border-radius:4px}',
      '#mq-sc .sc-t .lg img{inset:0;width:28px;height:28px}',
      '#mq-sc .sc-t .lg.nologo{background:#2C2F37!important;border-radius:50%}',
      '#mq-sc .sc-t .n{flex:1;min-width:0;display:block;font:700 17px/1.2 "Barlow",sans-serif;color:#fff;white-space:normal;overflow:visible}',
      '#mq-sc .sc-t .n .r{font:500 11px "Barlow",sans-serif;color:#7b818c;margin-left:5px;vertical-align:top;white-space:nowrap}',
      '#mq-sc .sc-t .n .rk{font:700 11px "Barlow",sans-serif;color:#8d929d;margin-right:4px}',
      '#mq-sc .sc-t .n .ball{display:inline-block;margin:0 0 0 6px;vertical-align:-1px}',
      '#mq-sc .sc-t .s{font:700 22px/1 "Barlow",sans-serif;min-width:34px;text-align:right;color:#fff;font-variant-numeric:tabular-nums}',
      '#mq-sc .sc-t .w{width:8px;flex:none;color:#fff;font-size:9px;margin-left:-6px}',
      '#mq-sc .sc-t.lose .n,#mq-sc .sc-t.lose .s{color:#7b818c}',
      '#mq-sc .sc-when{flex:0 0 94px;min-width:0;margin-left:8px;border-left:1px solid #2C2F37;padding:0 8px;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;gap:3px}',
      '#mq-sc .sc-when b{font:700 13px/1.25 "Barlow",sans-serif;color:#fff;white-space:normal}',
      '#mq-sc .sc-when b.live{color:#E5533F}',
      '#mq-sc .sc-when span{margin:0;font:500 11px/1.25 "Barlow",sans-serif;color:#8d929d;max-width:100%;overflow-wrap:anywhere}',
      '#mq-sc .sc-when .sc-close{color:#58C494;font-weight:700}',
      /* one line of leagues, a slim date row, cards centered */
      '#mq-sc{max-width:980px;padding-top:0}',
      '#mq-sc #sc-lg,#mq-sc .sc-cal,#mq-sc .sc-f,#mq-sc .sc-empty,#mq-sc > .sc-sec,#mq-sc > .sc-game{max-width:640px;margin-left:auto!important;margin-right:auto!important}',
      'html body #mq-sc #sc-lg{display:flex!important;justify-content:space-between;gap:0!important;overflow:visible!important}',
      'html body #mq-sc #sc-lg .sc-chip{padding:8px 0 7px!important}',
      '#mq-sc #sc-days .sc-day{padding:7px 0 6px!important}',
      '#mq-sc .sc-cards{display:flex;flex-wrap:wrap;justify-content:center;align-items:flex-start;gap:10px;margin-top:10px}',
      '#mq-sc .sc-card{margin:0;width:100%;max-width:640px}',
      '#mq-sc .sc-ch{padding:9px 14px 8px;font-size:17px}',
      '#mq-sc .sc-body{padding:7px 0 7px 14px}',
      '#mq-sc .sc-t{padding:2px 0}',
      '#mq-sc .sc-t .lg,#mq-sc .sc-t .lg img{width:24px;height:24px}',
      '#mq-sc .sc-t .n{font-size:16px}',
      '#mq-sc .sc-t .s{font-size:19px}',
      /* one column, so there is never a hole between leagues */
      '#mq-sc .sc-cards{flex-direction:column;align-items:center;flex-wrap:nowrap}',
      /* league switcher and date tiles */
      'html body #mq-sc #sc-lg{background:#1D2026;border:1px solid #2C2F37!important;border-radius:999px;padding:3px!important;margin-bottom:8px!important}',
      'html body #mq-sc #sc-lg .sc-chip{flex:1 1 auto!important;border:0!important;border-radius:999px!important;padding:8px 2px!important;font:700 13px "Barlow",sans-serif!important;color:#9097A3!important}',
      'html body #mq-sc #sc-lg .sc-chip.on{background:#F4F4F1!important;color:#14161b!important}',
      'html body #mq-sc .sc-cal{border:0!important;gap:6px;align-items:stretch}',
      'html body #mq-sc #sc-days{gap:6px!important}',
      'html body #mq-sc #sc-days .sc-day{flex:0 0 calc((100% - 36px) / 7)!important;background:#1D2026!important;border:1px solid #2C2F37!important;border-radius:14px!important;padding:8px 0!important;font:600 11px/1.3 "Barlow",sans-serif!important;letter-spacing:.04em}',
      'html body #mq-sc #sc-days .sc-day b{font:800 19px/1.15 "Barlow",sans-serif!important;color:#fff!important}',
      'html body #mq-sc #sc-days .sc-day.on{background:#3E9B5F!important;border-color:#3E9B5F!important;color:#fff!important}',
      'html body #mq-sc .sc-pick{flex:0 0 44px;border:1px solid #2C2F37;border-radius:14px;background:#1D2026}',
      /* inside an opened game */
      'html body #mq-sc .sc-det{background:none!important;border-top:0!important;padding:0 10px 12px!important}',
      'html body #mq-sc .sc-tabs{background:#14161b;border:1px solid #2C2F37!important;border-radius:999px;padding:3px!important;gap:0!important;margin-bottom:10px}',
      'html body #mq-sc .sc-tab{flex:1 1 auto!important;border:0!important;border-radius:999px!important;padding:8px 4px!important;font:700 13px "Barlow",sans-serif!important;white-space:nowrap}',
      'html body #mq-sc .sc-tab.on{background:#3E9B5F!important;color:#fff!important}',
      'html body #mq-sc .sc-det table{background:#14161b;border-radius:12px;overflow:hidden}',
      'html body #mq-sc .sc-det td,html body #mq-sc .sc-det th{padding:9px 8px;border-bottom-color:#22252c}',
      '@media (max-width:560px){html body #mq-sc #sc-days .sc-day{flex-basis:calc((100% - 24px) / 5)!important}html body #mq-sc #sc-lg .sc-chip{font-size:11px!important}html body #mq-sc .sc-tab{font-size:12px!important}}',
      '@media (max-width:560px){html body #mq-sc #sc-lg .sc-chip{font-size:12px!important}}'
    ].join('');
    document.head.appendChild(s);
  }

  function build(){
    var wrap = document.querySelector('#page-schedule .wrap');
    if(!wrap) return false;
    root = document.getElementById('mq-sc');
    if(!root){ root = document.createElement('div'); root.id = 'mq-sc'; wrap.appendChild(root); }
    return true;
  }

  function head(){
    var h = '<div class="sc-row" id="sc-lg"><button class="sc-chip' + (st.lg < 0 ? ' on' : '') + '" data-lg="-1">Top</button>' + LG.map(function(l, i){ return '<button class="sc-chip' + (i === st.lg ? ' on' : '') + '" data-lg="' + i + '">' + l[0] + '</button>'; }).join('') + '</div>';
    return h;
  }
  var MON = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  function longDay(n){ return dayDate(n).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' }); }
  function offsetOf(d){ var t = new Date(); return Math.round((new Date(d.getFullYear(), d.getMonth(), d.getDate()) - new Date(t.getFullYear(), t.getMonth(), t.getDate())) / 864e5); }
  function days(){
    var out = '', names = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
    var from = Math.min(-14, st.day - 7), to = Math.max(28, st.day + 14);
    for(var n = from; n <= to; n++){
      var d = dayDate(n);
      out += '<button class="sc-day' + (n === st.day ? ' on' : '') + '" data-day="' + n + '" aria-label="' + MON[d.getMonth()] + ' ' + d.getDate() + '">' + (n === 0 ? 'Today' : names[d.getDay()]) + '<b>' + (d.getDate() === 1 ? MON[d.getMonth()] + ' ' : '') + d.getDate() + '</b></button>';
    }
    var sel = dayDate(st.day), iso = sel.getFullYear() + '-' + ('0' + (sel.getMonth() + 1)).slice(-2) + '-' + ('0' + sel.getDate()).slice(-2);
    return '<div class="sc-cal"><button class="sc-arr" data-scroll="-1" aria-label="Earlier dates">\u2039</button><div class="sc-row" id="sc-days">' + out + '</div><button class="sc-arr" data-scroll="1" aria-label="Later dates">\u203a</button>' +
      '<label class="sc-pick" aria-label="Pick a date"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/></svg><input type="date" id="sc-date" value="' + iso + '"></label></div>';
  }
  /* keep the date row where the player left it; center it when the chosen day changes */
  function placeDays(){
    var row = document.getElementById('sc-days'); if(!row) return;
    var on = row.querySelector('.sc-day.on');
    if(on && (st.centered !== st.day || st.rowX == null) && row.clientWidth){ row.scrollLeft = on.offsetLeft - row.offsetLeft - (row.clientWidth - on.offsetWidth) / 2; st.centered = st.day; st.rowX = row.scrollLeft; }
    else if(st.rowX != null) row.scrollLeft = st.rowX;
    row.addEventListener('scroll', function(){ st.rowX = row.scrollLeft; }, { passive: true });
  }
  /* on an empty day, offer the next day that has games */
  function findNext(){
    var lg = st.lg, day = st.day, key = lg + '|' + day;
    if(lg < 0 || (st.next && st.next.key === key)) return;
    st.next = { key: key, day: null };
    /* one day at a time: the same request the page already uses */
    (function step(i){
      if(i > 14 || st.lg + '|' + st.day !== key) return;
      get(B + LG[lg][1] + '/scoreboard?dates=' + ymd(dayDate(day + i))).then(function(j){
        if(!(j.events || []).length) return step(i + 1);
        if(st.lg + '|' + st.day === key){ st.next.day = day + i; paint(true); }
      }).catch(function(){});
    })(1);
  }
  function filters(){
    if(st.lg < 0) return '';
    return '<div class="sc-row sc-f"><button class="sc-link' + (st.mode === 'stand' ? ' on' : '') + '" data-mode="' + (st.mode === 'stand' ? 'scores' : 'stand') + '" style="margin-left:auto">' + (st.mode === 'stand' ? 'Back to scores' : 'Standings') + '</button></div>';
  }

  function comp(ev){ return (ev.competitions && ev.competitions[0]) || {}; }
  function teamOf(c, side){ var t = (c.competitors || []).filter(function(x){ return x.homeAway === side; })[0] || {}; return t; }
  function isLive(ev){ return ev.status && ev.status.type && ev.status.type.state === 'in'; }
  function isClose(ev){
    if(!isLive(ev)) return false;
    var c = comp(ev), a = +teamOf(c, 'home').score, b = +teamOf(c, 'away').score, p = ev.status.period || 1;
    var diff = Math.abs(a - b), lg = lgOf(ev);
    if(lg.indexOf('basketball') === 0) return p >= 4 && diff <= 6;
    if(lg.indexOf('football') === 0) return p >= 4 && diff <= 8;
    if(lg.indexOf('hockey') === 0) return p >= 3 && diff <= 1;
    return p >= 2 && diff <= 1;
  }
  function isMine(ev){
    var c = comp(ev);
    return ['home','away'].some(function(s){ var t = teamOf(c, s).team; return t && favs.indexOf(t.id) > -1; });
  }
  function statusText(ev){
    var s = ev.status || {}, t = s.type || {};
    if(t.state === 'pre'){ return new Date(ev.date).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }); }
    return t.shortDetail || t.detail || '';
  }

  var BALL = '<svg class="ball" viewBox="0 0 24 14" width="16" height="10" aria-label="Has the ball"><ellipse cx="12" cy="7" rx="11" ry="6" fill="#8a5a2b" stroke="#fff" stroke-width="1.2"/><path d="M8 7h8M10 5v4M12 5v4M14 5v4" stroke="#fff" stroke-width="1"/></svg>';
  var lastPoss = {};
  function possId(c){
    var s = c.situation || {}, k = c.id || (c.competitors || []).map(function(x){ return x.id; }).join('-');
    var v = s.possession || (s.lastPlay && s.lastPlay.team && s.lastPlay.team.id) || lastPoss[k] || '';
    if(v) lastPoss[k] = v;
    return v + '';
  }
  function hasBall(c, tm){ return c.__state === 'in' && lgFootball(c) && possId(c) === (tm.id + ''); }
  function lgFootball(c){ return !!(c.situation && (c.situation.down != null || c.situation.possession || c.situation.downDistanceText || c.situation.possessionText)); }
  function logoUrl(u){ return u ? u.replace('/500/', '/500-dark/') : ''; }
  function teamRow(c, side, final){
    var t = teamOf(c, side), tm = t.team || {};
    var rec = (t.records && t.records[0] && t.records[0].summary) || '';
    var lose = final && t.winner === false;
    var rank = t.curatedRank && t.curatedRank.current > 0 && t.curatedRank.current <= 25 ? t.curatedRank.current : 0;
    var col = tcol(t), initials = esc(tm.abbreviation || '');
    /* the app never loads real team logos (store rules): it shows the team's initials in the team color */
    var app = window.__mqInApp || document.documentElement.classList.contains('mq-in-app');
    var img = tm.logo && !app ? '<img src="' + esc(logoUrl(tm.logo)) + '" alt="" loading="lazy" onerror="if(!this.dataset.f){this.dataset.f=1;this.src=\'' + esc(tm.logo) + '\'}else{this.parentNode.classList.add(\'nologo\');this.remove()}">' : '';
    return '<div class="sc-t' + (lose ? ' lose' : '') + '" style="--tc:' + col + '">' +
      '<span class="lg' + (img ? '' : ' nologo') + '"><b>' + initials + '</b>' + img + '</span>' +
      '<span class="n">' + (rank ? '<span class="rk">' + rank + '</span>' : '') + '<span class="nm">' + esc(tm.shortDisplayName || tm.displayName || '') + '</span>' + (rec ? '<span class="r">' + esc(rec) + '</span>' : '') + (hasBall(c, tm) ? BALL : '') + '</span>' +
      '<span class="s">' + esc(t.score != null && (ev_state(c) !== 'pre') ? t.score : '') + '</span>' +
      '<span class="w" aria-label="' + (final && t.winner ? 'Winner' : '') + '">' + (final && t.winner ? '\u25c0' : '') + '</span></div>';
  }
  function ev_state(c){ return c.__state; }


  function tcol(t){ var c = t && t.team && t.team.color; return c && /^[0-9a-f]{6}$/i.test(c) ? '#' + c : '#2C2F37'; }
  function fieldHtml(ev){
    var c = comp(ev), sit = c.situation;
    if(!sit || lgOf(ev).indexOf('football') !== 0) return '';
    var away = teamOf(c, 'away'), home = teamOf(c, 'home');
    var txt = sit.possessionText || sit.shortDownDistanceText || '';
    var m = String(sit.possessionText || '').match(/^([A-Z&]+)\s+(\d+)$/) || String(sit.downDistanceText || '').match(/at ([A-Z&]+)\s+(\d+)$/);
    if(!m && /(^|at )50$/.test(sit.possessionText || sit.downDistanceText || '')) m = ['', home.team && home.team.abbreviation, '50'];
    var ab = away.team && away.team.abbreviation, hb = home.team && home.team.abbreviation;
    var poss = possId(c);
    var posTeam = poss === (away.team && away.team.id) ? away : (poss === (home.team && home.team.id) ? home : null);
    var pos = null;
    if(m){ var n = +m[2]; pos = (m[1] === ab) ? n : (m[1] === hb ? 100 - n : null); }
    var W = 340, H = 96, EZ = 26, FW = W - 2 * EZ, X = function(y){ return EZ + FW * y / 100; }, MID = 58;
    var svg = '<svg viewBox="0 0 ' + W + ' ' + H + '" width="100%" role="img" aria-label="Field position" style="display:block;margin-top:8px;border-radius:10px;background:#1b2b24">';
    var endZone = function(x, team, name, turn){
      return '<rect x="' + x + '" y="0" width="' + EZ + '" height="' + H + '" fill="' + tcol(team) + '" fill-opacity=".8"/><text x="' + (x + EZ / 2) + '" y="' + (H / 2) + '" fill="#fff" font-size="9" font-weight="700" text-anchor="middle" dominant-baseline="middle" transform="rotate(' + turn + ' ' + (x + EZ / 2) + ' ' + (H / 2) + ')">' + esc(name) + '</text>';
    };
    svg += endZone(0, away, ab, -90) + endZone(W - EZ, home, hb, 90);
    for(var y = 10; y <= 90; y += 10){
      svg += '<line x1="' + X(y) + '" y1="0" x2="' + X(y) + '" y2="' + H + '" stroke="#fff" stroke-width=".6" stroke-opacity="' + (y === 50 ? '.3' : '.1') + '"/>';
      svg += '<text x="' + X(y) + '" y="' + (H - 5) + '" fill="#fff" fill-opacity=".35" font-size="7" text-anchor="middle">' + (y <= 50 ? y : 100 - y) + '</text>';
    }
    var pill = function(cx, label){
      var w = Math.max(48, label.length * 6 + 12), x = Math.max(EZ + 4, Math.min(W - EZ - 4 - w, cx - w / 2));
      return '<rect x="' + x + '" y="10" width="' + w + '" height="15" rx="7.5" fill="#fff"/><text x="' + (x + w / 2) + '" y="20.5" fill="#14161b" font-size="8.5" font-weight="800" text-anchor="middle">' + esc(label) + '</text>';
    };
    var tag = posTeam ? ((posTeam.team && posTeam.team.abbreviation) || '') + ' BALL' : '';
    if(pos != null){
      var dir = posTeam === home ? -1 : 1, d = posTeam ? (+sit.distance || 0) : 0;
      var bx = X(pos), fx = X(Math.max(0, Math.min(100, pos + dir * d)));
      if(d > 0 && !(sit.shortDownDistanceText || '').match(/goal/i)) svg += '<line x1="' + fx + '" y1="0" x2="' + fx + '" y2="' + H + '" stroke="#58C494" stroke-width="1.5"/>';
      svg += '<line x1="' + bx + '" y1="0" x2="' + bx + '" y2="' + H + '" stroke="#5ea0ff" stroke-width="1.5"/>';
      svg += '<ellipse cx="' + bx + '" cy="' + MID + '" rx="7" ry="4.3" fill="#8a5a2b" stroke="#fff" stroke-width="1"/>';
      if(posTeam){
        var ax = bx + dir * 11;
        svg += '<path d="M' + (ax + dir * 6) + ' ' + MID + ' L' + ax + ' ' + (MID - 4) + ' L' + ax + ' ' + (MID + 4) + ' Z" fill="#fff" fill-opacity=".85"/>' + pill(bx, tag);
      }
    } else if(posTeam){
      /* between plays there is no yard line: still show who has it */
      svg += '<ellipse cx="' + (W / 2) + '" cy="' + MID + '" rx="7" ry="4.3" fill="#8a5a2b" stroke="#fff" stroke-width="1"/>' + pill(W / 2, tag);
    }
    svg += '</svg>';
    var dd = sit.downDistanceText || sit.shortDownDistanceText || '';
    var who = posTeam ? ((posTeam.team && posTeam.team.shortDisplayName) || '') + ' ball' : '';
    var line = [dd, who && (dd ? '' : '') + who].filter(Boolean).join(' \u00b7 ');
    var lp = sit.lastPlay && sit.lastPlay.text ? '<div class="sc-play" style="border:0;padding:6px 0 0">' + esc(sit.lastPlay.text) + '</div>' : '';
    return '<div style="max-width:340px;margin:0 auto;padding:0 12px 10px">' + svg + '<div style="display:flex;justify-content:space-between;margin-top:6px;font:700 13px Barlow,sans-serif"><span>' + esc(line) + '</span>' + (sit.isRedZone ? '<span style="color:#E5533F">Red zone</span>' : '') + '</div>' + lp + '</div>';
  }

  function gameHtml(ev){
    var c = comp(ev), state = ev.status.type.state; c.__state = state;
    var final = state === 'post', live = state === 'in';
    var net = (c.broadcasts && c.broadcasts[0] && c.broadcasts[0].names && c.broadcasts[0].names[0]) || '';
    var name = (c.notes && c.notes[0] && c.notes[0].headline) || '';
    if(live && st.lg < 0) name = LG[ev.__lg][0] + (name ? ' \u00b7 ' + name : '');
    var dd = live && c.situation ? (c.situation.shortDownDistanceText || '') : '';
    var when = '<b' + (live ? ' class="live"' : '') + '>' + esc(statusText(ev)) + '</b>' + (dd ? '<span>' + esc(dd) + '</span>' : '') +
      (isClose(ev) ? '<span class="sc-close">Close game</span>' : '') + (!final && net ? '<span>' + esc(net.replace('NBA League Pass', 'League Pass')) + '</span>' : '');
    var rows = teamRow(c, 'away', final) + teamRow(c, 'home', final);
    var open = st.open === ev.id, extra = '';
    if(open){
      var sm = st.sum[ev.id];
      if(live) extra += fieldHtml(ev);
      if(live && sm && sm.wp != null) extra += '<div class="sc-wp" title="Win probability" style="margin-bottom:12px"><i style="width:' + (100 - sm.wp) + '%;background:#5a6b8c"></i><i style="width:' + sm.wp + '%;background:#3E9B5F"></i></div>';
      extra += '<div class="sc-det" data-det="' + esc(ev.id) + '">' + detailHtml(ev) + '</div>';
    }
    return '<div class="sc-game" data-id="' + esc(ev.id) + '"><div class="sc-body" role="button" tabindex="0" aria-expanded="' + open + '" data-open="' + esc(ev.id) + '">' + (name ? '<div class="sc-ev">' + esc(name) + '</div>' : '') + '<div class="sc-line"><div class="sc-teams">' + rows + '</div><div class="sc-when">' + when + '</div></div></div>' + extra + '</div>';
  }

  function detailHtml(ev){
    var sm = st.sum[ev.id];
    var tabs = [['sum','Game'],['leaders','Leaders'],['stats','Team stats'],['plays','Plays']];
    if(lgOf(ev).indexOf('basketball') === 0) tabs.splice(3, 0, ['shots','Shots']);
    var h = '<div class="sc-tabs">' + tabs.map(function(t){ return '<button class="sc-tab' + (st.tab === t[0] ? ' on' : '') + '" data-tab="' + t[0] + '">' + t[1] + '</button>'; }).join('') + '</div>';
    if(!sm){ return h + '<div class="sc-empty">Loading…</div>'; }
    if(sm.err){ return h + '<div class="sc-empty">Details are not available for this game yet.</div>'; }
    if(st.tab === 'sum'){
      var c = comp(ev), a = teamOf(c, 'away'), hm = teamOf(c, 'home');
      var la = (a.linescores || []).map(function(x){ return x.displayValue != null ? x.displayValue : x.value; });
      var lh = (hm.linescores || []).map(function(x){ return x.displayValue != null ? x.displayValue : x.value; });
      var n = Math.max(la.length, lh.length);
      if(!n) return h + '<div class="sc-empty">The line score shows once the game starts.</div>';
      var t = '<table><tr><th></th>';
      var lp = lgOf(ev), reg = lp.indexOf('hockey') === 0 ? 3 : (lp.indexOf('mens-college') > -1 ? 2 : (lp.indexOf('basketball') === 0 || lp.indexOf('football') === 0 ? 4 : 99));
      for(var i = 0; i < n; i++) t += '<th>' + (i < reg ? i + 1 : 'OT') + '</th>';
      t += '<th>T</th></tr>';
      [['away', a, la], ['home', hm, lh]].forEach(function(r){
        t += '<tr><td>' + esc((r[1].team || {}).abbreviation) + '</td>';
        for(var j = 0; j < n; j++) t += '<td>' + esc(r[2][j] != null ? r[2][j] : '') + '</td>';
        t += '<td><b>' + esc(r[1].score) + '</b></td></tr>';
      });
      t += '</table>';
      if(sm.venue) t += '<div class="sc-note">' + esc(sm.venue) + '</div>';
      return h + t;
    }
    if(st.tab === 'leaders'){
      if(!sm.leaders || !sm.leaders.length) return h + '<div class="sc-empty">Leaders show once the game starts.</div>';
      var who = [], by = {};
      sm.leaders.forEach(function(x){
        var k = x.team + '|' + x.name;
        if(!by[k]){ by[k] = { name: x.name, team: x.team, img: x.img, all: [] }; who.push(by[k]); }
        by[k].all.push('<b>' + esc(x.val) + '</b> ' + esc(x.cat));
      });
      return h + who.map(function(x){
        return '<div class="sc-lead">' + (x.img ? '<img src="' + esc(x.img) + '" alt="" loading="lazy">' : '<img alt="">') +
          '<div class="a">' + esc(x.name) + ' <em>' + esc(x.team) + '</em><span>' + x.all.join(' \u00b7 ') + '</span></div></div>';
      }).join('');
    }
    if(st.tab === 'stats'){
      if(!sm.stats || !sm.stats.length) return h + '<div class="sc-empty">Team stats show once the game starts.</div>';
      return h + sm.stats.map(function(x){
        return '<div class="sc-bar"><span class="l">' + esc(x.a) + '</span><span class="m">' + esc(x.label) + '</span><span class="rr">' + esc(x.h) + '</span></div>';
      }).join('') + '<div class="sc-note">' + esc(sm.statNames || '') + '</div>';
    }
    if(st.tab === 'shots'){
      if(!sm.shots || !sm.shots.length) return h + '<div class="sc-empty">The shot chart shows once the game starts.</div>';
      var c2 = comp(ev), aw = teamOf(c2, 'away'), hm2 = teamOf(c2, 'home');
      var cw = 340, ch = 182;
      var sv = '<svg viewBox="0 0 ' + cw + ' ' + ch + '" width="100%" role="img" aria-label="Shot chart" style="display:block;border-radius:8px;background:#2a2118">';
      sv += '<rect x="2" y="2" width="' + (cw - 4) + '" height="' + (ch - 4) + '" fill="none" stroke="#fff" stroke-opacity=".4"/><line x1="' + (cw / 2) + '" y1="2" x2="' + (cw / 2) + '" y2="' + (ch - 2) + '" stroke="#fff" stroke-opacity=".4"/><circle cx="' + (cw / 2) + '" cy="' + (ch / 2) + '" r="22" fill="none" stroke="#fff" stroke-opacity=".4"/>';
      sv += '<rect x="2" y="' + (ch / 2 - 30) + '" width="62" height="60" fill="none" stroke="#fff" stroke-opacity=".4"/><rect x="' + (cw - 64) + '" y="' + (ch / 2 - 30) + '" width="62" height="60" fill="none" stroke="#fff" stroke-opacity=".4"/>';
      sm.shots.forEach(function(p){
        var px = Math.max(4, Math.min(cw - 4, p.y / 94 * cw)), py = Math.max(4, Math.min(ch - 4, p.x / 50 * ch));
        sv += p.made ? '<circle cx="' + px.toFixed(1) + '" cy="' + py.toFixed(1) + '" r="3.2" fill="#3E9B5F"/>' : '<path d="M' + (px - 2.5).toFixed(1) + ' ' + (py - 2.5).toFixed(1) + 'l5 5m0 -5l-5 5" stroke="#E5533F" stroke-width="1.4"/>';
      });
      sv += '</svg>';
      return h + sv + '<div class="sc-note">Green = made, red x = missed. Every shot this game.</div>';
    }
    if(!sm.plays || !sm.plays.length) return h + '<div class="sc-empty">Plays show once the game starts.</div>';
    return h + sm.plays.map(function(p){ return '<div class="sc-play"><b>' + esc(p.t) + '</b>' + esc(p.x) + '</div>'; }).join('');
  }

  function loadSummary(ev){
    var lgp = lgOf(ev);
    return get(B + lgp + '/summary?event=' + encodeURIComponent(ev.id)).then(function(j){
      var o = { };
      var hd = (j.header && j.header.competitions && j.header.competitions[0]) || {};
      o.venue = (j.gameInfo && j.gameInfo.venue && j.gameInfo.venue.fullName) || '';
      var wpArr = j.winprobability || [];
      if(wpArr.length){ o.wp = Math.round(wpArr[wpArr.length - 1].homeWinPercentage * 100); }
      o.leaders = [];
      (j.leaders || []).forEach(function(t){
        (t.leaders || []).slice(0, 3).forEach(function(cat){
          var l = (cat.leaders || [])[0]; if(!l || !l.athlete) return;
          o.leaders.push({ name: l.athlete.displayName, img: l.athlete.headshot && l.athlete.headshot.href, team: (t.team && t.team.abbreviation) || '', cat: cat.displayName || cat.name || '', val: l.displayValue || '' });
        });
      });
      var teams = (j.boxscore && j.boxscore.teams) || [];
      o.stats = [];
      if(teams.length === 2){
        var away = teams.filter(function(t){ return t.homeAway === 'away'; })[0] || teams[0];
        var home = teams.filter(function(t){ return t.homeAway === 'home'; })[0] || teams[1];
        (home.statistics || []).forEach(function(s, i){
          var m = (away.statistics || []).filter(function(x){ return x.name === s.name; })[0];
          if(m && o.stats.length < 14) o.stats.push({ label: s.label || s.name, a: m.displayValue, h: s.displayValue });
        });
        o.statNames = ((away.team && away.team.abbreviation) || '') + ' left, ' + ((home.team && home.team.abbreviation) || '') + ' right';
      }
      o.shots = [];
      (j.plays || []).forEach(function(p){
        var co = p.coordinate;
        if(p.shootingPlay && co && co.x > -50 && co.y > -50 && co.x < 200 && co.y < 200) o.shots.push({ x: co.x, y: co.y, made: !!p.scoringPlay, team: p.team && p.team.id });
      });
      var pl = j.plays || (j.drives && j.drives.current && j.drives.current.plays) || [];
      o.plays = pl.slice(-12).reverse().map(function(p){
        return { t: ((p.period && p.period.displayValue) || '') + (p.clock && p.clock.displayValue ? ' \u00b7 ' + p.clock.displayValue : ''), x: p.text || '' };
      });
      st.sum[ev.id] = o;
    }).catch(function(){ st.sum[ev.id] = { err: 1 }; });
  }

  function renderScores(){
    var evs = (st.data && st.data.events) || [];
    var h = days();
    var list = evs.filter(function(ev){
      if(st.filter === 'live') return isLive(ev);
      if(st.filter === 'close') return isClose(ev);
      if(st.filter === 'mine') return isMine(ev);
      return true;
    });
    if(!st.data){ h += '<div class="sc-empty">Loading…</div>'; }
    else if(!list.length){
      findNext();
      var nx = st.next && st.next.key === st.lg + '|' + st.day ? st.next.day : null;
      h += '<div class="sc-empty">No ' + (st.lg < 0 ? '' : LG[st.lg][0] + ' ') + 'games this day.' + (st.lg >= 0 ? '<br><button class="sc-link" data-mode="stand" style="margin-top:12px">Standings</button>' : '') + (nx != null ? '<br><button class="sc-next" data-day="' + nx + '">Next games: ' + esc(longDay(nx)) + '</button>' : '') + '</div>';
    } else {
      var order = { in: 0, pre: 1, post: 2 };
      list.sort(function(a, b){ var d = order[a.status.type.state] - order[b.status.type.state]; return d || (new Date(a.date) - new Date(b.date)); });
      var card = function(title, games, more, cls){
        var link = more === 'stand' ? '<button data-mode="stand">Standings</button>' : (more != null ? '<button data-lg="' + more + '">See all</button>' : '');
        return '<div class="sc-card"><div class="sc-ch' + (cls || '') + '"><span>' + title + '</span>' + link + '</div>' + games.map(gameHtml).join('') + '</div>';
      };
      h += '<div class="sc-cards">';
      if(st.lg < 0){
        var on = list.filter(isLive);
        if(on.length) h += card('Live now', on, null, ' live');
        LG.forEach(function(l, i){
          var g = list.filter(function(ev){ return ev.__lg === i && !isLive(ev); });
          if(g.length) h += card(l[0], g.slice(0, 5), i);
        });
      } else {
        var first = true;
        [['in', 'Live now', ' live'], ['pre', 'Upcoming'], ['post', 'Final']].forEach(function(sec){
          var g = list.filter(function(ev){ return ev.status.type.state === sec[0]; });
          if(g.length){ h += card(sec[1], g, first ? 'stand' : null, sec[2]); first = false; }
        });
      }
      h += '</div>';
    }
    return h;
  }

  function renderStand(){
    if(!st.data) return '<div class="sc-empty">Loading…</div>';
    var groups = (st.data.children || []);
    if(!groups.length) return '<div class="sc-empty">Standings are not available for this league.</div>';
    var h = '';
    groups.forEach(function(g){
      var entries = (g.standings && g.standings.entries) || [];
      if(!entries.length) return;
      var cols = [];
      var first = entries[0].stats || [];
      ['wins','losses','ties','otLosses','points','winPercent','gamesBehind','streak','pointsFor','pointsAgainst'].forEach(function(k){
        var s = first.filter(function(x){ return x.name === k; })[0];
        if(s && cols.length < 4) cols.push([k, s.shortDisplayName || s.abbreviation || k]);
      });
      h += '<div class="sc-sec">' + esc(g.name || '') + '</div><div class="sc-game" style="padding:6px 10px"><table><tr><th></th>' + cols.map(function(c){ return '<th>' + esc(c[1]) + '</th>'; }).join('') + '</tr>';
      entries.forEach(function(e, i){
        h += '<tr><td>' + (i + 1) + '. ' + esc(e.team && (e.team.abbreviation || e.team.shortDisplayName)) + '</td>' +
          cols.map(function(c){ var s = (e.stats || []).filter(function(x){ return x.name === c[0]; })[0]; return '<td>' + esc(s ? s.displayValue : '') + '</td>'; }).join('') + '</tr>';
      });
      h += '</table></div>';
    });
    return h || '<div class="sc-empty">Standings are not available for this league.</div>';
  }

  function paint(keepScroll){
    if(!root) return;
    var y = window.scrollY;
    ['sched-title','sched-chips','sched-days','sched-list'].forEach(function(id){ var e = document.getElementById(id); if(e) e.style.setProperty('display','none','important'); });
    ['sched-title','sched-chips','sched-days','sched-list'].forEach(function(i){ var e = document.getElementById(i); if(e) e.style.setProperty('display','none','important'); });
    root.innerHTML = head() + (st.mode === 'stand' ? filters() + renderStand() : renderScores());
    placeDays();
    if(keepScroll) window.scrollTo(0, y);
  }

  function load(){
    var lgp = st.lg < 0 ? '' : LG[st.lg][1], my = st.lg + '|' + st.day + '|' + st.mode;
    st.data = null; paint();
    (st.mode === 'stand' ? get(BV2 + lgp + '/standings') : fetchDay(st.lg, st.day)).then(function(j){
      if(my !== st.lg + '|' + st.day + '|' + st.mode) return;
      st.data = j; paint(true);
      if(st.want){
        var w = st.want; st.want = null;
        var hit = (j.events || []).filter(function(e){ var names = (comp(e).competitors || []).map(function(c){ return c.team && c.team.abbreviation; }); return w.teams.every(function(a){ return names.indexOf(a) > -1; }); })[0];
        if(!hit){ w.miss(); return; }
        st.open = hit.id; st.tab = tabFor(hit.id); paint(true);
        var el = root.querySelector('[data-open="' + hit.id + '"]'); if(el) el.scrollIntoView({ block: 'nearest' });
      }
      if(st.open){ var ev = (j.events || []).filter(function(e){ return e.id === st.open; })[0]; if(ev) loadSummary(ev).then(function(){ paint(true); }); }
    }).catch(function(){ st.data = { events: [], children: [] }; paint(true); });
  }

  /* before a game starts there is no line score, so open on the leaders */
  function tabFor(id){ var e = ((st.data && st.data.events) || []).filter(function(x){ return x.id === id; })[0]; return e && e.status.type.state === 'pre' ? 'leaders' : 'sum'; }
  /* the top strip opens its game right here in the list */
  window.mqScoresOpen = function(teams, miss){
    if(!build()) return miss();
    st.mode = 'scores'; st.lg = -1; st.day = 0; st.open = null; st.sum = {}; st.want = { teams: teams, miss: miss }; load();
  };

  function refresh(){
    if(st.mode !== 'scores' || !st.data || document.hidden) return;
    var pg = document.getElementById('page-schedule');
    if(!pg || pg.style.display === 'none') return;
    var evs = st.data.events || [];
    if(!evs.some(isLive)) return;
    var my = st.lg + '|' + st.day;
    fetchDay(st.lg, st.day).then(function(j){
      if(my !== st.lg + '|' + st.day) return;
      st.data = j;
      var ev = st.open && (j.events || []).filter(function(e){ return e.id === st.open; })[0];
      var jobs = [];
      (j.events || []).filter(isLive).slice(0, 12).forEach(function(e){ jobs.push(loadSummary(e)); });
      Promise.all(jobs).then(function(){ paint(true); });
    }).catch(function(){});
  }

  function onClick(e){
    var t = e.target.closest('button,[data-open]'); if(!t || !root.contains(t)) return;
    if(t.dataset.scroll){ var row = document.getElementById('sc-days'); if(row) row.scrollBy({ left: +t.dataset.scroll * row.clientWidth, behavior: 'smooth' }); return; }
    if(t.dataset.lg != null){ st.lg = +t.dataset.lg; if(st.lg < 0) st.mode = 'scores'; st.open = null; window.scrollTo(0, 0); st.sum = {}; load(); return; }
    if(t.dataset.mode){ st.mode = t.dataset.mode; st.open = null; load(); return; }
    if(t.dataset.day != null){ st.day = +t.dataset.day; st.open = null; st.sum = {}; load(); return; }
    if(t.dataset.f){ st.filter = t.dataset.f; if(st.mode === 'stand'){ st.mode = 'scores'; load(); } else paint(true); return; }
    if(t.dataset.fav){
      e.stopPropagation();
      var i = favs.indexOf(t.dataset.fav); if(i > -1) favs.splice(i, 1); else favs.push(t.dataset.fav);
      saveFavs(); paint(true); return;
    }
    if(t.dataset.tab){ st.tab = t.dataset.tab; paint(true); return; }
    if(t.dataset.open){
      var id = t.dataset.open;
      if(st.open === id){ st.open = null; paint(true); return; }
      st.open = id; st.tab = tabFor(id); paint(true);
      var ev = ((st.data && st.data.events) || []).filter(function(x){ return x.id === id; })[0];
      if(ev && !st.sum[id]) loadSummary(ev).then(function(){ paint(true); });
    }
  }

  function start(){
    css();
    if(!build()) return;
    if(!root.__bound){
      root.addEventListener('click', onClick);
      root.addEventListener('change', function(e){
        if(e.target.id !== 'sc-date' || !e.target.value) return;
        var v = e.target.value.split('-'); st.day = offsetOf(new Date(+v[0], v[1] - 1, +v[2])); st.open = null; st.sum = {}; load();
      });
      root.__bound = true;
    }
    if(!st.data) load(); else paint(true);
    if(!st.timer) st.timer = setInterval(refresh, 20000);
  }

  window.__mqScoresDbg = { fieldHtml: function(ev, i){ st.lg = i == null ? st.lg : i; return fieldHtml(ev); } };

  function init(){
    var pg = document.getElementById('page-schedule');
    if(!pg) return;
    document.querySelectorAll('[data-page="schedule"]').forEach(function(b){ [].forEach.call(b.childNodes, function(n){ if(n.nodeType === 3 && /Schedule/.test(n.nodeValue)) n.nodeValue = n.nodeValue.replace('Schedule', 'Scores'); }); if(!b.children.length && /^\s*Schedule\s*$/.test(b.textContent)) b.textContent = 'Scores'; });
    if(pg.style.display !== 'none') start();
    new MutationObserver(function(){ if(pg.style.display !== 'none') start(); }).observe(pg, { attributes: true, attributeFilter: ['style', 'class'] });
    document.addEventListener('click', function(e){ var b = e.target.closest && e.target.closest('[data-page="schedule"]'); if(b) setTimeout(start, 50); });
  }
  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
