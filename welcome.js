// Sign up after you play (owner, Dec 17). Signed-out visitors see this once they have
// submitted all three calls. It only presses the site's own sign-in buttons.
// Apple shows only where auth.js says it works.
(function(){
  var SEEN = 'mq_welcome_seen';
  try{
    if(location.pathname !== '/' || /[?&#](v|src|access_token|code|error)=/.test(location.search + location.hash)) return;
    if(localStorage.getItem(SEEN) === new Date().toDateString()) return;
    for(var i = 0; i < localStorage.length; i++){
      if(/^sb-.*-auth-token/.test(localStorage.key(i))) return; // already signed in
    }
  }catch(e){ return; }

  function show(){
    var el = document.createElement('div');
    el.id = 'mq-welcome';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-modal', 'true');
    el.setAttribute('aria-label', 'Save your picks');
    el.innerHTML = '<div class="w-hero"><img src="/marqit-logo-white.svg" alt="Marqit">' +
      '<p>Sign up to lock them in and keep your streak.</p></div>' +
      '<div class="w-sheet"><h2>Save your picks</h2>' +
      (window.mqAuth && window.mqAuth.apple ? '<button type="button" class="w-light w-apple">Sign in with Apple</button>' : '') +
      '<button type="button" class="w-light w-google">Sign in with Google</button>' +
      '<button type="button" class="w-email">Continue with email</button>' +
      '<button type="button" class="w-guest">Not now</button></div>';
    document.body.appendChild(el);
    function close(){ try{ localStorage.setItem(SEEN, new Date().toDateString()); }catch(e){} el.remove(); }
    function press(id){ var b = document.getElementById(id); if(b) b.click(); }
    var a = el.querySelector('.w-apple');
    if(a) a.addEventListener('click', function(e){ e.stopPropagation(); close(); press('nav-signup-btn'); press('apple-auth-btn'); });
    el.querySelector('.w-google').addEventListener('click', function(e){ e.stopPropagation(); close(); press('nav-signup-btn'); press('google-auth-btn'); });
    el.querySelector('.w-email').addEventListener('click', function(e){ e.stopPropagation(); close(); press('nav-signup-btn'); });
    el.querySelector('.w-guest').addEventListener('click', close);
  }
  // Only after Submit has saved the picks. Showing it at "3 of 3 picked" covered the
  // Submit button, and visitors left without their picks ever being saved.
  var sent = false;
  var mo = new MutationObserver(function(){
    if(!sent || !document.getElementById('guest-signup-btn')) return; // "Your calls are in"
    mo.disconnect(); setTimeout(show, 1500);
  });
  document.addEventListener('click', function(e){
    var b = e.target && e.target.closest && e.target.closest('#guest-submit-btn');
    if(b && b.classList.contains('is-ready')) sent = true;
  }, true);
  mo.observe(document.body, { childList: true, subtree: true });
})();
