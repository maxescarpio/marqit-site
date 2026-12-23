/* Marqit invite card (Play page, under today's calls). Uses the game's own Supabase client (window.mqSb).
 * Signed in: the card with the player's link. Signed out after following an invite link: one welcome line.
 * Never blocks the page. */
(function(){
  var box = document.getElementById('daily-questions-container');
  if(!box) return;
  var card = null, welcome = null, shownFor = null;

  function link(uid){ return location.origin + '/?ref=' + uid + '~invite~card'; }

  function flash(btn, text){
    var old = btn.getAttribute('data-label');
    btn.textContent = text;
    setTimeout(function(){ btn.textContent = old; }, 2000);
  }

  function copy(url, btn){
    if(navigator.clipboard && navigator.clipboard.writeText){
      navigator.clipboard.writeText(url).then(function(){ flash(btn, 'Link copied'); }, function(){ window.prompt('Copy your invite link', url); });
    }else window.prompt('Copy your invite link', url);
  }

  function track(name){ try{ if(window.mqTrack) window.mqTrack(name); }catch(e){} }

  function render(uid){
    var url = link(uid);
    var el = document.createElement('section');
    el.id = 'mq-invite-card';
    el.setAttribute('aria-label', 'Invite a friend');
    el.innerHTML =
      '<div class="iv-ic" aria-hidden="true"></div><div class="iv-top"><h3>Invite a friend, <em>+200 each</em></h3>' +
      '<p>After they make all 3 calls on 2 days. Up to 5 friends a day.</p></div>' +
      '<button type="button" class="iv-send" data-label="Invite">Invite</button>' +
      '<p class="iv-stat" hidden></p>';
    var send = el.querySelector('.iv-send');
    send.onclick = function(){
      track('invite_card_send');
      if(window.mqShare){ window.mqShare('Marqit\nThree calls a day. Make all 3 on 2 days and we both get +200.\n' + url, send); return; }
      if(navigator.share){
        navigator.share({ title: 'Play Marqit with me', text: 'Three yes/no calls a day. Play with me and we both get 200 points.', url: url })
          .catch(function(err){ if(!err || err.name !== 'AbortError') copy(url, send); });
      }else copy(url, send);
    };
    return el;
  }

  function stats(sb, el){
    sb.rpc('get_my_referrals').then(function(r){
      var row = r && r.data && (Array.isArray(r.data) ? r.data[0] : r.data);
      var n = row ? Number(row.friends) : 0;
      if(!n) return;
      var p = el.querySelector('.iv-stat');
      p.textContent = n + (n === 1 ? ' friend' : ' friends') + ' counted so far: +' + Number(row.points).toLocaleString('en-US') + ' points for you.';
      p.hidden = false;
    }, function(){});
  }

  function invited(){
    try{ var r = JSON.parse(localStorage.getItem('mq_attr_v1') || 'null'); return !!(r && r.ref && r.ref.c === 'invite'); }catch(e){ return false; }
  }

  function paint(session){
    var uid = session && session.user ? session.user.id : null;
    if(uid !== shownFor){
      if(card){ card.remove(); card = null; }
      shownFor = uid;
      if(uid){
        card = render(uid);
        box.parentNode.insertBefore(card, box.nextSibling);
        stats(window.mqSb, card);
      }
    }
    if(!uid && !welcome && invited()){
      welcome = document.createElement('div');
      welcome.id = 'mq-invite-welcome';
      welcome.innerHTML = '<p>A friend invited you. Make all 3 calls on 2 days and you both get +200.</p><button type="button" class="iv-join">Play free</button>';
      welcome.querySelector('.iv-join').onclick = function(){
        track('invite_welcome_join');
        var b = document.getElementById('nav-signup-btn');
        if(b) b.click();
      };
      box.parentNode.insertBefore(welcome, box);
    }else if(uid && welcome){ welcome.remove(); welcome = null; }
  }

  var tries = 0;
  (function start(){
    var sb = window.mqSb;
    if(!sb){ if(++tries < 60) setTimeout(start, 500); return; }
    sb.auth.getSession().then(function(r){ paint(r && r.data && r.data.session); }, function(){});
    sb.auth.onAuthStateChange(function(_e, s){ setTimeout(function(){ paint(s); }, 0); });
  })();
})();
