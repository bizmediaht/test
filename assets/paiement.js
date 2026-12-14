/* BiZ Insider — Guichet d'un point de paiement : paiement/ (sans compte, avec le code d'accès du point).
   Le point ne voit que les personnes qui ont choisi de payer chez lui. Pour valider, l'agent tape le code
   affiché sur le téléphone du participant : la participation est confirmée aussitôt et un reçu est créé. */
(function () {
  'use strict';
  var SUPABASE_URL = 'https://sljzkbcpkecpvvpzskxa.supabase.co';
  var SUPABASE_KEY = 'sb_publishable_SSQwmuNgdfpoK-RJdBD0pw_TWgG-uA4';
  var KEY = 'biz-pay-point';
  var TZ = 'America/Port-au-Prince';
  var app = document.getElementById('app');
  function h(tag, attrs, kids) {
    var el = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) {
      if (k === 'text') el.textContent = attrs[k];
      else if (k.slice(0, 2) === 'on') el.addEventListener(k.slice(2), attrs[k]);
      else if (attrs[k] !== null && attrs[k] !== undefined && attrs[k] !== false) el.setAttribute(k, attrs[k] === true ? '' : attrs[k]);
    });
    (kids || []).forEach(function (c) { if (c) el.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); });
    return el;
  }
  function clean(c, n) { return String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, n); }
  function store(v) { try { if (v == null) localStorage.removeItem(KEY); else localStorage.setItem(KEY, v); } catch (_) {} }
  function read() { try { return localStorage.getItem(KEY); } catch (_) { return null; } }
  function nf(n) { return new Intl.NumberFormat('fr-FR').format(n || 0); }
  function money(htg, usd) { return nf(htg) + ' HTG' + (usd ? ' (ou ' + nf(usd) + ' $ US)' : ''); }
  function hm(d) { return new Intl.DateTimeFormat('fr-FR', { hour: '2-digit', minute: '2-digit', timeZone: TZ }).format(new Date(d)); }
  function when(d) { return new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: TZ }).format(new Date(d)); }

  if (!window.supabase) {
    app.replaceChildren(h('div', { class: 'sc-card' }, [h('p', { class: 'sc-err', text: 'La page n’a pas pu se charger. Vérifiez votre connexion, puis actualisez.' }),
      h('button', { class: 'sc-btn', type: 'button', text: 'Actualiser', onclick: function () { location.reload(); } })]));
    return;
  }
  var sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: false } });

  /* ---------- Écran 1 : code d'accès du point ---------- */
  function codeView(message) {
    var input = h('input', { id: 'sc-code', inputmode: 'text', autocomplete: 'one-time-code', autocapitalize: 'characters', spellcheck: 'false',
      maxlength: 9, placeholder: 'XXXX-XXXX', 'aria-label': 'Code d’accès du point de paiement',
      oninput: function () { var c = clean(input.value, 8); input.value = c.length > 4 ? c.slice(0, 4) + '-' + c.slice(4) : c; } });
    var st = h('p', { class: 'sc-err', 'aria-live': 'polite', text: message || '' });
    var f = h('form', { class: 'sc-card' }, [
      h('p', { class: 'sc-brand' }, [h('b', { text: 'BiZ' }), ' Guichet']),
      h('h1', { text: 'Point de paiement' }),
      h('p', { class: 'sc-sub', text: 'Entrez le code d’accès (PIN) de votre point de paiement, reçu de l’organisateur.' }),
      input, h('button', { class: 'sc-btn', type: 'submit', text: 'Ouvrir le guichet' }), st
    ]);
    f.addEventListener('submit', async function (e) {
      e.preventDefault();
      var c = clean(input.value, 8);
      if (c.length !== 8) { st.textContent = 'Le code compte 8 caractères.'; return; }
      var b = f.querySelector('button'); b.disabled = true; b.textContent = 'Vérification…';
      await open(c);
      b.disabled = false; b.textContent = 'Ouvrir le guichet';
    });
    app.replaceChildren(f);
    setTimeout(function () { input.focus(); }, 50);
  }
  async function open(code) {
    var r = await sb.rpc('point_session', { p_code: code });
    if (r.error) return codeView('Pas de connexion. Vérifiez internet, puis réessayez.');
    if (!r.data) { store(null); return codeView('Code invalide, retiré ou expiré. Demandez un nouveau code à l’organisateur.'); }
    store(code);
    desk(code, r.data);
  }

  /* ---------- Écran 2 : le guichet ---------- */
  function desk(code, s) {
    var q = '', timer = null, busy = false;
    var total = h('b', { text: '—' }), today = h('span', { text: 'aujourd’hui' });
    var search = h('input', { type: 'search', placeholder: 'Nom ou fin du numéro', 'aria-label': 'Rechercher une personne', autocomplete: 'off',
      oninput: function () { q = search.value; clearTimeout(search._t); search._t = setTimeout(load, 300); } });
    var list = h('div', { class: 'pp-list', 'aria-live': 'polite' }), done = h('div', { class: 'pp-done' });
    var top = h('header', { class: 'sc-top' }, [
      h('div', null, [h('b', { class: 'sc-ev', text: s.label }), h('span', { class: 'sc-meta', text: s.event.title })]),
      h('div', { class: 'sc-count' }, [total, today])
    ]);
    app.replaceChildren(top, h('div', { class: 'pp-search' }, [search]), h('h2', { class: 'pp-h', text: 'Personnes attendues à ce guichet' }), list, done,
      h('button', { class: 'sc-link', type: 'button', text: 'Fermer le guichet sur cet appareil', onclick: function () {
        if (!confirm('Fermer le guichet sur cet appareil ? Il faudra retaper le code.')) return;
        clearInterval(timer); store(null); codeView();
      } }));
    async function load() {
      if (busy) return; busy = true;
      var r = await sb.rpc('point_queue', { p_code: code, p_q: q });
      busy = false;
      if (r.error) { list.replaceChildren(h('p', { class: 'sc-err', text: 'Pas de connexion. La liste se mettra à jour dès le retour d’internet.' })); return; }
      if (r.data.error) { clearInterval(timer); store(null); return codeView('Ce guichet a été fermé par l’organisateur.'); }
      var d = r.data;
      total.textContent = nf(d.done_total) + ' HTG'; today.textContent = d.done.length + ' paiement(s) aujourd’hui';
      list.replaceChildren.apply(list, d.waiting.length ? d.waiting.map(function (p) {
        return h('button', { class: 'pp-row', type: 'button', disabled: p.locked ? true : null, onclick: function () { verify(p); } }, [
          h('div', null, [h('b', { text: p.name }), h('span', { text: p.phone + ' · ' + p.type + ' · a choisi ce guichet le ' + when(p.at) })]),
          h('strong', { text: p.locked ? 'Bloqué' : nf(p.amount_htg) + ' HTG' })
        ]);
      }) : [h('p', { class: 'sc-sub pp-empty', text: q ? 'Personne ne correspond à « ' + q + ' » parmi les personnes attendues ici.' : 'Personne en attente pour l’instant. Les participants apparaissent ici dès qu’ils choisissent ce guichet dans leur espace réservation.' })]);
      done.replaceChildren.apply(done, d.done.length ? [h('h2', { class: 'pp-h', text: 'Validés aujourd’hui' })].concat(d.done.map(function (x) {
        return h('div', { class: 'pp-ok' }, [h('span', { text: hm(x.at) + ' · ' + x.name }), h('b', { text: x.receipt + ' · ' + nf(x.amount_htg) + ' HTG' })]);
      })) : []);
    }
    function verify(p) {
      clearInterval(timer);
      var cin = h('input', { class: 'pp-code', inputmode: 'text', autocapitalize: 'characters', autocomplete: 'off', spellcheck: 'false', maxlength: 4, placeholder: '····',
        'aria-label': 'Code affiché sur le téléphone du participant', oninput: function () { cin.value = clean(cin.value, 4); } });
      var cash = h('input', { type: 'checkbox', required: true });
      var cur = 'HTG';
      var curBox = h('div', { class: 'pp-cur', role: 'radiogroup', 'aria-label': 'Monnaie reçue' }, [['HTG', nf(p.amount_htg) + ' HTG'], ['USD', nf(p.amount_usd) + ' $ US']].filter(function (c) { return c[0] === 'HTG' || p.amount_usd; }).map(function (c, i) {
        return h('label', null, [h('input', { type: 'radio', name: 'cur', value: c[0], checked: i === 0, onchange: function () { cur = c[0]; } }), h('span', { text: c[1] })]);
      }));
      var st = h('p', { class: 'sc-err', 'aria-live': 'polite' });
      var go = h('button', { class: 'sc-btn', type: 'submit', text: 'Valider le paiement' });
      var f = h('form', { class: 'sc-card pp-verify' }, [
        h('h1', { text: p.name }),
        h('p', { class: 'sc-sub', text: p.phone + ' · ' + p.type }),
        h('div', { class: 'pp-amount' }, [h('span', { text: 'Montant à encaisser' }), h('b', { text: money(p.amount_htg, p.amount_usd) })]),
        h('ol', { class: 'pp-steps' }, [
          h('li', { text: 'Demandez son nom complet et vérifiez qu’il correspond.' }),
          h('li', { text: 'Demandez-lui de montrer son espace réservation sur son téléphone, et tapez le code à 4 caractères affiché :' })
        ]),
        cin,
        h('p', { class: 'sc-sub', text: 'Monnaie reçue :' }), curBox,
        h('label', { class: 'pp-check' }, [cash, h('span', { text: 'J’ai bien encaissé le montant en espèces.' })]),
        go, st,
        h('button', { class: 'sc-link', type: 'button', text: '← Retour à la liste', onclick: back })
      ]);
      f.addEventListener('submit', async function (e) {
        e.preventDefault();
        if (clean(cin.value, 4).length !== 4) { st.textContent = 'Tapez les 4 caractères affichés sur le téléphone du participant.'; cin.focus(); return; }
        if (!cash.checked) { st.textContent = 'Cochez la case une fois l’argent encaissé.'; return; }
        go.disabled = true; go.textContent = 'Validation…';
        var r = await sb.rpc('point_confirm', { p_code: code, p_order: p.id, p_pay_code: cin.value, p_currency: cur });
        go.disabled = false; go.textContent = 'Valider le paiement';
        if (r.error) { st.textContent = 'Pas de connexion : le paiement n’est PAS validé. Réessayez.'; return; }
        var d = r.data || {};
        if (d.result === 'ok') return success(d);
        st.textContent = {
          bad_code: 'Code incorrect. Vérifiez sur le téléphone du participant.' + (d.left != null ? ' Essais restants : ' + d.left + '.' : ''),
          locked: 'Trop d’erreurs : ce dossier est bloqué. Le participant doit contacter l’organisateur.',
          expired: 'Le délai de cette réservation est dépassé : n’encaissez pas. Le participant doit réserver à nouveau.',
          already: 'Ce paiement est déjà validé.', not_here: 'Cette personne n’a pas choisi ce guichet.',
          no_access: 'Ce guichet a été fermé par l’organisateur.'
        }[d.result] || 'Validation impossible.';
        if (d.result === 'no_access') { store(null); setTimeout(function () { codeView(); }, 2500); }
      });
      app.replaceChildren(f);
      setTimeout(function () { cin.focus(); }, 50);
    }
    function success(d) {
      app.replaceChildren(h('div', { class: 'sc-card pp-success' }, [
        h('div', { class: 'sc-res ok' }, [h('b', { text: 'PAIEMENT VALIDÉ' }), h('span', { text: d.name + ' · ' + nf(d.amount_htg) + ' HTG' })]),
        h('p', { class: 'sc-sub', text: 'Numéro de reçu à remettre au participant :' }),
        h('p', { class: 'pp-receipt', text: d.receipt }),
        h('p', { class: 'sc-sub', text: 'Sa participation est confirmée : son badge apparaît maintenant dans son espace réservation, et il le reçoit par courriel s’il a donné son adresse.' }),
        h('button', { class: 'sc-btn', type: 'button', text: 'Personne suivante', onclick: back })
      ]));
    }
    function back() { desk(code, s); }
    load();
    timer = setInterval(function () { if (!document.hidden) load(); }, 15000);
  }

  /* Le code peut arriver dans l'adresse (paiement/#CODE) : il est gardé sur l'appareil et retiré de l'adresse */
  var fromHash = clean(location.hash.slice(1), 8);
  if (location.hash) history.replaceState(null, '', location.pathname);
  var saved = fromHash.length === 8 ? fromHash : read();
  if (saved) open(saved); else codeView();
})();
