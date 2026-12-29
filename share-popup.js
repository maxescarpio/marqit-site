/* "Share your picks" pop-up: opens once a day after all three picks are in.
   Works for guests too and never shows a name or account. */
(function () {
  'use strict';
  var day = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York' }).format(new Date());
  var label = new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', weekday: 'short', month: 'short', day: 'numeric' }).format(new Date());
  var KEY = 'mq-share-pop', timer = null;
  function seen() { try { return localStorage.getItem(KEY) === day; } catch (e) { return !!window.__mqSharePop; } }
  function mark() { window.__mqSharePop = 1; try { localStorage.setItem(KEY, day); } catch (e) {} }
  function allPicked() {
    var cards = document.querySelectorAll('.predict-card'), n = 0;
    for (var i = 0; i < cards.length; i++) if (cards[i].querySelector('.opt.picked')) n++;
    return cards.length === 3 && n === 3;
  }
  function needsSubmit() {
    var b = document.querySelectorAll('#submit-all-btn, #guest-submit-btn, .pick-submit');
    for (var i = 0; i < b.length; i++) if (b[i].offsetParent !== null || b[i].getClientRects().length) return true;
    return false;
  }
  function el(tag, css, text) { var e = document.createElement(tag); e.style.cssText = css; if (text) e.textContent = text; return e; }
  function open() {
    if (seen() || !allPicked() || document.getElementById('mq-share-pop')) return;
    mark();
    var back = el('div', 'position:fixed;inset:0;z-index:2147483000;background:rgba(0,0,0,.7);display:flex;align-items:center;justify-content:center;padding:24px');
    back.id = 'mq-share-pop';
    var box = el('div', 'width:100%;max-width:340px;background:#1b1e24;border:1px solid #2f333c;border-radius:18px;padding:24px;text-align:center;color:#F4F4F1;font-family:inherit');
    box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-label', 'Share your picks');
    box.appendChild(el('div', 'font-size:22px;font-weight:700', 'Your picks are in'));
    box.appendChild(el('div', 'margin-top:6px;color:#a9adb6', label));
    var row = el('div', 'display:flex;gap:10px;justify-content:center;margin:18px 0');
    for (var i = 0; i < 3; i++) row.appendChild(el('span', 'width:44px;height:44px;border-radius:10px;background:#33D18B'));
    box.appendChild(row);
    var share = el('button', 'width:100%;padding:14px;border:0;border-radius:12px;background:#fff;color:#111;font-size:16px;font-weight:700;cursor:pointer', 'Share');
    var close = el('button', 'width:100%;margin-top:8px;padding:10px;border:0;background:none;color:#a9adb6;font-size:14px;cursor:pointer', 'Close');
    share.type = close.type = 'button';
    share.onclick = function () {
      var text = 'My Marqit picks for ' + label + ' \uD83D\uDFE9\uD83D\uDFE9\uD83D\uDFE9\nCan you call them? https://playmarqit.com';
      if (navigator.share) { navigator.share({ text: text }).catch(function () {}); return; }
      var done = function () { share.textContent = 'Copied. Paste it anywhere'; };
      var fail = function () { share.textContent = 'playmarqit.com'; };
      try { navigator.clipboard.writeText(text).then(done, fail); } catch (e) { fail(); }
    };
    close.onclick = function () { back.remove(); };
    back.onclick = function (e) { if (e.target === back) back.remove(); };
    box.appendChild(share); box.appendChild(close); back.appendChild(box); document.body.appendChild(back);
  }
  function later(ms) { clearTimeout(timer); timer = setTimeout(open, ms); }
  document.addEventListener('click', function (e) {
    var t = e.target && e.target.closest ? e.target : null;
    if (!t) return;
    if (t.closest('#submit-all-btn, #guest-submit-btn, .pick-submit')) { if (allPicked()) later(1500); }
    else if (t.closest('.predict-card .opt')) setTimeout(function () { if (allPicked() && !needsSubmit()) later(900); }, 600);
  }, true);
})();
