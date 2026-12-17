// Owner changes, Dec 17 (v2): Profile and Menu in the bottom bar, buddies only, shorter prize line.
(function(){
  if(window.__mqV2) return; window.__mqV2 = true;
  var $ = function(id){ return document.getElementById(id); };
  var row = document.querySelector('.pagenav .pagenav-row');

  function tab(id, label, act){
    if(!row || $(id)) return;
    var b = document.createElement('button');
    b.type = 'button'; b.id = id; b.className = 'pagenav-tab'; b.textContent = label;
    b.addEventListener('click', function(e){ e.stopPropagation(); e.preventDefault(); act(); });
    row.appendChild(b);
  }
  function signedIn(){ var s = $('nav-signed-in'); return !!s && s.style.display !== 'none'; }
  tab('mq-tab-profile', 'Profile', function(){ var b = $(signedIn() ? 'profile-circle-btn' : 'nav-signup-btn'); if(b) b.click(); });
  tab('mq-tab-menu', 'Menu', function(){ var b = $('hamburger-btn'); if(b) b.click(); });

  var menu = $('hamburger-menu');
  if(menu && window.matchMedia('(max-width:899px)').matches){
    document.body.appendChild(menu);
    var out = document.createElement('button');
    out.type = 'button'; out.textContent = 'Sign out';
    var first = menu.querySelector('button');
    if(first) out.style.cssText = first.style.cssText;
    out.addEventListener('click', function(){ var b = document.querySelector('.sign-out-btn'); if(b) b.click(); menu.style.display = 'none'; });
    out.id = 'mq-menu-signout';
    menu.appendChild(out);
  }

  var FOLLOW = /^\+?\s*(follow|following|followed|unfollow|follow back)$/i;
  var COPY = [[/the people you follow and your buddies/gi, 'your buddies'], [/people you follow/gi, 'your buddies'], [/Follow a friend/g, 'Add a buddy']];
  function clean(){
    var o = $('mq-menu-signout'); if(o){ var show = signedIn() ? '' : 'none'; if(o.style.display !== show) o.style.display = show; }
    [].forEach.call(document.querySelectorAll('button, a[role="button"]'), function(b){
      if(b.closest('#page-teams, #page-schedule')) return;
      if(FOLLOW.test((b.textContent || '').trim())) b.classList.add('mq-v2-gone');
      else if(b.classList.contains('mq-v2-gone')) b.classList.remove('mq-v2-gone');
    });
    [].forEach.call(document.querySelectorAll('p, .ex-sub'), function(p){
      if(p.children.length) return;
      var t = p.textContent, n = t;
      COPY.forEach(function(c){ n = n.replace(c[0], c[1]); });
      if(n !== t) p.textContent = n;
    });
    [].forEach.call(document.querySelectorAll('#profile-modal *'), function(e){
      if(!e.children.length && e.textContent.trim() === 'Golden stars' && e.parentNode) e.parentNode.classList.add('mq-v2-gone');
    });
    var pz = document.querySelector('#mq-players.is-hunt .pz-text');
    if(pz && /^If 30 players/.test(pz.textContent)) pz.textContent = 'Best score wins if 30 finish.';
  }
  var t = null;
  new MutationObserver(function(){ if(!t) t = setTimeout(function(){ t = null; clean(); }, 150); }).observe(document.body, { childList: true, subtree: true, characterData: true });
  clean();
})();
