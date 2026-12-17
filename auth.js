// Apple and Google sign-in. In app builds that include the SocialLogin plugin (build 7+)
// the phone's own sign-in sheet is used and the ID token is handed to Supabase.
// Older builds have no plugin, so these buttons stay hidden there.
(function(){
  var GOOGLE_IOS_ID = '59467705788-7e31hce7hscvlfqqg5fkk6sbh1djj9ag.apps.googleusercontent.com';
  // Website Apple sign-in needs the secret key saved in Supabase first. Set to true after that.
  var APPLE_WEB = false;

  var C = window.Capacitor;
  var isNative = false;
  try{ isNative = !!(C && C.isNativePlatform && C.isNativePlatform() && C.isPluginAvailable('SocialLogin')); }catch(e){}
  var appleOn = isNative || (APPLE_WEB && !window.__mqInApp);
  var ready = null, busy = false;

  function say(msgEl, text){ if(msgEl){ msgEl.className = 'form-msg err'; msgEl.textContent = text; } }
  function hex(buf){ return Array.prototype.map.call(new Uint8Array(buf), function(b){ return ('0' + b.toString(16)).slice(-2); }).join(''); }

  function init(){
    if(!ready) ready = C.Plugins.SocialLogin.initialize({ google: { iOSClientId: GOOGLE_IOS_ID, mode: 'online' }, apple: {} })
      .catch(function(e){ ready = null; throw e; });
    return ready;
  }

  async function nativeSignIn(provider, msgEl){
    if(busy) return;
    busy = true;
    var name = provider === 'apple' ? 'Apple' : 'Google';
    try{
      await init();
      // The provider gets the hash, Supabase gets the original and compares them.
      var raw = hex(crypto.getRandomValues(new Uint8Array(32)));
      var hashed = hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(raw)));
      var options = { nonce: hashed };
      if(provider === 'apple') options.scopes = ['email', 'name'];
      var res = await C.Plugins.SocialLogin.login({ provider: provider, options: options });
      var out = (res && res.result) || {};
      if(!out.idToken) throw new Error('no id token');
      var cred = { provider: provider, token: out.idToken, nonce: raw };
      if(provider === 'google' && out.accessToken && out.accessToken.token) cred.access_token = out.accessToken.token;
      var r = await window.mqSb.auth.signInWithIdToken(cred);
      if(r.error) throw r.error;
      // onAuthStateChange in app.js takes it from here.
    }catch(e){
      if(!/cancel|1001/i.test(String((e && (e.message || e.code)) || e))) say(msgEl, 'Could not sign in with ' + name + '. Try again, or use email.');
    }finally{ busy = false; }
  }

  async function webApple(msgEl){
    var r = await window.mqSb.auth.signInWithOAuth({ provider: 'apple', options: { redirectTo: window.location.origin + window.location.pathname } });
    if(r.error) say(msgEl, 'Could not start Apple sign-in. Try again.');
  }

  window.mqAuth = { native: isNative, apple: appleOn, signIn: nativeSignIn };

  var apple = document.getElementById('apple-auth-btn');
  if(apple && appleOn){
    apple.style.display = 'flex';
    var note = document.querySelector('.auth-time');
    if(note && !isNative) note.innerHTML = '<strong>Under 20 seconds.</strong> No password with Apple or Google.<br>By continuing you confirm you&rsquo;re 18+.';
  }

  // Capture phase, so in the app the website's redirect sign-in never runs.
  document.addEventListener('click', function(e){
    var b = e.target && e.target.closest && e.target.closest('#apple-auth-btn, #google-auth-btn');
    if(!b) return;
    var provider = b.id === 'apple-auth-btn' ? 'apple' : 'google';
    if(!isNative && provider === 'google') return; // website Google flow in app.js
    e.stopPropagation();
    e.preventDefault();
    var msg = document.getElementById('form-msg');
    if(msg){ msg.className = 'form-msg'; msg.textContent = ''; }
    if(isNative) nativeSignIn(provider, msg); else webApple(msg);
  }, true);
})();
