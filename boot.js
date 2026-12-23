// Runs before everything else. 1) Marqit logo flash while the app opens.
// 2) Identical reads that are already in flight share one request.
(function(){
  try{ if(localStorage.getItem('mq_grid')) document.documentElement.classList.add('mq-has-result'); }catch(e){}
  try{
    var C = window.Capacitor;
    var app = !!(C && C.isNativePlatform && C.isNativePlatform()) || navigator.standalone === true ||
      (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) ||
      (/iPhone|iPad|iPod/.test(navigator.userAgent) && !/Safari|CriOS|FxiOS/.test(navigator.userAgent));
    if(app && !sessionStorage.getItem('mq_flashed')){
      sessionStorage.setItem('mq_flashed', '1');
      var d = document.documentElement, start = Date.now();
      var st = document.createElement('style');
      st.textContent = 'html.mq-flash::after{content:"";position:fixed;inset:0;z-index:2147483647;background:#191A1E url("/marqit-logo-white.svg") center/220px no-repeat}';
      document.head.appendChild(st);
      d.classList.add('mq-flash');
      var done = function(){ d.classList.remove('mq-flash'); };
      var tick = setInterval(function(){
        var age = Date.now() - start;
        if((d.classList.contains('mq-ready') && age > 900) || age > 2500){ clearInterval(tick); done(); }
      }, 100);
    }
  }catch(e){}

  var real = window.fetch;
  if(!real) return;
  var flying = new Map();
  window.fetch = function(input, init){
    try{
      var url = typeof input === 'string' ? input : (input && input.url) || String(input);
      var method = ((init && init.method) || (input && input.method) || 'GET').toUpperCase();
      if(url.indexOf('.supabase.co/rest/v1/') < 0) return real.apply(this, arguments);
      // A write makes older reads stale: the next read goes to the server again.
      if(method !== 'GET'){ if(url.indexOf('/rpc/') < 0) flying.clear(); return real.apply(this, arguments); }
      if((init && init.signal) || typeof input !== 'string') return real.apply(this, arguments);
      var h = new Headers((init && init.headers) || {});
      var key = url + '|' + ['authorization', 'accept', 'prefer', 'range', 'accept-profile'].map(function(n){ return h.get(n) || ''; }).join('|');
      var p = flying.get(key);
      if(!p){
        p = real.apply(this, arguments);
        flying.set(key, p);
        var clear = function(){ if(flying.get(key) === p) flying.delete(key); };
        p.then(function(){ setTimeout(clear, 0); }, clear);
      }
      return p.then(function(res){ return res.clone(); });
    }catch(e){ return real.apply(this, arguments); }
  };
})();
