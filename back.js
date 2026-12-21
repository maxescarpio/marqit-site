/* "Back to Marqit" bar for the plain pages (privacy, terms, rules, about...). Works on the website and inside the iPhone app. */
(function(){
  if(window.__mqBack) return; window.__mqBack = true;
  try{
    var vp = document.querySelector('meta[name="viewport"]');
    if(vp && !/viewport-fit/.test(vp.content)) vp.content += ', viewport-fit=cover';
  }catch(e){}
  var st = document.createElement('style');
  st.textContent =
    '#mq-back{position:fixed;top:0;left:0;right:0;z-index:2147483000;background:#17191D;color:#fff;padding:env(safe-area-inset-top,0px) 0 0;box-shadow:0 1px 0 rgba(255,255,255,.08)}' +
    '#mq-back a{display:flex;align-items:center;gap:8px;max-width:720px;margin:0 auto;padding:0 20px;height:48px;color:#fff;text-decoration:none;font:700 15px/1 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;-webkit-tap-highlight-color:transparent}' +
    '#mq-back svg{flex:none}' +
    'body.mq-has-back{padding-top:calc(48px + env(safe-area-inset-top,0px) + 24px) !important}';
  document.head.appendChild(st);
  function add(){
    if(document.getElementById('mq-back') || !document.body) return;
    var d = document.createElement('div'); d.id = 'mq-back';
    d.innerHTML = '<a href="/" aria-label="Back to Marqit"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>Back to Marqit</a>';
    document.body.insertBefore(d, document.body.firstChild);
    document.body.classList.add('mq-has-back');
    d.querySelector('a').addEventListener('click', function(e){
      try{
        if(history.length > 1 && document.referrer && new URL(document.referrer).origin === location.origin){ e.preventDefault(); history.back(); }
      }catch(err){}
    });
  }
  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', add); else add();
})();
