/* v3 (Dec 17 night): Profile behaves like a tab; menu closes on outside tap */
(function(){
  if(window.__mqV3) return; window.__mqV3 = true;
  var $ = function(id){ return document.getElementById(id); };
  var phone = function(){ return window.matchMedia('(max-width:899px)').matches; };
  var bd = $('profile-modal-backdrop'), tab = $('mq-tab-profile');
  var prev = [];

  function isOpen(){ return !!bd && bd.style.display !== 'none' && getComputedStyle(bd).display !== 'none'; }
  function sync(){
    if(!bd || !phone()) return;
    var open = isOpen();
    if(open){
      var nav = document.querySelector('nav'); window.scrollTo(0, 0);
      bd.style.setProperty('--mq-top', nav ? Math.max(0, Math.round(nav.getBoundingClientRect().bottom)) + 'px' : '0px');
      if(!prev.length){
        [].forEach.call(document.querySelectorAll('.pagenav-tab.active'), function(b){ if(b !== tab){ prev.push(b); b.classList.remove('active'); } });
      }
      if(tab) tab.classList.add('active');
    } else if(prev.length || (tab && tab.classList.contains('active'))){
      if(tab) tab.classList.remove('active');
      prev = [];
    }
  }
  if(bd) new MutationObserver(sync).observe(bd, { attributes: true, attributeFilter: ['style'] });

  // Another tab = leave the profile page.
  document.addEventListener('click', function(e){
    var b = e.target.closest && e.target.closest('.pagenav-tab');
    if(b && b !== tab && isOpen()){ var c = $('profile-modal-close'); if(c) c.click(); }
    var m = $('hamburger-menu');
    if(m && phone() && m.style.display !== 'none' && !m.contains(e.target) && !e.target.closest('#hamburger-btn')) m.style.display = 'none';
  }, true);
})();
