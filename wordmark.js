// Every visible "Marqit" on the site is drawn as the logo (same letters, same arch). The word stays in the page for screen readers and copying.
(function(){
  if(window.__mqWord) return; window.__mqWord = true;
  var RE = /\bmarqit\b(?![.@][a-z])/ig;
  var SKIP = /^(SCRIPT|STYLE|TITLE|TEXTAREA|INPUT|SELECT|OPTION|NOSCRIPT|SVG|CANVAS)$/i;
  var URL = '/marqit-logo-white.svg';
  var st = document.createElement('style');
  st.textContent = '.mqw{display:inline-block;position:relative;width:2.62em;height:.9em;vertical-align:-.06em;white-space:nowrap}' +
    '.mqw::before{content:"";position:absolute;inset:0;background:currentColor;-webkit-mask:url(' + URL + ') center/contain no-repeat;mask:url(' + URL + ') center/contain no-repeat}' +
    '.mqw>span{position:absolute;left:0;top:0;width:100%;overflow:hidden;opacity:0;font-size:.5em;line-height:1}';
  document.head.appendChild(st);
  function skip(el){
    for(; el && el.nodeType === 1; el = el.parentNode){ if(SKIP.test(el.nodeName) || el.isContentEditable || (el.classList && el.classList.contains('mqw'))) return true; }
    return false;
  }
  function swap(node){
    var text = node.nodeValue, par = node.parentNode;
    RE.lastIndex = 0;
    if(!par || !RE.test(text) || skip(par)) return;
    RE.lastIndex = 0;
    var frag = document.createDocumentFragment(), last = 0, m;
    while((m = RE.exec(text))){
      if(m.index && /[@\/.]/.test(text.charAt(m.index - 1))) continue;
      frag.appendChild(document.createTextNode(text.slice(last, m.index)));
      var w = document.createElement('span'); w.className = 'mqw';
      var t = document.createElement('span'); t.textContent = m[0]; w.appendChild(t); frag.appendChild(w);
      last = m.index + m[0].length;
    }
    if(!last) return;
    frag.appendChild(document.createTextNode(text.slice(last)));
    /* inside a flex or grid box, keep the sentence together as one item */
    if(/flex|grid/.test(getComputedStyle(par).display)){ var box = document.createElement('span'); box.appendChild(frag); frag = box; }
    par.replaceChild(frag, node);
  }
  function walk(root){
    if(!root) return;
    if(root.nodeType === 3) return swap(root);
    if(root.nodeType !== 1 || skip(root)) return;
    var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), list = [], n;
    while((n = w.nextNode())) list.push(n);
    list.forEach(swap);
  }
  function start(){
    walk(document.body);
    new MutationObserver(function(ms){
      ms.forEach(function(m){ if(m.type === 'characterData') swap(m.target); else [].forEach.call(m.addedNodes, walk); });
    }).observe(document.body, { childList: true, subtree: true, characterData: true });
  }
  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
