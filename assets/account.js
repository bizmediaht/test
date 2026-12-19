/* BiZ Insider — « Mot de passe » dans le menu du compte (toutes les pages de l'espace) :
   l'ancien mot de passe est vérifié avant d'enregistrer le nouveau. */
(function () {
  'use strict';
  if (!window.supabase) return;
  var sb = window.supabase.createClient('https://sljzkbcpkecpvvpzskxa.supabase.co', 'sb_publishable_SSQwmuNgdfpoK-RJdBD0pw_TWgG-uA4');
  function h(tag, attrs, kids) {
    var el = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) {
      if (k === 'text') el.textContent = attrs[k];
      else if (k.slice(0, 2) === 'on') el.addEventListener(k.slice(2), attrs[k]);
      else if (attrs[k] !== null && attrs[k] !== false) el.setAttribute(k, attrs[k] === true ? '' : attrs[k]);
    });
    (kids || []).forEach(function (c) { if (c) el.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); });
    return el;
  }
  function open() {
    var email = (document.querySelector('#who .who-mail') || {}).textContent || '';
    var st = h('p', { 'aria-live': 'polite', class: 'note' });
    var f = h('form', { class: 'panel login acc-pw' }, [
      h('div', { class: 'acc-hd' }, [h('h2', { text: 'Changer le mot de passe' }), h('button', { type: 'button', class: 'crm-x', 'aria-label': 'Fermer', text: '×', onclick: close })]),
      h('p', { class: 'note', text: 'Compte : ' + email }),
      h('label', null, ['Mot de passe actuel', h('input', { name: 'old', type: 'password', required: true, autocomplete: 'current-password' })]),
      h('label', null, ['Nouveau mot de passe (8 caractères minimum)', h('input', { name: 'pw', type: 'password', required: true, minlength: 8, autocomplete: 'new-password' })]),
      h('label', null, ['Confirmez le nouveau mot de passe', h('input', { name: 'pw2', type: 'password', required: true, minlength: 8, autocomplete: 'new-password' })]),
      h('div', { class: 'actions' }, [h('button', { class: 'btn btn-navy', type: 'submit', text: 'Enregistrer' }), h('button', { class: 'btn btn-ghost-dark', type: 'button', text: 'Annuler', onclick: close })]),
      st
    ]);
    var dlg = h('div', { class: 'acc-dlg', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Changer le mot de passe' }, [h('div', { class: 'acc-shade', onclick: close }), f]);
    function close() { dlg.remove(); document.removeEventListener('keydown', esc); }
    function esc(e) { if (e.key === 'Escape') close(); }
    document.addEventListener('keydown', esc);
    f.addEventListener('submit', async function (e) {
      e.preventDefault();
      function say(t, ok) { st.className = 'note ' + (ok ? 'ok' : 'err'); st.textContent = t; }
      if (f.pw.value !== f.pw2.value) return say('Les deux nouveaux mots de passe ne sont pas identiques.');
      if (f.pw.value === f.old.value) return say('Choisissez un mot de passe différent de l’actuel.');
      var btn = f.querySelector('button[type=submit]'); btn.disabled = true;
      var chk = await sb.auth.signInWithPassword({ email: email, password: f.old.value });
      if (chk.error) { btn.disabled = false; return say('Le mot de passe actuel est incorrect.'); }
      var r = await sb.auth.updateUser({ password: f.pw.value });
      btn.disabled = false;
      if (r.error) return say(r.error.message);
      say('Mot de passe modifié. Utilisez-le à votre prochaine connexion.', true);
      f.reset(); setTimeout(close, 1800);
    });
    document.body.append(dlg);
    f.old.focus();
  }
  function add() {
    var who = document.getElementById('who');
    if (!who || !who.querySelector('.side-out') || who.querySelector('.side-pw')) return;
    who.insertBefore(h('button', { class: 'side-out side-pw', type: 'button', onclick: open }, [h('span', { text: 'Mot de passe' })]), who.querySelector('.side-out'));
  }
  var who = document.getElementById('who');
  if (who) new MutationObserver(add).observe(who, { childList: true });
  add();
})();
