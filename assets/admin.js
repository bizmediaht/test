/* BiZ Insider — Administration de la billetterie : validation des paiements et pointage */
(function () {
  'use strict';
  var SUPABASE_URL = 'https://sljzkbcpkecpvvpzskxa.supabase.co';
  var SUPABASE_KEY = 'sb_publishable_SSQwmuNgdfpoK-RJdBD0pw_TWgG-uA4';
  if (!window.supabase) {
    /* La bibliothèque de la base n'a pas pu se charger (connexion instable) : on le dit, avec un bouton pour réessayer */
    var box = document.querySelector('#app');
    if (box) {
      var p = document.createElement('p'); p.className = 'note err';
      p.textContent = 'La page n’a pas pu se charger. Vérifiez votre connexion, puis ';
      var b = document.createElement('button'); b.type = 'button'; b.className = 'linkbtn dark'; b.textContent = 'actualisez la page';
      b.onclick = function () { location.reload(); };
      p.appendChild(b); p.appendChild(document.createTextNode('.'));
      box.replaceChildren(p);
    }
    return;
  }
  /* Lien reçu par e-mail expiré ou déjà utilisé : l'adresse porte « #error=… ». La bibliothèque de connexion
     effacerait alors la session à chaque chargement : on retire l'erreur de l'adresse avant de l'initialiser. */
  var AUTH_ERR = null;
  /* Lien « mot de passe oublié » reçu par e-mail : l'adresse porte « type=recovery » */
  var RECOVERY = /(^|[#&?])type=recovery/.test(location.hash + location.search);
  if (/(^|[#&])error(_code)?=/.test(location.hash)) {
    var hp = new URLSearchParams(location.hash.slice(1));
    AUTH_ERR = hp.get('error_code') || hp.get('error');
    history.replaceState(null, '', location.pathname + location.search);
  }
  var sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
  var ROOT = document.body.getAttribute('data-root') || '';
  var PAGE = document.body.getAttribute('data-page');

  function $(s, el) { return (el || document).querySelector(s); }
  /* Photo agrandie sur la même page (fermeture : ×, clic à côté ou Échap) */
  function openPhoto(src, alt) {
    if (!src) return;
    var prev = document.activeElement;
    var close = h('button', { class: 'lb-x', type: 'button', 'aria-label': 'Fermer', text: '×' });
    var box = h('div', { class: 'lb', role: 'dialog', 'aria-modal': 'true', 'aria-label': alt || 'Photo' }, [h('img', { class: 'lb-img', src: src, alt: alt || 'Photo' }), close]);
    function done() { box.remove(); document.removeEventListener('keydown', key, true); document.body.classList.remove('lb-on'); if (prev && prev.focus) prev.focus(); }
    function key(e) { if (e.key === 'Escape') { e.stopImmediatePropagation(); e.preventDefault(); done(); } }
    box.addEventListener('click', function (e) { if (e.target === box || e.target === close) done(); });
    document.addEventListener('keydown', key, true);
    document.body.append(box); document.body.classList.add('lb-on'); close.focus();
  }
  function photoLink(a, alt) {
    a.addEventListener('click', function (e) { if (e.ctrlKey || e.metaKey || e.shiftKey) return; e.preventDefault(); e.stopPropagation(); openPhoto(a.href, alt); });
    return a;
  }
  /* Réponse « photo » : chemin privé → image (lien signé, valable 1 h) */
  /* Date de naissance enregistrée AAAA-MM-JJ → « 14/03/2001 », avec l'âge si demandé */
  function ageOf(v) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v || ''); if (!m) return null;
    var n = new Date(); return n.getFullYear() - m[1] - (n.getMonth() + 1 < +m[2] || (n.getMonth() + 1 === +m[2] && n.getDate() < +m[3]) ? 1 : 0);
  }
  function birthText(v, withAge) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v || ''); if (!m) return v || '';
    return m[3] + '/' + m[2] + '/' + m[1] + (withAge ? ' (' + ageOf(v) + ' ans)' : '');
  }
  function ansText(q, v) { return q.type === 'birth' ? birthText(v) : (v || ''); }
  function ansNode(q, v) {
    if (q.type === 'birth') return h('dd', { text: birthText(v, true) });
    if (q.type !== 'photo' || !v || v === 'photo') return h('dd', { text: v === 'photo' ? '—' : v });
    var img = h('img', { class: 'ans-photo', alt: 'Photo', loading: 'lazy' }), a = photoLink(h('a', { href: '#', title: 'Agrandir la photo' }, [img]), q.label);
    sb.storage.from('photos').createSignedUrl(v, 3600).then(function (r) { if (r.data) { img.src = r.data.signedUrl; a.href = r.data.signedUrl; } });
    return h('dd', null, [a]);
  }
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
  function money(n) { return new Intl.NumberFormat('fr-FR').format(n) + ' HTG'; }
  function when(d) { return new Intl.DateTimeFormat('fr-FR', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'America/Port-au-Prince' }).format(new Date(d)); }
  /* Date d'un événement : sur plusieurs jours, les deux dates (sans heure) ; sinon la date et l'heure */
  function whenEvent(ev) {
    var tz = 'America/Port-au-Prince';
    var a = new Date(ev.starts_at), b = ev.ends_at ? new Date(ev.ends_at) : null;
    var day = new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit' });
    if (!b || day.format(a) === day.format(b)) return when(ev.starts_at);
    var f = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: tz });
    try { if (f.formatRange) return f.formatRange(a, b); } catch (_) { /* navigateur ancien */ }
    return f.format(a) + ' – ' + f.format(b);
  }
  function url(path) { return new URL(ROOT + path, location.href).href; }
  function msg(el, text, kind) { el.replaceChildren(text ? h('p', { class: 'note ' + (kind || ''), text: text }) : ''); }
  function normPhone(p) { var d = String(p || '').replace(/\D/g, ''); if (d.length === 8) d = '509' + d; return d; }
  /* Inscription sur candidature (ex. bénévole) : l'organisateur accepte ou refuse, sans paiement */
  function isReview(o) { return !!(o.ticket_types && o.ticket_types.requires_approval); }
  function ticketsMessage(o, codes) {
    var what = codes.length > 1 ? 'vos billets' : 'votre billet';
    var intro = isReview(o) ? 'votre candidature est acceptée ✅\nVoici votre badge pour '
      : o.amount_htg === 0 ? 'votre inscription est confirmée ✅\nVoici ' + what + ' pour '
      : 'votre paiement est confirmé ✅\nVoici ' + what + ' pour ';
    return 'Bonjour ' + o.buyer_name + ', ' + intro + o.events.title + ' (' + whenEvent(o.events) + ') dans votre espace réservation :\n' + personalLink() +
      '\nConnectez-vous avec votre numéro WhatsApp et votre code personnel à 6 chiffres, puis présentez le QR code à l’entrée. Ne le partagez avec personne. — BiZ Insider';
  }
  var app = $('#app');
  var ACCESS = null;

  /* ---------- Connexion ---------- */
  async function requireAdmin() {
    var s = await sb.auth.getSession();
    if (!s.data.session) { loginView(); return false; }
    if (RECOVERY) { newPasswordView(s.data.session.user.email); return false; }
    var a = await sb.rpc('my_access');
    ACCESS = a.data || { orgs: [] };
    ACCESS.events = ACCESS.events || [];
    if (!(ACCESS.superadmin || ACCESS.orgs.length || ACCESS.events.length)) {
      app.replaceChildren(h('div', { class: 'panel' }, [
        h('h1', { class: 'ev-title', text: 'Compte non autorisé' }),
        h('p', { class: 'lead', text: 'Le compte ' + s.data.session.user.email + ' n’est pas encore administrateur. Demandez à BiZ Insider de l’ajouter.' }),
        h('button', { class: 'btn btn-navy', type: 'button', onclick: logout, text: 'Se déconnecter' })
      ]));
      return false;
    }
    shellUser(s.data.session.user.email);
    return true;
  }
  async function logout() { await sb.auth.signOut(); location.reload(); }
  /* Menu de l'administration : personne connectée, liens réservés (responsable, équipe BiZ) */
  function shellUser(email) {
    document.body.classList.add('logged');
    if (ACCESS.superadmin) document.body.classList.add('super');
    if (ACCESS.superadmin || ACCESS.orgs.some(function (o) { return o.role === 'owner'; })) document.body.classList.add('owner');
    if (ACCESS.superadmin || ACCESS.orgs.some(function (o) { return o.role === 'owner'; }) || (ACCESS.events || []).some(function (e) { return e.role === 'owner'; })) document.body.classList.add('manager');
    $('#who').replaceChildren(h('span', { class: 'who-mail', text: email }),
      h('button', { class: 'side-out', type: 'button', onclick: logout }, [h('span', { text: 'Déconnexion' })]));
  }
  function loginView() {
    var st = h('p', { 'aria-live': 'polite', class: AUTH_ERR ? 'note err' : null, text: AUTH_ERR ? (AUTH_ERR === 'otp_expired' ? 'Le lien reçu par e-mail a expiré ou a déjà servi. Connectez-vous avec votre e-mail et votre mot de passe.' : 'Le lien reçu par e-mail ne fonctionne pas. Connectez-vous avec votre e-mail et votre mot de passe.') : null });
    var f = h('form', { class: 'panel login' }, [
      h('h1', { class: 'ev-title', text: 'Espace billetterie' }),
      h('label', null, ['E-mail', h('input', { name: 'email', type: 'email', required: true, autocomplete: 'username' })]),
      h('label', null, ['Mot de passe', h('input', { name: 'pw', type: 'password', required: true, minlength: 8, autocomplete: 'current-password' })]),
      h('button', { class: 'linkbtn dark forgot', type: 'button', text: 'Mot de passe oublié ?', onclick: async function () {
        var em = f.email.value.trim();
        if (!em || !f.email.checkValidity()) { f.email.focus(); st.className = 'note err'; st.textContent = 'Indiquez d’abord votre adresse e-mail ci-dessus, puis cliquez à nouveau.'; return; }
        var r = await sb.auth.resetPasswordForEmail(em, { redirectTo: url('admin/') });
        st.className = r.error ? 'note err' : 'note ok';
        st.textContent = r.error ? (/rate|seconds/i.test(r.error.message) ? 'Un e-mail vient déjà d’être envoyé. Patientez une minute avant de réessayer.' : r.error.message)
          : 'Si un compte existe pour ' + em + ', un e-mail vient de partir avec un lien pour choisir un nouveau mot de passe. Pensez à regarder dans les spams.';
      } }),
      h('div', { class: 'actions' }, [
        h('button', { class: 'btn btn-navy', type: 'submit', text: 'Se connecter' }),
        h('button', { class: 'btn btn-ghost-dark', type: 'button', text: 'Créer le compte', onclick: async function () {
          if (!f.reportValidity()) return;
          var r = await sb.auth.signUp({ email: f.email.value, password: f.pw.value, options: { emailRedirectTo: url('admin/') } });
          st.textContent = r.error ? r.error.message : 'Compte créé. Confirmez votre e-mail avec le lien reçu, puis revenez vous connecter ici.';
        } })
      ]), st
    ]);
    f.addEventListener('submit', async function (e) {
      e.preventDefault();
      var r = await sb.auth.signInWithPassword({ email: f.email.value, password: f.pw.value });
      if (r.error) { st.textContent = r.error.message === 'Email not confirmed' ? 'Confirmez d’abord votre e-mail (lien reçu par e-mail).' : 'E-mail ou mot de passe incorrect.'; return; }
      location.replace(location.pathname + location.search);   // adresse propre, sans reste de lien e-mail
    });
    app.replaceChildren(f);
  }

  /* Nouveau mot de passe, après le lien reçu par e-mail */
  function newPasswordView(email) {
    var st = h('p', { 'aria-live': 'polite' });
    var f = h('form', { class: 'panel login' }, [
      h('h1', { class: 'ev-title', text: 'Nouveau mot de passe' }),
      h('p', { class: 'note', text: 'Compte : ' + email }),
      h('label', null, ['Nouveau mot de passe (8 caractères minimum)', h('input', { name: 'pw', type: 'password', required: true, minlength: 8, autocomplete: 'new-password' })]),
      h('label', null, ['Confirmez le mot de passe', h('input', { name: 'pw2', type: 'password', required: true, minlength: 8, autocomplete: 'new-password' })]),
      h('div', { class: 'actions' }, [h('button', { class: 'btn btn-navy', type: 'submit', text: 'Enregistrer et continuer' })]), st
    ]);
    f.addEventListener('submit', async function (e) {
      e.preventDefault();
      if (f.pw.value !== f.pw2.value) { st.className = 'note err'; st.textContent = 'Les deux mots de passe ne sont pas identiques.'; return; }
      var r = await sb.auth.updateUser({ password: f.pw.value });
      if (r.error) { st.className = 'note err'; st.textContent = /different|same/i.test(r.error.message) ? 'Choisissez un mot de passe différent de l’ancien.' : r.error.message; return; }
      RECOVERY = false; history.replaceState(null, '', location.pathname);
      st.className = 'note ok'; st.textContent = 'Mot de passe enregistré. Ouverture de votre espace…';
      setTimeout(function () { location.replace(location.pathname); }, 900);
    });
    app.replaceChildren(f);
  }

  /* ---------- Tableau de bord ---------- */
  var state = { event: null, status: 'pending' };
  async function dashboard() {
    if (!(await requireAdmin())) return;
    var evq = sb.from('events').select('id, title, starts_at, ends_at, venue, slug, org_id, organizations(name, slug)').order('starts_at', { ascending: false });
    if (!ACCESS.superadmin) {
      /* Événements de ses organisations, et événements partagés avec la personne */
      var ors = [];
      if (ACCESS.orgs.length) ors.push('org_id.in.(' + ACCESS.orgs.map(function (o) { return o.id; }).join(',') + ')');
      if (ACCESS.events.length) ors.push('id.in.(' + ACCESS.events.map(function (e) { return e.id; }).join(',') + ')');
      evq = evq.or(ors.join(','));
    }
    var evs = await evq;
    if (evs.error || !evs.data.length) { app.replaceChildren(h('p', { class: 'note', text: 'Aucun événement.' })); return; }
    state.event = state.event || evs.data[0].id;
    var sel = h('select', { 'aria-label': 'Événement', onchange: function () { state.event = sel.value; render(); } },
      evs.data.map(function (e) { return h('option', { value: e.id, selected: e.id === state.event, text: (e.organizations ? e.organizations.name + ' · ' : '') + e.title + ' — ' + whenEvent(e) }); }));
    var tabs = h('div', { class: 'tabs', role: 'tablist' }, [['pending', 'À vérifier'], ['paid', 'Confirmées'], ['rejected', 'Refusées'], ['people', 'Participants'], ['messages', 'Messages'], ['profile', 'Profil']].map(function (t) {
      return h('button', { type: 'button', role: 'tab', 'aria-selected': String(state.status === t[0]), 'data-s': t[0], text: t[1], onclick: function () { state.status = t[0]; render(); } });
    }));
    var stats = h('div', { class: 'adm-stats' }); var list = h('div', { class: 'orders' });
    var csvBtn = h('button', { class: 'btn btn-ghost-dark', type: 'button', text: 'Exporter (CSV)', onclick: function () { exportCsv(); } });
    app.replaceChildren(h('div', { class: 'adm-bar' }, [sel, h('div', { class: 'actions' }, [csvBtn, h('a', { class: 'btn btn-gold', href: 'scan/', text: 'Scanner les billets' })])]), stats, tabs, list);
    var cache = { orders: [], byOrder: {}, questions: [] };
    cacheRef = function () { return cache; };

    async function render() {
      tabs.querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-selected', String(b.getAttribute('data-s') === state.status)); });
      list.replaceChildren(h('p', { class: 'note', text: 'Chargement…' }));
      var all = await sb.from('orders').select('id, status, quantity, amount_htg, buyer_name, buyer_phone, buyer_email, consent_biz, answers, payment_method, payment_ref, proof_path, pay_by, payment_sent_at, approval_requested_by, reject_reason, created_at, ticket_type_id, ticket_types(name, questions, requires_approval), events(title, starts_at, ends_at, questions)').eq('event_id', state.event).order('created_at', { ascending: false });
      var tk = await sb.from('tickets').select('order_id, code_hint, checked_in_at, revoked_at').eq('event_id', state.event).is('revoked_at', null);
      if (all.error) { list.replaceChildren(h('p', { class: 'note err', text: all.error.message })); return; }
      var byOrder = {}; (tk.data || []).forEach(function (t) { (byOrder[t.order_id] = byOrder[t.order_id] || []).push(t); });
      var paid = all.data.filter(function (o) { return o.status === 'paid'; });
      var sold = paid.reduce(function (s, o) { return s + o.quantity; }, 0);
      var cash = paid.reduce(function (s, o) { return s + o.amount_htg; }, 0);
      var pend = all.data.filter(function (o) { return o.status === 'pending'; }).length;
      var inn = (tk.data || []).filter(function (t) { return t.checked_in_at; }).length;
      stats.replaceChildren.apply(stats, [['Billets émis', sold, 'blue'], ['Encaissé', money(cash), 'green'], ['À vérifier', pend, pend ? 'gold' : 'grey'], ['Entrées pointées', inn + ' / ' + sold, 'violet']].map(function (s) {
        return h('div', { class: 'st st-' + s[2] }, [h('span', { text: s[0] }), h('b', { text: String(s[1]) })]);
      }));
      cache.orders = all.data; cache.byOrder = byOrder; cache.questions = questionsOf(all.data);
      var counts = { pending: pend, paid: paid.length, rejected: all.data.filter(function (o) { return o.status === 'rejected'; }).length, people: paid.length };
      tabs.querySelectorAll('button').forEach(function (b) {
        var k = b.getAttribute('data-s'), old = b.querySelector('.cnt'); if (old) old.remove();
        if (counts[k] != null) b.appendChild(h('span', { class: 'cnt' + (k === 'pending' && counts[k] ? ' hot' : ''), text: String(counts[k]) }));
      });
      cache.event = evs.data.filter(function (e) { return e.id === state.event; })[0];
      if (state.status === 'people') return peopleView(list, cache);
      if (state.status === 'messages') return messagesView(list, cache);
      if (state.status === 'profile') return profileView(list, cache);
      var rows = all.data.filter(function (o) { return o.status === state.status; });
      if (!rows.length) { list.replaceChildren(h('p', { class: 'note', text: 'Aucune commande ici.' })); return; }
      list.replaceChildren.apply(list, rows.map(function (o) { return orderCard(o, byOrder[o.id] || [], render); }));
    }
    render();
  }


  /* ---------- CRM : messages groupés et fiche d'un inscrit ---------- */
  var TEMPLATES = [
    ['paiement', 'Rappel : finaliser l’inscription', 'Bonjour {prenom},\nVotre place au {evenement} vous attend : vos ateliers et vos créneaux pour rencontrer les entreprises sont réservés à votre nom.\nPour finaliser votre inscription, il ne reste qu’à confirmer votre participation avant le {delai} : {lien}\nAu plaisir de vous accueillir !\n— {organisateur}'],
    ['rappel', 'Rappel la veille', 'Bonjour {prenom} 👋\nRappel : {evenement}, c’est demain ({date}), à {lieu}.\nVotre billet : {lien}\nPrésentez le QR code à l’entrée. À demain !\n— {organisateur}'],
    ['infos', 'Informations pratiques', 'Bonjour {prenom},\nVoici les informations pratiques pour {evenement} ({date}, {lieu}) :\n- \n- \nVotre billet : {lien}\n— {organisateur}'],
    ['candidature', 'Candidature en cours d’examen', 'Bonjour {prenom},\nNous avons bien reçu votre candidature pour {evenement}. L’équipe l’examine et vous répondra très bientôt.\nSuivi : {lien}\n— {organisateur}'],
    ['merci', 'Merci après l’événement', 'Bonjour {prenom},\nMerci d’avoir participé à {evenement} ! Votre avis compte : qu’avez-vous pensé de l’événement ?\nÀ très bientôt.\n— {organisateur}'],
    ['libre', 'Message libre', 'Bonjour {prenom},\n\n— {organisateur}']
  ];
  var VARS = '{prenom} {nom} {evenement} {date} {lieu} {lien} {delai} {organisateur}';
  function firstName(n) { return String(n || '').trim().split(/\s+/)[0] || ''; }
  /* Lien public de l'espace réservation : la personne s'y connecte avec son numéro et son code personnel.
     Le code d'accès et le code complet du badge ne sont jamais montrés à l'équipe. */
  function personalLink() {
    var c = cacheRef(), g = c && c.event && c.event.organizations;
    return url('billetterie/commande/' + (g && g.slug ? '?o=' + g.slug : ''));
  }
  function fillMessage(body, o, c) {
    var ev = c.event || {};
    var map = { prenom: firstName(o.buyer_name), nom: o.buyer_name, evenement: ev.title || '', date: ev.starts_at ? whenEvent(ev) : '',
      lieu: ev.venue || '', lien: personalLink(), delai: o.pay_by ? when(o.pay_by) : '', organisateur: (ev.organizations && ev.organizations.name) || 'BiZ Insider' };
    return body.replace(/\{(prenom|nom|evenement|date|lieu|lien|delai|organisateur)\}/g, function (_, k) { return map[k]; });
  }
  function audienceOf(c, a) {
    return c.orders.filter(function (o) {
      if (a.status === 'unpaid') { if (!(o.status === 'pending' && !o.payment_method && o.amount_htg > 0)) return false; }
      else if (a.status !== 'all' && o.status !== a.status) return false;
      if (a.type && o.ticket_types.name !== a.type) return false;
      if (a.presence === 'present' && !present(c, o)) return false;
      if (a.presence === 'absent' && (o.status !== 'paid' || present(c, o))) return false;
      return true;
    });
  }
  function audienceLabel(a) {
    var st = { paid: 'confirmés', pending: 'en attente', unpaid: 'réservations non payées', rejected: 'refusés', all: 'tous les statuts' }[a.status] || '';
    return [a.type || 'tous les types', st, a.presence === 'present' ? 'présents le jour J' : a.presence === 'absent' ? 'absents le jour J' : ''].filter(Boolean).join(' · ');
  }
  function waTo(phone, text) { return 'https://wa.me/' + normPhone(phone) + (text ? '?text=' + encodeURIComponent(text) : ''); }

  async function messagesView(list, c) {
    list.replaceChildren(h('p', { class: 'note', text: 'Chargement…' }));
    var hist = await sb.from('messages').select('id, title, body, audience, recipients, created_by, created_at, message_sends(order_id)').eq('event_id', state.event).order('created_at', { ascending: false });
    var types = Array.from(new Set(c.orders.map(function (o) { return o.ticket_types.name; })));
    var st = h('div', { 'aria-live': 'polite' });
    var count = h('p', { class: 'note' });
    var tpl = h('select', { name: 'tpl', 'aria-label': 'Modèle' }, TEMPLATES.map(function (t) { return h('option', { value: t[0], text: t[1] }); }));
    var f = h('form', { class: 'panel msg-form' }, [
      h('h2', { text: 'Nouveau message' }),
      h('div', { class: 'row' }, [
        h('label', null, ['Type d’inscription', h('select', { name: 'type' }, [h('option', { value: '', text: 'Tous les types' })].concat(types.map(function (t) { return h('option', { value: t, text: t }); })))]),
        h('label', null, ['Statut', h('select', { name: 'status' }, [['paid', 'Confirmés'], ['pending', 'En attente (paiement ou candidature)'], ['unpaid', 'Réservations pas encore payées'], ['rejected', 'Refusés'], ['all', 'Tous']].map(function (x) { return h('option', { value: x[0], text: x[1] }); }))]),
        h('label', null, ['Présence le jour J', h('select', { name: 'presence' }, [['', 'Peu importe'], ['present', 'Présents (QR scanné)'], ['absent', 'Absents (confirmés non scannés)']].map(function (x) { return h('option', { value: x[0], text: x[1] }); }))])
      ]),
      count,
      h('div', { class: 'row' }, [h('label', null, ['Modèle', tpl]), h('label', null, ['Titre (pour l’historique)', h('input', { name: 'title', required: true, maxlength: 120 })])]),
      h('label', null, ['Message', h('textarea', { name: 'body', required: true, rows: 7, maxlength: 2000 })]),
      h('p', { class: 'note', text: 'Remplacés pour chaque personne : ' + VARS + '. {lien} = son billet, ou sa page de suivi s’il n’est pas encore confirmé.' }),
      h('div', { class: 'msg-preview' }),
      h('button', { class: 'btn btn-gold', type: 'submit', text: 'Préparer l’envoi' }), st
    ]);
    function aud() { return { type: f.type.value, status: f.status.value, presence: f.presence.value }; }
    function applyTpl() { var t = TEMPLATES.filter(function (x) { return x[0] === tpl.value; })[0]; f.body.value = t[2]; f.title.value = t[1]; refresh(); }
    function refresh() {
      var r = audienceOf(c, aud());
      count.textContent = r.length + ' personne(s) recevront ce message.';
      var pv = $('.msg-preview', f);
      pv.replaceChildren(r.length ? h('div', null, [h('b', { text: 'Aperçu pour ' + r[0].buyer_name + ' :' }), h('pre', { text: fillMessage(f.body.value, r[0], c) })]) : '');
    }
    tpl.addEventListener('change', applyTpl);
    ['type', 'status', 'presence'].forEach(function (n) { f[n].addEventListener('change', refresh); });
    f.body.addEventListener('input', refresh);
    f.addEventListener('submit', async function (e) {
      e.preventDefault();
      var a = aud(), r = audienceOf(c, a);
      if (!r.length) return msg(st, 'Personne ne correspond à ces critères.', 'err');
      var x = await sb.from('messages').insert({ event_id: state.event, title: f.title.value.trim(), body: f.body.value, audience: a, recipients: r.length, created_by: ACCESS.email }).select('id, title, body, audience, recipients, created_by, created_at').single();
      if (x.error) return msg(st, x.error.message, 'err');
      x.data.message_sends = [];
      queueView(list, c, x.data);
    });
    applyTpl();
    var histBox = h('div', { class: 'orders' }, (hist.data || []).map(function (m) {
      var sent = (m.message_sends || []).length;
      return h('article', { class: 'oc ' + (sent >= m.recipients ? 'oc-paid' : 'oc-pending') }, [
        h('div', { class: 'oc-main' }, [h('b', { class: 'oc-name', text: m.title }),
          h('span', { text: sent + ' / ' + m.recipients + ' envoyé(s) · ' + audienceLabel(m.audience || {}) }),
          h('span', { class: 'oc-meta', text: 'Préparé le ' + when(m.created_at) + ' par ' + m.created_by })]),
        h('div', { class: 'oc-actions' }, [h('button', { class: 'btn btn-gold', type: 'button', text: sent >= m.recipients ? 'Voir' : 'Continuer l’envoi', onclick: function () { queueView(list, c, m); } })])
      ]);
    }));
    list.replaceChildren(f, h('h2', { class: 'msg-h', text: 'Messages préparés' }),
      (hist.data || []).length ? histBox : h('p', { class: 'note', text: 'Aucun message pour l’instant.' }));
  }

  /* File d'envoi : un message personnalisé par personne, ouvert dans WhatsApp, puis noté comme envoyé */
  function queueView(list, c, m) {
    var people = audienceOf(c, m.audience || {});
    var sentMap = {}; (m.message_sends || []).forEach(function (x) { sentMap[x.order_id] = x; });
    // Les personnes déjà notées comme destinataires restent dans la file, même si leur statut a changé depuis
    Object.keys(sentMap).forEach(function (id) { if (!people.some(function (o) { return o.id === id; })) { var o = c.orders.filter(function (x) { return x.id === id; })[0]; if (o) people.push(o); } });
    var prog = h('p', { class: 'msg-progress' });
    var rows = h('div', { class: 'orders' });
    function progress() { var n = people.filter(function (o) { return sentMap[o.id]; }).length; prog.textContent = n + ' / ' + people.length + ' envoyé(s)'; next.hidden = n >= people.length; }
    async function markSent(o, row) {
      var x = await sb.from('message_sends').insert({ message_id: m.id, order_id: o.id, sent_by: ACCESS.email });
      if (x.error && !/duplicate/i.test(x.error.message)) { alert(x.error.message); return; }
      sentMap[o.id] = { order_id: o.id }; draw(row, o); progress();
    }
    function draw(row, o) {
      var done = !!sentMap[o.id];
      row.className = 'oc ' + (done ? 'oc-paid' : 'oc-pending');
      row.replaceChildren(
        h('div', { class: 'oc-main' }, [h('b', { class: 'oc-name', text: o.buyer_name }), h('span', { class: 'oc-meta', text: o.buyer_phone + ' · ' + o.ticket_types.name + (done ? ' · envoyé ✓' : '') })]),
        h('div', { class: 'oc-actions' }, done
          ? [h('button', { class: 'linkbtn dark', type: 'button', text: 'Annuler « envoyé »', onclick: async function () {
              await sb.from('message_sends').delete().eq('message_id', m.id).eq('order_id', o.id); delete sentMap[o.id]; draw(row, o); progress(); } })]
          : [h('a', { class: 'btn btn-wa', href: waTo(o.buyer_phone, fillMessage(m.body, o, c)), target: '_blank', rel: 'noopener', text: 'Envoyer sur WhatsApp', onclick: function () { markSent(o, row); } })]));
    }
    var next = h('button', { class: 'btn btn-wa', type: 'button', text: 'Envoyer au suivant', onclick: function () {
      var i = people.findIndex(function (o) { return !sentMap[o.id]; }); if (i < 0) return;
      var a = rows.children[i].querySelector('a.btn-wa'); if (a) a.click();
    } });
    var emails = people.map(function (o) { return o.buyer_email; }).filter(Boolean);
    people.forEach(function (o) { var row = h('article'); draw(row, o); rows.appendChild(row); });
    list.replaceChildren(
      h('div', { class: 'adm-bar' }, [h('button', { class: 'btn btn-ghost-dark', type: 'button', text: '← Messages', onclick: function () { messagesView(list, c); } }),
        h('div', { class: 'actions' }, [emails.length ? h('button', { class: 'btn btn-ghost-dark', type: 'button', text: 'Copier les e-mails (' + emails.length + ')', onclick: function (e) {
          navigator.clipboard.writeText(emails.join(', ')).then(function () { e.target.textContent = 'E-mails copiés ✓'; }); } }) : null, next])]),
      h('div', { class: 'panel msg-head' }, [h('h2', { text: m.title }), h('p', { class: 'note', text: audienceLabel(m.audience || {}) }), prog,
        h('pre', { class: 'msg-body', text: m.body }),
        h('p', { class: 'note', text: 'Chaque bouton ouvre WhatsApp avec le message déjà rempli pour la personne : il vous reste à appuyer sur « Envoyer ». La personne est notée « envoyé » pour toute l’équipe.' })]),
      rows);
    progress();
  }

  /* Fiche d'un inscrit : réponses, billets, messages reçus, notes de suivi */
  async function personPanel(o, c, slot) {
    slot.replaceChildren(h('p', { class: 'note', text: 'Chargement…' }));
    var sends = await sb.from('message_sends').select('sent_at, sent_by, messages(title)').eq('order_id', o.id).order('sent_at', { ascending: false });
    var notes = await sb.from('order_notes').select('id, body, author, created_at').eq('order_id', o.id).order('created_at', { ascending: false });
    var qs = (o.ticket_types && o.ticket_types.questions) || (o.events && o.events.questions) || [];
    var tk = c.byOrder[o.id] || [];
    var os = await sb.from('order_sessions').select('event_sessions(title, room, starts_at, slot)').eq('order_id', o.id);
    var mine = (os.data || []).map(function (x) { return x.event_sessions; }).filter(Boolean).sort(function (a, b) { return a.slot - b.slot; });
    var nst = h('div', { 'aria-live': 'polite' });
    var nf = h('form', { class: 'row' }, [h('input', { name: 'body', required: true, maxlength: 1000, placeholder: 'Ajouter une note (appel, besoin particulier, suivi…)', 'aria-label': 'Note' }), h('button', { class: 'btn btn-ghost-dark', type: 'submit', text: 'Ajouter' })]);
    nf.addEventListener('submit', async function (e) {
      e.preventDefault();
      var x = await sb.from('order_notes').insert({ order_id: o.id, body: nf.body.value.trim(), author: ACCESS.email });
      if (x.error) return msg(nst, x.error.message, 'err');
      personPanel(o, c, slot);
    });
    slot.replaceChildren(h('section', { class: 'panel person' }, [
      h('div', { class: 'adm-bar' }, [h('h2', { text: o.buyer_name }), h('button', { class: 'linkbtn dark', type: 'button', text: 'Fermer', onclick: function () { slot.replaceChildren(); } })]),
      h('p', { class: 'note', text: o.buyer_phone + (o.buyer_email ? ' · ' + o.buyer_email : '') + ' · ' + o.quantity + ' × ' + o.ticket_types.name + ' · inscrit le ' + when(o.created_at) }),
      h('p', { class: 'note', text: 'Code d’accès et badge : personnels, visibles seulement par la personne. Code perdu ? Envoyez-en un nouveau depuis sa fiche dans le CRM.' }),
      h('div', { class: 'actions' }, [h('a', { class: 'btn btn-wa', href: waTo(o.buyer_phone, 'Bonjour ' + firstName(o.buyer_name) + ',\n'), target: '_blank', rel: 'noopener', text: 'Écrire sur WhatsApp' }),
        h('a', { class: 'btn btn-ghost-dark', href: url('admin/crm/'), text: 'Ouvrir dans le CRM' })]),
      qs.length ? h('dl', { class: 'oc-answers' }, qs.filter(function (q) { return (o.answers || {})[q.id]; }).map(function (q) { return h('div', { class: q.type === 'photo' ? 'ans-ph' : null }, [h('dt', { text: q.label }), ansNode(q, o.answers[q.id])]); })) : null,
      mine.length ? h('p', { class: 'note', text: 'Ateliers : ' + mine.map(function (x) { return 'session ' + x.slot + ' · ' + x.title + (x.room ? ' (' + x.room + ')' : ''); }).join(' — ') }) : null,
      h('p', { class: 'note', text: tk.length ? 'Billet(s) : ' + tk.map(function (t) { return t.code_hint + (t.checked_in_at ? ' (présent ✓)' : ''); }).join(', ') : 'Pas encore de billet.' }),
      h('h3', { text: 'Messages reçus' }),
      (sends.data || []).length ? h('ul', { class: 'ed-members' }, sends.data.map(function (x) { return h('li', { text: (x.messages ? x.messages.title : 'Message') + ' — ' + when(x.sent_at) + ' par ' + x.sent_by }); })) : h('p', { class: 'note', text: 'Aucun message groupé envoyé.' }),
      h('h3', { text: 'Notes de suivi' }),
      (notes.data || []).length ? h('ul', { class: 'ed-members' }, notes.data.map(function (n) {
        return h('li', null, [n.body + ' — ' + n.author + ', ' + when(n.created_at) + ' ',
          n.author === ACCESS.email ? h('button', { class: 'linkbtn dark', type: 'button', text: 'Supprimer', onclick: async function () { await sb.from('order_notes').delete().eq('id', n.id); personPanel(o, c, slot); } }) : null]);
      })) : h('p', { class: 'note', text: 'Aucune note.' }),
      nf, nst
    ]));
    slot.scrollIntoView({ block: 'start', behavior: 'smooth' });
  }

  /* ---------- CRM : participants, profil, export ---------- */
  function questionsOf(orders) {
    var seen = {}, out = [];
    orders.forEach(function (o) {
      var qs = (o.ticket_types && o.ticket_types.questions) || (o.events && o.events.questions) || [];
      qs.forEach(function (q) { if (!seen[q.id]) { seen[q.id] = 1; out.push(q); } });
    });
    return out;
  }
  function confirmed(c) { return c.orders.filter(function (o) { return o.status === 'paid'; }); }
  function present(c, o) { return (c.byOrder[o.id] || []).some(function (t) { return t.checked_in_at; }); }

  function peopleView(list, c) {
    var rows = confirmed(c);
    var search = h('input', { type: 'search', placeholder: 'Rechercher un nom, un téléphone, une réponse…', 'aria-label': 'Rechercher' });
    var typeSel = h('select', { 'aria-label': 'Type de billet' }, [h('option', { value: '', text: 'Tous les billets' })].concat(
      Array.from(new Set(rows.map(function (o) { return o.ticket_types.name; }))).map(function (n) { return h('option', { value: n, text: n }); })));
    var count = h('p', { class: 'note' });
    var wrap = h('div', { class: 'tbl-wrap' });
    function draw() {
      var term = search.value.trim().toLowerCase(), ty = typeSel.value;
      var f = rows.filter(function (o) {
        if (ty && o.ticket_types.name !== ty) return false;
        if (!term) return true;
        return [o.buyer_name, o.buyer_phone, o.buyer_email || ''].concat(Object.values(o.answers || {})).join(' ').toLowerCase().indexOf(term) >= 0;
      });
      count.textContent = f.length + ' participant(s) · ' + f.filter(function (o) { return present(c, o); }).length + ' présent(s) le jour J · cliquez sur une ligne pour ouvrir la fiche';
      var qs = c.questions;
      wrap.replaceChildren(h('table', { class: 'crm' }, [
        h('thead', null, [h('tr', null, ['Nom', 'Téléphone', 'Billet'].concat(qs.map(function (q) { return q.label; }), ['Présent', 'Contact BiZ']).map(function (t) { return h('th', { text: t }); }))]),
        h('tbody', null, f.map(function (o) {
          return h('tr', { class: 'crm-row', tabindex: 0, title: 'Ouvrir la fiche', onclick: function () { personPanel(o, c, card); }, onkeydown: function (e) { if (e.key === 'Enter') personPanel(o, c, card); } }, [o.buyer_name, o.buyer_phone, o.quantity + ' × ' + o.ticket_types.name].concat(
            qs.map(function (q) { return ansText(q, (o.answers || {})[q.id]); }), [present(c, o) ? '✓' : '', o.consent_biz ? 'oui' : 'non']
          ).map(function (v) { return h('td', { text: String(v) }); }));
        }))
      ]));
    }
    search.addEventListener('input', draw); typeSel.addEventListener('change', draw);
    var card = h('div', { class: 'person-slot' });
    list.replaceChildren(h('div', { class: 'adm-bar' }, [search, typeSel]), count, card, wrap);
    draw();
  }

  function profileView(list, c) {
    var rows = confirmed(c);
    var groups = {};
    rows.forEach(function (o) { var n = o.ticket_types.name; (groups[n] = groups[n] || { qs: (o.ticket_types.questions || (o.events && o.events.questions) || []), rows: [] }).rows.push(o); });
    var names = Object.keys(groups);
    if (!names.length) { list.replaceChildren(h('p', { class: 'note', text: 'Pas encore de participants confirmés.' })); return; }
    list.replaceChildren.apply(list, names.map(function (name) {
      var g = groups[name];
      var cards = g.qs.filter(function (q) { return q.type === 'select' || q.type === 'multi'; }).map(function (q) {
        var who = g.rows.filter(function (o) { return (o.answers || {})[q.id]; });
        if (!who.length) return null;
        var counts = {}; who.forEach(function (o) { (q.type === 'multi' ? String(o.answers[q.id]).split(' · ') : [o.answers[q.id]]).forEach(function (v) { counts[v] = (counts[v] || 0) + 1; }); });
        var items = Object.keys(counts).sort(function (a, b) { return counts[b] - counts[a]; });
        return h('section', { class: 'prof-card' }, [
          h('h3', { text: q.label }), h('p', { class: 'note', text: who.length + ' réponse(s)' }),
          h('div', { class: 'hbars' }, items.map(function (k) {
            var pc = Math.round(100 * counts[k] / who.length);
            return h('div', { class: 'hb sm light' }, [h('span', { class: 'hb-l', text: k }),
              h('span', { class: 'hb-track' }, [h('span', { class: 'hb-fill', style: 'width:' + pc + '%' })]),
              h('b', { class: 'hb-v', text: counts[k] + ' · ' + pc + ' %' })]);
          }))
        ]);
      }).filter(Boolean);
      return h('div', { class: 'prof-group' }, [h('h2', { class: 'prof-title', text: name + ' — ' + g.rows.length + ' inscrit(s)' }),
        cards.length ? h('div', { class: 'prof-grid' }, cards) : h('p', { class: 'note', text: 'Pas de questions à choix pour ce billet.' })]);
    }));
  }

  async function exportCsv() {
    var c = cacheRef(); if (!c) return;
    var mg = await sb.rpc('can_manage_event', { p_event: state.event });
    if (!mg.data) { alert('L’export de la liste est réservé aux responsables de l’événement.'); return; }
    sb.rpc('crm_log', { p_event: state.event, p_action: 'export', p_detail: { lignes: c.orders.length } });
    var qs = c.questions;
    var head = ['Nom', 'Téléphone', 'E-mail', 'Billet', 'Quantité', 'Montant HTG', 'Statut', 'Paiement', 'Référence', 'Date'].concat(qs.map(function (q) { return q.label; }), ['Présent', 'Accepte contact BiZ']);
    var lines = [head].concat(c.orders.map(function (o) {
      return [o.buyer_name, o.buyer_phone, o.buyer_email || '', o.ticket_types.name, o.quantity, o.amount_htg, o.status, o.payment_method || 'à payer', o.payment_ref || '', o.created_at]
        .concat(qs.map(function (q) { return ansText(q, (o.answers || {})[q.id]); }), [present(c, o) ? 'oui' : 'non', o.consent_biz ? 'oui' : 'non']);
    }));
    var csv = '\ufeff' + lines.map(function (r) { return r.map(function (v) { v = String(v == null ? '' : v); return /[";\n,]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }).join(';'); }).join('\r\n');
    var a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    a.download = 'participants-' + new Date().toISOString().slice(0, 10) + '.csv';
    document.body.appendChild(a); a.click(); a.remove();
  }
  var cacheRef = function () { return null; };

  function orderCard(o, tickets, refresh) {
    var phone = normPhone(o.buyer_phone);
    var review = isReview(o);
    var out = h('div', { class: 'oc-actions' });
    /* Candidature : on affiche les réponses, c'est sur elles que l'organisateur décide */
    var qs = review ? ((o.ticket_types.questions) || (o.events && o.events.questions) || []).filter(function (q) { return (o.answers || {})[q.id]; }) : [];
    var card = h('article', { class: 'oc oc-' + o.status }, [
      h('div', { class: 'oc-main' }, [
        h('b', { class: 'oc-name', text: o.buyer_name }),
        h('span', { text: o.quantity + ' × ' + o.ticket_types.name + (review && o.amount_htg === 0 ? '' : ' · ' + money(o.amount_htg)) }),
        review && o.amount_htg === 0
          ? h('span', { class: 'oc-pay', text: 'Sur candidature' })
          : !o.payment_method ? h('span', { class: 'oc-pay oc-unpaid', text: 'Réservation · paiement pas encore envoyé' + (o.pay_by && o.status === 'pending' ? ' · délai : ' + when(o.pay_by) : '') })
          : h('span', { class: 'oc-pay' }, [o.payment_method + ' · Réf. ', h('b', { text: o.payment_ref || '—' })]),
        h('span', { class: 'oc-meta', text: o.buyer_phone + ' · ' + when(o.created_at) }),
        qs.length ? h('dl', { class: 'oc-answers' }, qs.map(function (q) { return h('div', { class: q.type === 'photo' ? 'ans-ph' : null }, [h('dt', { text: q.label }), ansNode(q, o.answers[q.id])]); })) : null,
        o.reject_reason ? h('span', { class: 'oc-meta', text: 'Motif : ' + o.reject_reason }) : null,
        tickets.length ? h('span', { class: 'oc-meta', text: 'Billets : ' + tickets.map(function (t) { return t.code_hint + (t.checked_in_at ? ' ✓' : ''); }).join(', ') }) : null,
        o.status === 'pending' && o.approval_requested_by ? h('span', { class: 'oc-meta oc-unpaid', text: 'Validation sans preuve demandée par ' + o.approval_requested_by }) : null
      ]), out
    ]);
    if (o.proof_path) out.appendChild(h('button', { class: 'btn btn-ghost-dark', type: 'button', text: 'Voir la preuve', onclick: async function () {
      var s = await sb.storage.from('proofs').createSignedUrl(o.proof_path, 300);
      if (s.data) window.open(s.data.signedUrl, '_blank', 'noopener');
    } }));
    function sendBtn(codes) {
      return h('a', { class: 'btn btn-wa', target: '_blank', rel: 'noopener', href: 'https://wa.me/' + phone + '?text=' + encodeURIComponent(ticketsMessage(o, codes)), text: review ? 'Envoyer le badge sur WhatsApp' : 'Envoyer les billets sur WhatsApp' });
    }
    if (o.status === 'pending') {
      out.appendChild(h('button', { class: 'btn btn-gold', type: 'button', text: review ? 'Accepter ✓' : 'Paiement reçu ✓', onclick: async function (e) {
        e.target.disabled = true;
        var r = await sb.rpc('approve_order', { p_order: o.id });
        if (r.error) { alert(r.error.message); e.target.disabled = false; return; }
        if (r.data && r.data.pending) { out.replaceChildren(h('p', { class: 'note', text: 'Aucune preuve de paiement : demande de validation envoyée à un responsable.' })); return; }
        out.replaceChildren(sendBtn([1]));
        card.className = 'oc oc-paid';
      } }));
      out.appendChild(h('button', { class: 'btn btn-ghost-dark', type: 'button', text: 'Refuser', onclick: async function () {
        var why = prompt(review ? 'Motif du refus (facultatif, visible par la personne) :' : 'Motif du refus (visible par la personne) :', review ? '' : 'Paiement introuvable');
        if (why === null) return;
        var r = await sb.rpc('reject_order', { p_order: o.id, p_reason: why });
        if (r.error) alert(r.error.message); else refresh();
      } }));
    } else if (o.status === 'paid') {
      out.appendChild(sendBtn(tickets));
    }
    return card;
  }

  /* ---------- Scanner ---------- */
  async function scanner() {
    if (!(await requireAdmin())) return;
    var res = h('div', { class: 'scan-res', 'aria-live': 'assertive' }, [h('p', { text: 'Scannez un billet…' })]);
    var manual = h('form', { class: 'scan-manual' }, [
      h('label', null, ['Code du billet', h('input', { name: 'code', autocomplete: 'off', autocapitalize: 'characters', maxlength: 20 })]),
      h('button', { class: 'btn btn-navy', type: 'submit', text: 'Vérifier' })
    ]);
    manual.addEventListener('submit', function (e) { e.preventDefault(); check(manual.code.value); manual.code.value = ''; });
    app.replaceChildren(h('div', { class: 'panel scan-box' }, [h('div', { id: 'reader' }), res, manual]));
    var busy = false, last = '', lastAt = 0;
    async function check(raw) {
      var code = String(raw || '').trim();
      try { var u = new URL(code); code = u.searchParams.get('c') || code; } catch (_) {}
      code = code.toUpperCase();
      if (!code || busy || (code === last && Date.now() - lastAt < 4000)) return;
      busy = true; last = code; lastAt = Date.now();
      var r = await sb.rpc('check_in', { p_code: code });
      busy = false;
      var d = r.data || { result: 'invalid' };
      var map = { ok: ['ok', 'ENTRÉE VALIDÉE'], already: ['warn', 'DÉJÀ UTILISÉ'], revoked: ['bad', 'BADGE ANNULÉ — ENTRÉE REFUSÉE'], invalid: ['bad', 'BILLET INVALIDE'], other_org: ['bad', 'BILLET D’UN AUTRE ORGANISATEUR'] };
      var m = map[d.result] || map.invalid;
      res.className = 'scan-res ' + m[0];
      res.replaceChildren(h('b', { text: m[1] }),
        d.holder ? h('span', { text: d.holder + ' · ' + d.type }) : h('span', { text: code }),
        d.result === 'ok' ? h('span', { class: 'scan-id', text: 'Vérifiez la pièce d’identité : le nom doit être « ' + d.holder + ' ».' }) : '',
        d.result === 'revoked' ? h('span', { text: 'Ce badge a été annulé (partagé ou publié). Demandez à la personne d’ouvrir son nouveau badge dans son espace réservation.' }) : '',
        d.checked_in_at ? h('span', { text: 'Déjà scanné le ' + when(d.checked_in_at) + (d.by ? ' par ' + String(d.by).replace(/^scan : /, '') : '') }) : '');
      if (navigator.vibrate) navigator.vibrate(d.result === 'ok' ? 80 : [60, 60, 60]);
    }
    if (window.Html5Qrcode) {
      var cam = new window.Html5Qrcode('reader');
      cam.start({ facingMode: 'environment' }, { fps: 10, qrbox: { width: 240, height: 240 } }, check, function () {})
        .catch(function () { $('#reader').replaceChildren(h('p', { class: 'note', text: 'Caméra indisponible : utilisez la saisie du code ci-dessous.' })); });
    }
  }

  /* ---------- Base nationale (super-admin BiZ) ---------- */
  async function national() {
    if (!(await requireAdmin())) return;
    if (!ACCESS.superadmin) { app.replaceChildren(h('p', { class: 'note err', text: 'Réservé à l’équipe BiZ Insider.' })); return; }
    var st = await sb.rpc('national_stats');
    if (st.error) { app.replaceChildren(h('p', { class: 'note err', text: st.error.message })); return; }
    var d = st.data;
    var search = h('input', { type: 'search', placeholder: 'Nom, téléphone ou ville…', 'aria-label': 'Rechercher' });
    var onlyC = h('input', { type: 'checkbox' });
    var list = h('div', { class: 'orders' });
    app.replaceChildren(
      h('div', { class: 'adm-stats' }, [['Personnes', d.people], ['Contactables (consentement BiZ)', d.contactable], ['Venues à 2 événements ou plus', d.multi_event], ['Clients différents', d.multi_org]].map(function (x) {
        return h('div', null, [h('b', { text: String(x[1]) }), h('span', { text: x[0] })]);
      })),
      h('p', { class: 'note', text: 'Par client : ' + d.by_org.map(function (o) { return o.name + ' (' + o.people + ')'; }).join(' · ') }),
      h('div', { class: 'adm-bar' }, [search, h('label', { class: 'consent' }, [onlyC, h('span', { text: 'Seulement les contactables' })])]),
      list);
    async function load() {
      var q = sb.from('people').select('full_name, phone, email, city, consent_biz, first_seen, last_seen, orders(event_id)').order('last_seen', { ascending: false }).limit(200);
      var term = search.value.trim();
      if (term) q = q.or('full_name.ilike.%' + term.replace(/[%,()]/g, '') + '%,phone.ilike.%' + term.replace(/\D/g, '') + '%,city.ilike.%' + term.replace(/[%,()]/g, '') + '%');
      if (onlyC.checked) q = q.eq('consent_biz', true);
      var r = await q;
      if (r.error) { list.replaceChildren(h('p', { class: 'note err', text: r.error.message })); return; }
      if (!r.data.length) { list.replaceChildren(h('p', { class: 'note', text: 'Aucune personne.' })); return; }
      list.replaceChildren.apply(list, r.data.map(function (p) {
        var nEv = new Set((p.orders || []).map(function (o) { return o.event_id; })).size;
        return h('article', { class: 'oc ' + (p.consent_biz ? 'oc-paid' : 'oc-rejected') }, [h('div', { class: 'oc-main' }, [
          h('b', { class: 'oc-name', text: p.full_name }),
          h('span', { text: p.phone + (p.email ? ' · ' + p.email : '') + (p.city ? ' · ' + p.city : '') }),
          h('span', { class: 'oc-meta', text: nEv + ' événement(s) · vu le ' + when(p.last_seen) + ' · ' + (p.consent_biz ? 'contactable' : 'ne pas contacter') })
        ])]);
      }));
    }
    var tmr; search.addEventListener('input', function () { clearTimeout(tmr); tmr = setTimeout(load, 300); });
    onlyC.addEventListener('change', load);
    load();
  }

  ({ admin: dashboard, scan: scanner, people: national }[PAGE] || function () {})();
})();
