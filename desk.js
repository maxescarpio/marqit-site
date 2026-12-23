// Computer layout (owner, Dec 17): tabs beside the logo, news in a right column.
(function(){
  if(window.__mqDesk) return; window.__mqDesk = true;
  var wide = window.matchMedia('(min-width:900px)'), roomy = window.matchMedia('(min-width:1100px)');
  var tabs = document.querySelector('.pagenav'), wrap = document.querySelector('nav > .wrap'), logo = document.getElementById('nav-home-link');
  var home = tabs && tabs.parentNode, after = tabs && tabs.nextSibling;

  function place(){
    if(!tabs || !wrap || !logo) return;
    if(wide.matches){
      if(tabs.parentNode !== wrap){
        var at = logo; while(at.parentNode !== wrap) at = at.parentNode;
        wrap.insertBefore(tabs, at.nextSibling);
      }
    } else if(tabs.parentNode === wrap) home.insertBefore(tabs, after);
    document.documentElement.classList.toggle('mq-desk', tabs.parentNode === wrap);
  }

  var holdUntil = Date.now() + 8000;
  function news(){
    var box = document.getElementById('daily-questions-container'), track = document.getElementById('news-ticker-track');
    var col = document.getElementById('mq-news-col');
    if(!box || !track) return;
    var host = box.parentNode, seen = {}, items = [];
    [].some.call(track.querySelectorAll('.news-ticker-item'), function(a){
      var t = (a.textContent || '').trim();
      if(t && !seen[t]){ seen[t] = 1; items.push(a); }
      return items.length >= 8;
    });
    // Hold the column's space from the first paint so the questions never jump when the news arrives.
    var on = roomy.matches && (items.length > 0 || Date.now() < holdUntil);
    document.documentElement.classList.toggle('mq-newscol', on && !!box.offsetParent);
    host.classList.toggle('mq-has-col', on);
    if(!on){ if(col) col.remove(); return; }
    var key = items.map(function(a){ return a.textContent.trim(); }).join('|');
    if(col && col.getAttribute('data-key') === key) return;
    if(col) col.remove();
    col = document.createElement('aside');
    col.id = 'mq-news-col'; col.setAttribute('data-key', key); col.innerHTML = '<h3>News</h3>';
    items.forEach(function(a){
      var c = a.cloneNode(true);
      if(!c.getAttribute('href')) c.addEventListener('click', function(){ a.click(); });
      col.appendChild(c);
    });
    host.appendChild(col);
  }

  function run(){ place(); news(); }
  wide.addEventListener('change', run); roomy.addEventListener('change', run);
  run(); setInterval(news, 2000);
  var tr = document.getElementById('news-ticker-track');
  if(tr) new MutationObserver(function(){ setTimeout(news, 0); }).observe(tr, { childList: true });
})();
