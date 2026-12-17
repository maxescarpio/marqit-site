// First-open sign-in screen (owner, Dec 17). Shown once to signed-out visitors on the
// home page. It only presses the site's own sign-in buttons. Guests can still play.
// Apple shows only where auth.js says it works.
(function(){
  var SEEN = 'mq_welcome_seen';
  try{
    if(location.pathname !== '/' || /[?&#](v|src|access_token|code|error)=/.test(location.search + location.hash)) return;
    if(localStorage.getItem(SEEN)) return;
    for(var i = 0; i < localStorage.length; i++){
      if(/^sb-.*-auth-token/.test(localStorage.key(i))) return; // already signed in
    }
  }catch(e){ return; }

  function show(){
    var el = document.createElement('div');
    el.id = 'mq-welcome';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-modal', 'true');
    el.setAttribute('aria-label', 'Sign in');
    el.innerHTML = '<div class="w-hero"><img src="/marqit-logo-white.svg" alt="Marqit">' +
      '<p>Three calls a day. Your streak, friends and leaderboard rank stay with your account.</p></div>' +
      '<div class="w-sheet"><h2>Sign in</h2>' +
      (window.mqAuth && window.mqAuth.apple ? '<button type="button" class="w-light w-apple">Sign in with Apple</button>' : '') +
      '<button type="button" class="w-light w-google">Sign in with Google</button>' +
      '<button type="button" class="w-email">Continue with email</button>' +
      '<button type="button" class="w-guest">Play without an account</button></div>';
    document.body.appendChild(el);
    function close(){ try{ localStorage.setItem(SEEN, '1'); }catch(e){} el.remove(); }
    function press(id){ var b = document.getElementById(id); if(b) b.click(); }
    var a = el.querySelector('.w-apple');
    if(a) a.addEventListener('click', function(e){ e.stopPropagation(); close(); press('nav-signup-btn'); press('apple-auth-btn'); });
    el.querySelector('.w-google').addEventListener('click', function(e){ e.stopPropagation(); close(); press('nav-signup-btn'); press('google-auth-btn'); });
    el.querySelector('.w-email').addEventListener('click', function(e){ e.stopPropagation(); close(); press('nav-signup-btn'); });
    el.querySelector('.w-guest').addEventListener('click', close);
  }
  if(document.readyState === 'complete') show(); else window.addEventListener('load', show);
})();
