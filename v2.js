// Owner changes, Dec 17 (v2): Profile in the bottom bar, buddies only, shorter prize line.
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

  var menu = $('hamburger-menu');
  if(menu && window.matchMedia('(max-width:899px)').matches){
    document.body.appendChild(menu);
    var out = document.createElement('button');
    out.type = 'button'; out.textContent = 'Sign out';
    var first = menu.querySelector('button');
    if(first) out.style.cssText = first.style.cssText;
    out.addEventListener('click', function(){ var b = document.getElementById('sign-out-btn'); if(b) b.click(); menu.style.display = 'none'; });
    out.id = 'mq-menu-signout';
    menu.appendChild(out);
  }

  var FOLLOW = /^\+?\s*(follow|following|followed|unfollow|follow back)$/i;
  var COPY = [[/the people you follow and your buddies/gi, 'your buddies'], [/people you follow/gi, 'your buddies'], [/Follow a friend/g, 'Add a buddy']];
  function clean(){
    var o = $('mq-menu-signout'); if(o){ var show = signedIn() ? '' : 'none'; if(o.style.display !== show) o.style.display = show; }
    [].forEach.call(document.querySelectorAll('button, a[role="button"]'), function(b){
      if(b.closest('#page-teams, #page-schedule')) return;
      var txt = (b.textContent || '').trim();
      // The big button shows once all three are picked.
      if(FOLLOW.test(txt) || /^Make your (three calls|last( \d)? calls?)$/.test(txt)) b.classList.add('mq-v2-gone');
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
    var tip = document.querySelector('button[aria-label="Dismiss tip"]');
    if(tip && tip.offsetParent !== null) tip.click();
    // No how-to popup before playing.
    [].forEach.call(document.querySelectorAll('button'), function(b){
      if(/^Got it, let me play$/.test((b.textContent || '').trim()) && b.offsetParent !== null) b.click();
    });
    var pz = document.querySelector('#mq-players.is-hunt .pz-text');
    if(pz && /^If 30 players/.test(pz.textContent)) pz.textContent = 'Best score wins if 30 finish.';
  }
  var t = null;
  new MutationObserver(function(){ if(!t) t = setTimeout(function(){ t = null; clean(); }, 150); }).observe(document.body, { childList: true, subtree: true, characterData: true });
  clean();

  // Ask for notifications right after picks are sent, not before (owner, Dec 17).
  function askPush(){
    var btn = $('notify-push-btn');
    if(!btn || !signedIn() || $('mq-push-ask') || !/^turn on/i.test((btn.textContent || '').trim())) return;
    try{
      if(window.Notification && Notification.permission === 'denied') return;
      var last = Number(localStorage.getItem('mq_push_ask') || 0);
      if(Date.now() - last < 7 * 864e5) return;
      localStorage.setItem('mq_push_ask', String(Date.now()));
    }catch(e){}
    var el = document.createElement('div');
    el.id = 'mq-push-ask';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-label', 'Notifications');
    el.innerHTML = '<span>Get your results?</span><button type="button" class="pa-no">Not now</button><button type="button" class="pa-yes">Turn on</button>';
    document.body.appendChild(el);
    el.querySelector('.pa-no').addEventListener('click', function(){ el.remove(); });
    el.querySelector('.pa-yes').addEventListener('click', function(){ btn.click(); el.remove(); });
  }
  document.addEventListener('click', function(e){
    var b = e.target.closest && e.target.closest('button');
    if(b && /^Submit your/.test((b.textContent || '').trim())) setTimeout(askPush, 2500);
  }, true);
})();

/* Hide the lock clock once it has run out */
setInterval(function(){
  [].forEach.call(document.querySelectorAll('.top-clock'), function(c){
    var v = c.querySelector('.tc-v');
    if(v) c.classList.toggle('mq-v2-off', v.textContent.trim() === '00:00:00');
  });
}, 1000);
