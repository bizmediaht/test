/* BiZ Insider — Espace organisateur : créer et modifier ses événements, ses types d'inscription et leurs formulaires.
   L'équipe BiZ (super-admin) gère aussi les organisateurs et leurs accès. */
(function () {
  'use strict';
  var SUPABASE_URL = 'https://sljzkbcpkecpvvpzskxa.supabase.co';
  var SUPABASE_KEY = 'sb_publishable_SSQwmuNgdfpoK-RJdBD0pw_TWgG-uA4';
  var app = document.querySelector('#app');
  if (!window.supabase) {
    app.replaceChildren(Object.assign(document.createElement('p'), { className: 'note err', textContent: 'La page n’a pas pu se charger. Vérifiez votre connexion, puis actualisez la page.' }));
    return;
  }
  /* Lien reçu par e-mail expiré ou déjà utilisé : l'adresse porte « #error=… ». La bibliothèque de connexion
     effacerait alors la session à chaque chargement : on retire l'erreur de l'adresse avant de l'initialiser. */
  var AUTH_ERR = null;
  if (/(^|[#&])error(_code)?=/.test(location.hash)) {
    var hp = new URLSearchParams(location.hash.slice(1));
    AUTH_ERR = hp.get('error_code') || hp.get('error');
    history.replaceState(null, '', location.pathname + location.search);
  }
  var sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
  var ROOT = document.body.getAttribute('data-root') || '';
  var TZ = 'America/Port-au-Prince';
  var ACCESS = null, ORG = null;

  /* ---------- utilitaires ---------- */
  function $(s, el) { return (el || document).querySelector(s); }
  function h(tag, attrs, kids) {
    var el = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) {
      if (k === 'text') el.textContent = attrs[k];
      else if (k === 'value') el.value = attrs[k] == null ? '' : attrs[k];
      else if (k.slice(0, 2) === 'on') el.addEventListener(k.slice(2), attrs[k]);
      else if (attrs[k] !== null && attrs[k] !== undefined && attrs[k] !== false) el.setAttribute(k, attrs[k] === true ? '' : attrs[k]);
    });
    (kids || []).forEach(function (c) { if (c) el.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); });
    return el;
  }
  function url(path) { return new URL(ROOT + path, location.href).href; }
  function msg(el, text, kind) { el.replaceChildren(text ? h('p', { class: 'note ' + (kind || ''), text: text }) : ''); }
  function slugify(s, max) {
    return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
      .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, max || 40).replace(/-+$/, '');
  }
  /* Numéro WhatsApp : chiffres seulement ; 8 chiffres = numéro haïtien, on ajoute l'indicatif 509 */
  function waNumber(v) { var d = String(v || '').replace(/\D/g, ''); if (d.length === 8) d = '509' + d; return d || null; }
  function rand(n) { return Math.random().toString(36).slice(2, 2 + n); }
  function money(n) { return n === 0 ? 'Gratuit' : new Intl.NumberFormat('fr-FR').format(n) + ' HTG'; }
  function errText(e) {
    var m = (e && e.message) || String(e || '');
    if (/foreign key|violates foreign key/i.test(m)) return 'Impossible : des personnes sont déjà inscrites. Fermez plutôt les inscriptions.';
    if (/duplicate key.*slug/i.test(m)) return 'Cette adresse est déjà utilisée par un autre événement.';
    if (/ends_after_start/i.test(m)) return 'La date de fin doit être après la date de début.';
    if (/row-level security|permission/i.test(m)) return 'Accès refusé : seul un responsable de l’organisation peut faire cette modification.';
    return m;
  }
  /* Heure de Port-au-Prince <-> date enregistrée (UTC) */
  function wall(t) {
    var p = {}; new Intl.DateTimeFormat('en-CA', { timeZone: TZ, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' })
      .formatToParts(new Date(t)).forEach(function (x) { p[x.type] = x.value; });
    return p;
  }
  function toInput(iso) {
    if (!iso) return '';
    var p = wall(iso); return p.year + '-' + p.month + '-' + p.day + 'T' + p.hour + ':' + p.minute;
  }
  function fromInput(v) {
    var m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(v || ''); if (!m) return null;
    var target = Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]);
    var t = target;
    for (var i = 0; i < 3; i++) {   // corrige l'écart avec le fuseau (heure d'été comprise)
      var p = wall(t);
      var seen = Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute);
      t += target - seen;
    }
    return new Date(t).toISOString();
  }
  function whenEvent(ev) {
    var f = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: TZ });
    var a = new Date(ev.starts_at), b = ev.ends_at ? new Date(ev.ends_at) : null;
    if (b && f.format(a) !== f.format(b)) { try { return f.formatRange(a, b); } catch (_) { return f.format(a) + ' – ' + f.format(b); } }
    return new Intl.DateTimeFormat('fr-FR', { dateStyle: 'long', timeStyle: 'short', timeZone: TZ }).format(a);
  }
  var SHARED = { id: '__shared', name: 'Événements partagés avec moi', role: 'shared' };
  function canEdit() { return ACCESS.superadmin || (ORG && ORG.role === 'owner'); }   // créer un événement dans l'organisation choisie
  function canEditEvent(ev) {   // modifier cet événement : équipe BiZ, responsable de l'organisation, ou responsable de l'événement
    if (ACCESS.superadmin) return true;
    if (ACCESS.orgs.some(function (o) { return o.id === ev.org_id && o.role === 'owner'; })) return true;
    return ACCESS.events.some(function (e) { return e.id === ev.id && e.role === 'owner'; });
  }
  function choices() { return ACCESS.orgs.concat(ACCESS.events.length ? [SHARED] : []); }

  /* ---------- Modèles de types d'inscription (formulaires prêts à l'emploi) ---------- */
  var OPT_STATUT = ['Étudiant', 'Jeune diplômé', 'Professionnel en poste', 'En recherche d’emploi', 'Entrepreneur', 'Autre'];
  var TEMPLATES = [
    { id: 'participant', label: 'Participant (réservation)', t: { name: 'Participant', description: 'Assistez à l’événement. Entrée sur réservation.', price_htg: 0, capacity: 300, requires_approval: false,
      questions: [
        { id: 'statut', type: 'select', label: 'Vous êtes', options: OPT_STATUT, required: true },
        { id: 'ville', type: 'text', label: 'Ville de résidence', required: true },
        { id: 'source', type: 'select', label: 'Comment avez-vous connu l’événement ?', options: ['WhatsApp', 'Facebook ou Instagram', 'Un ami ou un collègue', 'Mon école ou mon université', 'Radio ou télévision', 'Autre'], required: false }] } },
    { id: 'benevole', label: 'Bénévole (candidature)', t: { name: 'Bénévole', description: 'Rejoignez l’équipe d’organisation.', price_htg: 0, capacity: 50, requires_approval: true,
      questions: [
        { id: 'ville', type: 'text', label: 'Ville de résidence', required: true },
        { id: 'disponibilite', type: 'select', label: 'Disponibilité', options: ['Toute la durée de l’événement', 'Une partie seulement'], required: true },
        { id: 'poste', type: 'select', label: 'Poste souhaité', options: ['Accueil', 'Orientation des participants', 'Logistique', 'Communication (photos, réseaux sociaux)', 'Peu importe'], required: true },
        { id: 'motivation', type: 'textarea', label: 'Pourquoi voulez-vous être bénévole ?', required: true }] } },
    { id: 'payant', label: 'Billet payant', t: { name: 'Billet', description: '', price_htg: 1000, capacity: 200, requires_approval: false, questions: [] } },
    { id: 'exposant', label: 'Stand / exposant', t: { name: 'Stand', description: 'Un stand pour présenter votre entreprise.', price_htg: 10000, capacity: 20, requires_approval: false,
      questions: [
        { id: 'entreprise', type: 'text', label: 'Nom de l’entreprise', required: true },
        { id: 'secteur', type: 'text', label: 'Secteur d’activité', required: true },
        { id: 'fonction', type: 'text', label: 'Votre fonction', required: true }] } },
    { id: 'vide', label: 'Type vide', t: { name: 'Nouveau type', description: '', price_htg: 0, capacity: 100, requires_approval: false, questions: [] } }
  ];

  /* ---------- Démarrage ---------- */
  async function start() {
    var s = await sb.auth.getSession();
    if (!s.data.session) {
      app.replaceChildren(h('div', { class: 'panel' }, [
        h('h1', { class: 'ev-title', text: 'Espace organisateur' }),
        h('p', { class: 'lead', text: 'Connectez-vous d’abord.' }),
        h('a', { class: 'btn btn-navy', href: ROOT + 'admin/', text: 'Se connecter' })]));
      return;
    }
    var a = await sb.rpc('my_access');
    ACCESS = a.data || { orgs: [] };
    ACCESS.events = ACCESS.events || [];
    document.body.classList.add('logged');
    if (ACCESS.superadmin) document.body.classList.add('super');
    if (ACCESS.superadmin || ACCESS.orgs.some(function (o) { return o.role === 'owner'; })) document.body.classList.add('owner');
    if (ACCESS.superadmin || ACCESS.orgs.some(function (o) { return o.role === 'owner'; }) || ACCESS.events.some(function (e) { return e.role === 'owner'; })) document.body.classList.add('manager');
    $('#who').replaceChildren(h('span', { class: 'who-mail', text: s.data.session.user.email }),
      h('button', { class: 'side-out', type: 'button', onclick: async function () { await sb.auth.signOut(); location.href = ROOT + 'admin/'; } }, [h('span', { text: 'Déconnexion' })]));
    if (!ACCESS.superadmin && !ACCESS.orgs.length && !ACCESS.events.length) {
      app.replaceChildren(h('div', { class: 'panel' }, [h('h1', { class: 'ev-title', text: 'Compte non autorisé' }),
        h('p', { class: 'lead', text: 'Ce compte n’est rattaché à aucun organisateur. Demandez à BiZ Insider de vous ajouter.' })]));
      return;
    }
    window.addEventListener('hashchange', route);
    route();
  }

  function pickOrg() {
    var want = sessionStorage.getItem('espace-org');
    ORG = choices().filter(function (o) { return o.id === want; })[0] || choices()[0] || null;
  }

  function topBar(extra) {
    var kids = [];
    if (choices().length > 1) {
      var sel = h('select', { 'aria-label': 'Organisateur', onchange: function () { sessionStorage.setItem('espace-org', sel.value); location.hash = ''; route(); } },
        choices().map(function (o) { return h('option', { value: o.id, selected: ORG && o.id === ORG.id, text: o.name }); }));
      kids.push(sel);
    } else if (ORG) kids.push(h('b', { class: 'org-name', text: ORG.name }));
    var acts = h('div', { class: 'actions' }, extra || []);
    kids.push(acts);
    return h('div', { class: 'adm-bar' }, kids);
  }

  function route() {
    try { pickOrg(); } catch (_) { ORG = choices()[0]; }
    var hsh = location.hash.slice(1);
    if (hsh === 'organisateurs' && ACCESS.superadmin) return orgsView();
    if (hsh === 'nouveau') return newEventView();
    if (hsh === 'page') return pageView();
    if (hsh === 'equipe-scan') return scanTeamView();
    var m = /^ev=([0-9a-f-]{36})$/.exec(hsh);
    if (m) return editorView(m[1]);
    listView();
  }

  /* ---------- Liste des événements ---------- */
  async function listView() {
    if (!ORG) { app.replaceChildren(topBar(), h('p', { class: 'note', text: 'Aucun organisateur. Créez-en un dans « Organisateurs ».' })); return; }
    app.replaceChildren(topBar(canEdit() ? [h('a', { class: 'btn btn-gold', href: '#nouveau', text: '+ Nouvel événement' })] : []), h('p', { class: 'note', text: 'Chargement…' }));
    var q = sb.from('events').select('id, org_id, slug, title, venue, starts_at, ends_at, is_published, is_listed, preview_token, organizations(name), ticket_types(id, name, is_open, capacity)').order('starts_at', { ascending: false });
    q = ORG.id === SHARED.id ? q.in('id', ACCESS.events.map(function (e) { return e.id; })) : q.eq('org_id', ORG.id);
    var r = await q;
    if (r.error) { app.replaceChildren(app.firstChild, h('p', { class: 'note err', text: errText(r.error) })); return; }
    var list = h('div', { class: 'orders' });
    if (!canEdit() && ORG.id !== SHARED.id) list.appendChild(h('p', { class: 'note', text: 'Vous pouvez consulter ces événements. Seul un responsable de l’organisation peut les modifier.' }));
    if (!r.data.length) list.appendChild(h('p', { class: 'note', text: 'Pas encore d’événement. Cliquez sur « Nouvel événement » pour commencer.' }));
    r.data.forEach(function (ev) {
      var open = ev.ticket_types.filter(function (t) { return t.is_open; }).map(function (t) { return t.name; });
      list.appendChild(h('article', { class: 'oc ' + (ev.is_published ? 'oc-paid' : 'oc-pending') }, [
        h('div', { class: 'oc-main' }, [
          h('b', { class: 'oc-name', text: ev.title + (ORG.id === SHARED.id && ev.organizations ? ' — ' + ev.organizations.name : '') }),
          h('span', { text: whenEvent(ev) + (ev.venue ? ' · ' + ev.venue : '') }),
          h('span', { class: 'oc-meta', text: (ev.is_published ? 'Publié' : 'Brouillon (non publié)') + ' · ' + ev.ticket_types.length + ' type(s) d’inscription' + (open.length ? ' · ouverts : ' + open.join(', ') : ' · aucun ouvert') })
        ]),
        h('div', { class: 'oc-actions' }, [
          h('a', { class: 'btn btn-gold', href: '#ev=' + ev.id, text: canEditEvent(ev) ? 'Modifier' : 'Voir' }),
          h('a', { class: 'btn btn-ghost-dark', href: url('billetterie/?e=' + ev.slug + (ev.is_published ? '' : '&preview=' + ev.preview_token)), target: '_blank', rel: 'noopener', text: ev.is_published ? 'Page publique' : 'Aperçu privé' })
        ])
      ]));
    });
    app.replaceChildren(app.firstChild, list);
  }

  /* ---------- Détails d'un événement (création et modification) ---------- */
  function detailsForm(ev, onSaved) {
    var st = h('div', { 'aria-live': 'polite' });
    var methods = (ev.payment_methods || 'MonCash, NatCash').split(/\s*,\s*/);
    var f = h('form', { class: 'panel ed-form' }, [
      h('h2', { text: ev.id ? 'Informations' : 'Nouvel événement' }),
      h('label', null, ['Nom de l’événement', h('input', { name: 'title', required: true, maxlength: 120, value: ev.title })]),
      h('label', null, ['Description courte', h('textarea', { name: 'description', rows: 3, maxlength: 600, value: ev.description })]),
      h('label', null, ['Lieu', h('input', { name: 'venue', maxlength: 160, value: ev.venue, placeholder: 'Ex. Hôtel Roi Christophe, Cap-Haïtien' })]),
      h('div', { class: 'row' }, [
        h('label', null, ['Début (heure d’Haïti)', h('input', { name: 'starts', type: 'datetime-local', required: true, value: toInput(ev.starts_at) })]),
        h('label', null, ['Fin (facultatif, pour plusieurs jours)', h('input', { name: 'ends', type: 'datetime-local', value: toInput(ev.ends_at) })])
      ]),
      h('div', { class: 'row' }, [
        h('label', null, ['Numéro qui reçoit les paiements', h('input', { name: 'payment_number', required: true, maxlength: 30, value: ev.payment_number || '', placeholder: 'Ex. 4872-2671' })]),
        h('fieldset', { class: 'ed-checks' }, [h('legend', { text: 'Moyens de paiement' })].concat(['MonCash', 'NatCash'].map(function (m) {
          return h('label', { class: 'consent' }, [h('input', { type: 'checkbox', name: 'm_' + m, checked: methods.indexOf(m) >= 0 }), h('span', { text: m })]);
        })))
      ]),
      h('button', { class: 'btn btn-navy', type: 'submit', text: ev.id ? 'Enregistrer' : 'Créer l’événement' }), st
    ]);
    if (!(ev.id ? canEditEvent(ev) : canEdit())) Array.prototype.forEach.call(f.elements, function (x) { x.disabled = true; });
    f.addEventListener('submit', async function (e) {
      e.preventDefault();
      var starts = fromInput(f.starts.value), ends = f.ends.value ? fromInput(f.ends.value) : null;
      if (ends && ends < starts) return msg(st, 'La fin doit être après le début.', 'err');
      var pm = ['MonCash', 'NatCash'].filter(function (m) { return f['m_' + m].checked; });
      if (!pm.length) return msg(st, 'Choisissez au moins un moyen de paiement.', 'err');
      var row = { title: f.title.value.trim(), description: f.description.value.trim() || null, venue: f.venue.value.trim() || null,
        starts_at: starts, ends_at: ends, payment_number: f.payment_number.value.trim(), payment_methods: pm.join(', ') };
      var btn = $('button[type=submit]', f); btn.disabled = true;
      var r;
      if (ev.id) r = await sb.from('events').update(row).eq('id', ev.id).select('id').single();
      else {
        row.org_id = ORG.id; row.slug = (slugify(row.title, 50) || 'evenement') + '-' + rand(4); row.is_published = false;
        r = await sb.from('events').insert(row).select('id').single();
      }
      btn.disabled = false;
      if (r.error) return msg(st, errText(r.error), 'err');
      msg(st, 'Enregistré ✓', 'ok');
      onSaved(r.data.id);
    });
    return f;
  }

  function newEventView() {
    if (!canEdit()) { location.hash = ''; return; }
    app.replaceChildren(topBar([h('a', { class: 'btn btn-ghost-dark', href: '#', text: '← Mes événements' })]),
      detailsForm({}, function (id) { location.hash = 'ev=' + id; }));
  }

  /* ---------- Éditeur d'un événement ---------- */
  async function editorView(id) {
    app.replaceChildren(topBar([h('a', { class: 'btn btn-ghost-dark', href: '#', text: '← Mes événements' })]), h('p', { class: 'note', text: 'Chargement…' }));
    var r = await sb.from('events').select('*, organizations(slug, name), ticket_types(*)').eq('id', id).single();
    if (r.error || !r.data) { app.replaceChildren(app.firstChild, h('p', { class: 'note err', text: 'Événement introuvable.' })); return; }
    var ev = r.data;
    var inOrg = ACCESS.orgs.some(function (o) { return o.id === ev.org_id; });
    if (!inOrg && !ACCESS.events.some(function (e) { return e.id === ev.id; })) { app.replaceChildren(app.firstChild, h('p', { class: 'note err', text: 'Accès refusé.' })); return; }
    if (inOrg && (!ORG || ORG.id !== ev.org_id)) { sessionStorage.setItem('espace-org', ev.org_id); pickOrg(); app.replaceChildren(topBar([h('a', { class: 'btn btn-ghost-dark', href: '#', text: '← Mes événements' })])); }
    var types = ev.ticket_types.slice().sort(function (a, b) { return a.sort - b.sort; });
    var reload = function () { editorView(id); };

    /* Publication et liens */
    var pubSt = h('div', { 'aria-live': 'polite' });
    var pubLink = url('billetterie/?e=' + ev.slug), prevLink = pubLink + '&preview=' + ev.preview_token;
    var pub = h('section', { class: 'panel ed-pub' }, [
      h('h1', { class: 'ev-title', text: ev.title }),
      h('p', { class: 'lead', text: whenEvent(ev) + (ev.venue ? ' · ' + ev.venue : '') }),
      h('p', { class: 'ed-state ' + (ev.is_published ? 'on' : 'off'), text: ev.is_published ? 'Publié : les inscriptions ouvertes sont accessibles au public.' : 'Brouillon : seul l’aperçu privé est visible.' }),
      h('div', { class: 'actions' }, [
        canEditEvent(ev) ? h('button', { class: 'btn ' + (ev.is_published ? 'btn-ghost-dark' : 'btn-gold'), type: 'button', text: ev.is_published ? 'Dépublier' : 'Publier', onclick: async function () {
          var x = await sb.from('events').update({ is_published: !ev.is_published }).eq('id', ev.id);
          if (x.error) return msg(pubSt, errText(x.error), 'err');
          reload();
        } }) : null,
        h('a', { class: 'btn btn-ghost-dark', href: prevLink, target: '_blank', rel: 'noopener', text: 'Aperçu privé' }),
        ev.is_published ? h('a', { class: 'btn btn-ghost-dark', href: pubLink, target: '_blank', rel: 'noopener', text: 'Page publique' }) : null,
        ev.organizations ? h('a', { class: 'btn btn-ghost-dark', href: url('p/?o=' + ev.organizations.slug + (ev.is_published ? '&e=' + ev.slug : '&e=' + ev.slug + '&preview=' + ev.preview_token)), target: '_blank', rel: 'noopener', text: 'Page de l’organisateur' }) : null
      ]),
      h('p', { class: 'note ed-link' }, ['Lien à partager : ', h('code', { text: pubLink })]),
      ACCESS.superadmin ? h('label', { class: 'consent' }, [h('input', { type: 'checkbox', checked: ev.is_listed, onchange: async function (e2) {
        var x = await sb.from('events').update({ is_listed: e2.target.checked }).eq('id', ev.id);
        msg(pubSt, x.error ? errText(x.error) : 'Enregistré ✓', x.error ? 'err' : 'ok');
      } }), h('span', { text: 'Afficher dans la liste publique de la billetterie BiZ (réservé à l’équipe BiZ)' })]) : null,
      pubSt
    ]);

    /* Types d'inscription */
    var typesBox = h('section', { class: 'ed-types' }, [
      h('h2', { text: 'Inscriptions et formulaires' }),
      h('p', { class: 'note', text: 'Chaque type d’inscription a son formulaire : participants, bénévoles, stands… Un type fermé reste invisible pour le public.' })
    ]);
    types.forEach(function (t, i) { typesBox.appendChild(typeCard(ev, t, i, types, reload)); });
    if (canEditEvent(ev)) {
      var tplSel = h('select', { 'aria-label': 'Modèle' }, TEMPLATES.map(function (x) { return h('option', { value: x.id, text: x.label }); }));
      var addSt = h('div', { 'aria-live': 'polite' });
      typesBox.appendChild(h('div', { class: 'panel ed-add' }, [
        h('h3', { text: 'Ajouter un type d’inscription' }),
        h('div', { class: 'row' }, [h('label', null, ['Partir du modèle', tplSel]),
          h('button', { class: 'btn btn-gold', type: 'button', text: 'Ajouter', onclick: async function () {
            var tpl = TEMPLATES.filter(function (x) { return x.id === tplSel.value; })[0].t;
            var keys = types.map(function (x) { return x.key; }), key = slugify(tpl.name, 30) || 'type', k = key, n = 2;
            while (keys.indexOf(k) >= 0) k = key + '-' + (n++);
            var row = Object.assign({}, tpl, { event_id: ev.id, key: k, sort: (types.length ? types[types.length - 1].sort : 0) + 1,
              is_open: false, price_confirmed: tpl.price_htg === 0, questions: JSON.parse(JSON.stringify(tpl.questions)) });
            var x = await sb.from('ticket_types').insert(row);
            if (x.error) return msg(addSt, errText(x.error), 'err');
            reload();
          } })]), addSt]));
    }

    /* replaceChildren écrirait « null » pour un panneau absent : on ne lui passe que des éléments */
    app.replaceChildren.apply(app, [app.firstChild, pub, canEditEvent(ev) ? await scanPanel(ev) : null, canEditEvent(ev) ? await payPointsPanel(ev, reload) : null, await sessionsPanel(ev), typesBox, await teamPanel(ev), detailsForm(ev, reload),
      canEditEvent(ev) ? h('section', { class: 'panel ed-danger' }, [
        h('h2', { text: 'Supprimer l’événement' }),
        h('p', { class: 'note', text: 'Possible seulement si personne n’est encore inscrit.' }),
        h('button', { class: 'btn btn-ghost-dark', type: 'button', text: 'Supprimer définitivement', onclick: async function (e2) {
          if (!confirm('Supprimer « ' + ev.title + ' » et tous ses formulaires ?')) return;
          var x = await sb.from('events').delete().eq('id', ev.id);
          if (x.error) return msg(e2.target.parentNode.appendChild(h('div')), errText(x.error), 'err');
          location.hash = '';
        } })]) : null].filter(Boolean));
  }

  /* ---------- Onglet « Équipe de scan » : les accès de scan d'un événement, sans passer par l'éditeur ---------- */
  async function scanTeamView() {
    app.replaceChildren(topBar(), h('p', { class: 'note', text: 'Chargement…' }));
    var q = sb.from('events').select('id, org_id, slug, title, starts_at, ends_at, venue').order('starts_at', { ascending: false });
    q = !ORG || ORG.id === SHARED.id ? q.in('id', ACCESS.events.map(function (e) { return e.id; })) : q.eq('org_id', ORG.id);
    var r = await q;
    var evs = (r.data || []).filter(canEditEvent);
    if (!evs.length) { app.replaceChildren(app.firstChild, h('p', { class: 'note', text: 'Aucun événement que vous pouvez gérer ici.' })); return; }
    // Par défaut : le prochain événement (ou en cours), sinon le plus récent
    var now = Date.now();
    var upcoming = evs.filter(function (e) { return new Date(e.ends_at || e.starts_at).getTime() >= now; }).sort(function (a, b) { return new Date(a.starts_at) - new Date(b.starts_at); });
    var want = sessionStorage.getItem('espace-scan-ev');
    var cur = evs.filter(function (e) { return e.id === want; })[0] || upcoming[0] || evs[0];
    var sel = h('select', { 'aria-label': 'Événement', onchange: function () { sessionStorage.setItem('espace-scan-ev', sel.value); scanTeamView(); } },
      evs.map(function (e) { return h('option', { value: e.id, selected: e.id === cur.id, text: e.title + ' — ' + whenEvent(e) }); }));
    var panel = await scanPanel(cur, scanTeamView);
    app.replaceChildren(app.firstChild, h('div', { class: 'adm-bar' }, [sel]), panel, await payPointsPanel(cur, scanTeamView));
  }

  /* Ateliers réservables de l'événement : places prises / capacité, par session (lecture seule) */
  async function sessionsPanel(ev) {
    var r = await sb.from('event_sessions').select('id, slot, title, room, starts_at, ends_at, capacity, sort, order_sessions(orders(status))').eq('event_id', ev.id).order('sort');
    var list = r.data || [];
    if (!list.length) return null;
    function hm(d) { return new Intl.DateTimeFormat('fr-FR', { hour: '2-digit', minute: '2-digit', timeZone: 'America/Port-au-Prince' }).format(new Date(d)).replace(':', 'h'); }
    var slots = {};
    list.forEach(function (x) {
      x.taken = (x.order_sessions || []).filter(function (y) { return y.orders && y.orders.status !== 'rejected'; }).length;
      (slots[x.slot] = slots[x.slot] || []).push(x);
    });
    return h('section', { class: 'panel' }, [
      h('h2', { text: 'Ateliers réservés' }),
      h('p', { class: 'note', text: 'Places prises dans chaque atelier, en direct. Les inscriptions refusées ne comptent pas.' }),
      h('div', { class: 'ses-grid' }, Object.keys(slots).sort(function (a, b) { return a - b; }).map(function (k) {
        var xs = slots[k];
        return h('div', { class: 'ses-col' }, [h('h3', { text: 'Session ' + k + ' · ' + hm(xs[0].starts_at) + ' – ' + hm(xs[0].ends_at) })].concat(xs.map(function (x) {
          var pct = Math.min(100, Math.round(100 * x.taken / x.capacity));
          return h('div', { class: 'ses-row' }, [
            h('div', { class: 'ses-top' }, [h('b', { text: x.title }), h('span', { text: x.taken + ' / ' + x.capacity })]),
            h('small', { text: x.room || '' }),
            h('div', { class: 'ses-bar', role: 'img', 'aria-label': pct + ' % des places prises' }, [h('i', { style: 'width:' + pct + '%' })])
          ]);
        })));
      }))
    ]);
  }

  /* ---------- Équipe de scan : un code par personne, sans compte, pour scanner à l'entrée ---------- */
  async function scanPanel(ev, refresh) {
    refresh = refresh || function () { refresh(); };
    var st = h('div', { 'aria-live': 'polite' });
    var scanUrl = url('scan/');
    var r = await sb.from('scan_access').select('id, label, code, created_at, revoked_at, last_used_at, scans').eq('event_id', ev.id).order('created_at');
    function fmt(c) { return c.slice(0, 4) + '-' + c.slice(4); }
    function share(a) {
      return 'Bonjour ' + a.label + ', voici ton accès pour scanner les billets de « ' + ev.title + ' ».\n'
        + 'Ouvre ce lien sur ton téléphone : ' + scanUrl + '#' + a.code + '\n'
        + '(ou ouvre ' + scanUrl + ' et tape le code ' + fmt(a.code) + ')';
    }
    var active = (r.data || []).filter(function (a) { return !a.revoked_at; });
    var rows = h('div', { class: 'orders' }, active.map(function (a) {
      return h('article', { class: 'oc oc-paid scan-acc' }, [
        h('div', { class: 'oc-main' }, [
          h('b', { class: 'oc-name', text: a.label }),
          h('span', { class: 'scan-code', text: fmt(a.code) }),
          h('span', { class: 'oc-meta', text: a.scans + ' entrée(s) validée(s)' + (a.last_used_at ? ' · dernière utilisation ' + new Intl.DateTimeFormat('fr-FR', { dateStyle: 'short', timeStyle: 'short', timeZone: TZ }).format(new Date(a.last_used_at)) : ' · pas encore utilisé') })
        ]),
        h('div', { class: 'oc-actions' }, [
          h('a', { class: 'btn btn-wa', href: 'https://wa.me/?text=' + encodeURIComponent(share(a)), target: '_blank', rel: 'noopener', text: 'Envoyer sur WhatsApp' }),
          h('button', { class: 'btn btn-ghost-dark', type: 'button', text: 'Copier le lien', onclick: function (e) {
            navigator.clipboard.writeText(scanUrl + '#' + a.code).then(function () { e.target.textContent = 'Lien copié ✓'; }); } }),
          h('button', { class: 'linkbtn dark', type: 'button', text: 'Retirer l’accès', onclick: async function () {
            if (!confirm('Retirer l’accès de ' + a.label + ' ? Son code ne fonctionnera plus.')) return;
            var x = await sb.from('scan_access').update({ revoked_at: new Date().toISOString() }).eq('id', a.id);
            if (x.error) return msg(st, errText(x.error), 'err');
            refresh();
          } })
        ])
      ]);
    }));
    var f = h('form', { class: 'row' }, [
      h('input', { name: 'label', required: true, maxlength: 60, placeholder: 'Nom de la personne (ex. Jean — porte A)', 'aria-label': 'Nom de la personne' }),
      h('button', { class: 'btn btn-gold', type: 'submit', text: 'Créer un accès' })
    ]);
    f.addEventListener('submit', async function (e) {
      e.preventDefault();
      var x = await sb.rpc('create_scan_access', { p_event: ev.id, p_label: f.label.value.trim() });
      if (x.error) return msg(st, errText(x.error), 'err');
      refresh();
    });
    return h('section', { class: 'panel ed-scan' }, [
      h('h2', { text: 'Équipe de scan' }),
      h('p', { class: 'note' }, ['Créez un accès pour chaque personne qui scanne à l’entrée : pas de compte à créer. Envoyez-lui son lien ; '
        + 'le téléphone garde le code et la personne peut ajouter le scanner à son écran d’accueil. Lien général : ', h('code', { text: scanUrl }),
        '. Les codes cessent de fonctionner 2 jours après la fin de l’événement.']),
      active.length ? rows : h('p', { class: 'note', text: 'Aucun accès pour l’instant.' }),
      f, st
    ]);
  }

  /* ---------- Points de paiement : un guichet par partenaire (ex. bureau Zero Loss), sans compte, avec un code d'accès ---------- */
  async function payPointsPanel(ev, refresh) {
    var st = h('div', { 'aria-live': 'polite' });
    var payUrl = url('paiement/');
    var r = await sb.rpc('pay_points_overview', { p_event: ev.id });
    function fmt(c) { return c.slice(0, 4) + '-' + c.slice(4); }
    function nfx(n) { return new Intl.NumberFormat('fr-FR').format(n || 0); }
    function share(a) {
      return 'Bonjour, voici l’accès du guichet « ' + a.label + ' » pour encaisser les participations à « ' + ev.title + ' ».\n'
        + 'Ouvrez ce lien : ' + payUrl + '#' + a.code + '\n'
        + '(ou ouvrez ' + payUrl + ' et tapez le code ' + fmt(a.code) + ')\n'
        + 'Ce code est confidentiel : il permet de valider des paiements.';
    }
    var active = (r.data || []).filter(function (a) { return !a.revoked_at; });
    var rows = h('div', { class: 'orders' }, active.map(function (a) {
      return h('article', { class: 'oc oc-paid scan-acc' }, [
        h('div', { class: 'oc-main' }, [
          h('b', { class: 'oc-name', text: a.label }),
          a.address || a.hours ? h('span', { class: 'oc-meta', text: [a.address, a.hours].filter(Boolean).join(' · ') }) : null,
          h('span', { class: 'scan-code', text: fmt(a.code) }),
          h('span', { class: 'oc-meta', text: a.paid + ' paiement(s) validé(s) · ' + nfx(a.total_htg) + ' HTG encaissés · ' + a.waiting + ' personne(s) attendue(s)' })
        ]),
        h('div', { class: 'oc-actions' }, [
          h('a', { class: 'btn btn-wa', href: 'https://wa.me/?text=' + encodeURIComponent(share(a)), target: '_blank', rel: 'noopener', text: 'Envoyer l’accès sur WhatsApp' }),
          h('button', { class: 'btn btn-ghost-dark', type: 'button', text: 'Modifier', onclick: async function () {
            var addr = prompt('Adresse de « ' + a.label + ' » (visible par les participants) :', a.address || ''); if (addr === null) return;
            var hrs = prompt('Horaires (ex. Lun–ven, 9 h – 16 h) :', a.hours || ''); if (hrs === null) return;
            var x = await sb.from('pay_points').update({ address: addr.trim() || null, hours: hrs.trim() || null }).eq('id', a.id);
            if (x.error) return msg(st, errText(x.error), 'err');
            refresh();
          } }),
          h('button', { class: 'linkbtn dark', type: 'button', text: 'Fermer ce guichet', onclick: async function () {
            if (!confirm('Fermer le guichet « ' + a.label + ' » ? Son code ne fonctionnera plus et les participants ne pourront plus le choisir.')) return;
            var x = await sb.from('pay_points').update({ revoked_at: new Date().toISOString() }).eq('id', a.id);
            if (x.error) return msg(st, errText(x.error), 'err');
            refresh();
          } })
        ])
      ]);
    }));
    var f = h('form', { class: 'pp-new' }, [
      h('input', { name: 'label', required: true, maxlength: 80, placeholder: 'Nom du point (ex. Bureau Zero Loss — Cap-Haïtien)', 'aria-label': 'Nom du point de paiement' }),
      h('input', { name: 'address', maxlength: 160, placeholder: 'Adresse', 'aria-label': 'Adresse' }),
      h('input', { name: 'hours', maxlength: 80, placeholder: 'Horaires (ex. Lun–ven, 9 h – 16 h)', 'aria-label': 'Horaires' }),
      h('button', { class: 'btn btn-gold', type: 'submit', text: 'Créer un point de paiement' })
    ]);
    f.addEventListener('submit', async function (e) {
      e.preventDefault();
      var x = await sb.rpc('create_pay_point', { p_event: ev.id, p_label: f.label.value.trim(), p_address: f.address.value, p_hours: f.hours.value });
      if (x.error) return msg(st, errText(x.error), 'err');
      refresh();
    });
    return h('section', { class: 'panel ed-scan' }, [
      h('h2', { text: 'Points de paiement' }),
      h('p', { class: 'note' }, ['Chaque partenaire qui encaisse en espèces a son guichet en ligne : ', h('code', { text: payUrl }),
        '. Il ne voit que les participants qui ont choisi de payer chez lui. Pour valider, l’agent tape le code affiché sur le téléphone du participant : '
        + 'la participation est confirmée tout de suite, le badge est envoyé, et un numéro de reçu est créé. Chaque validation est notée au journal du CRM.']),
      active.length ? rows : h('p', { class: 'note', text: 'Aucun point de paiement pour l’instant.' }),
      f, st
    ]);
  }

  /* ---------- Organisateurs de l'événement (plusieurs e-mails par événement) ---------- */
  async function teamPanel(ev) {
    var st = h('div', { 'aria-live': 'polite' });
    var r = await sb.from('event_members').select('email, role').eq('event_id', ev.id).order('created_at');
    var mine = (ACCESS.email || '').toLowerCase();
    var list = h('ul', { class: 'ed-members' }, (r.data || []).map(function (m) {
      return h('li', null, [m.email + ' — ' + (m.role === 'owner' ? 'responsable' : 'service client') + ' ',
        canEditEvent(ev) && m.email !== mine ? h('button', { class: 'linkbtn dark', type: 'button', text: 'Retirer', onclick: async function () {
          if (!confirm('Retirer l’accès de ' + m.email + ' à cet événement ?')) return;
          var x = await sb.from('event_members').delete().eq('event_id', ev.id).eq('email', m.email);
          if (x.error) return msg(st, errText(x.error), 'err');
          editorView(ev.id);
        } }) : null]);
    }));
    var f = h('form', { class: 'row ed-member' }, [
      h('input', { name: 'email', type: 'email', required: true, placeholder: 'E-mail de l’organisateur', 'aria-label': 'E-mail' }),
      h('select', { name: 'role', 'aria-label': 'Rôle' }, [h('option', { value: 'owner', text: 'Responsable (pilote l’événement)' }), h('option', { value: 'staff', text: 'Service client (suivi des inscrits, sans accès aux codes ni aux badges)' })]),
      h('button', { class: 'btn btn-ghost-dark', type: 'submit', text: 'Ajouter' })
    ]);
    f.addEventListener('submit', async function (e) {
      e.preventDefault();
      var x = await sb.from('event_members').insert({ event_id: ev.id, email: f.email.value.trim().toLowerCase(), role: f.role.value });
      if (x.error) return msg(st, /duplicate/i.test(x.error.message) ? 'Cette personne a déjà accès.' : /check/i.test(x.error.message) ? 'E-mail invalide.' : errText(x.error), 'err');
      editorView(ev.id);
    });
    return h('section', { class: 'panel ed-team' }, [
      h('h2', { text: 'Organisateurs de cet événement' }),
      h('p', { class: 'note', text: 'Ces personnes accèdent à cet événement seulement. Elles créent leur compte sur la page de connexion avec leur e-mail. L’équipe de ' + ((ev.organizations && ev.organizations.name) || 'l’organisation') + ' y a aussi accès.' }),
      (r.data || []).length ? list : h('p', { class: 'note', text: 'Personne d’autre pour l’instant.' }),
      canEditEvent(ev) ? f : null, st
    ]);
  }

  /* ---------- Un type d'inscription et son formulaire ---------- */
  function typeCard(ev, t, idx, all, reload) {
    var st = h('div', { 'aria-live': 'polite' });
    var qs = JSON.parse(JSON.stringify(t.questions || ev.questions || []));
    var qBox = h('div', { class: 'q-list' });
    function drawQuestions() {
      qBox.replaceChildren.apply(qBox, qs.map(function (q, i) {
        var opts = h('textarea', { rows: 3, 'aria-label': 'Choix', placeholder: 'Un choix par ligne', value: (q.options || []).join('\n'),
          oninput: function () { q.options = opts.value.split('\n').map(function (s) { return s.trim(); }).filter(Boolean); } });
        var optWrap = h('label', { class: 'q-opts', hidden: q.type !== 'select' && q.type !== 'multi' }, ['Choix proposés (un par ligne)', opts]);
        var type = h('select', { 'aria-label': 'Type de réponse', onchange: function () { q.type = type.value; optWrap.hidden = q.type !== 'select' && q.type !== 'multi'; if ((q.type === 'select' || q.type === 'multi') && !q.options) q.options = []; if (q.type === 'multi') q.max = q.max || 3; } },
          [['text', 'Réponse courte'], ['textarea', 'Réponse longue'], ['select', 'Liste de choix (une réponse)'], ['multi', 'Plusieurs choix (3 au maximum)'], ['photo', 'Photo (réduite automatiquement)'], ['socials', 'Réseaux sociaux'], ['birth', 'Date de naissance (jour, mois, année)']].map(function (o) { return h('option', { value: o[0], selected: q.type === o[0], text: o[1] }); }));
        return h('div', { class: 'q-row' }, [
          h('div', { class: 'row' }, [
            h('label', { class: 'q-label' }, ['Question ' + (i + 1), h('input', { maxlength: 140, required: true, value: q.label, oninput: function (e) { q.label = e.target.value; } })]),
            h('label', null, ['Type de réponse', type])
          ]),
          optWrap,
          h('div', { class: 'q-tools' }, [
            h('label', { class: 'consent' }, [h('input', { type: 'checkbox', checked: !!(q.required || q.form_required), onchange: function (e) { if (q.form_required) { if (!e.target.checked) delete q.form_required; } else q.required = e.target.checked; } }), h('span', { text: 'Obligatoire' })]),
            h('button', { class: 'linkbtn dark', type: 'button', text: '↑', title: 'Monter', disabled: i === 0, onclick: function () { qs.splice(i - 1, 0, qs.splice(i, 1)[0]); drawQuestions(); } }),
            h('button', { class: 'linkbtn dark', type: 'button', text: '↓', title: 'Descendre', disabled: i === qs.length - 1, onclick: function () { qs.splice(i + 1, 0, qs.splice(i, 1)[0]); drawQuestions(); } }),
            h('button', { class: 'linkbtn dark', type: 'button', text: 'Retirer', onclick: function () { qs.splice(i, 1); drawQuestions(); } })
          ])
        ]);
      }));
    }
    drawQuestions();

    var f = h('form', { class: 'ed-type-form' }, [
      h('div', { class: 'row' }, [
        h('label', null, ['Nom', h('input', { name: 'name', required: true, maxlength: 60, value: t.name })]),
        h('label', null, ['Prix (HTG, 0 = gratuit)', h('input', { name: 'price', type: 'number', min: 0, step: 50, required: true, value: t.price_htg })]),
        h('label', null, ['Places', h('input', { name: 'capacity', type: 'number', min: 0, step: 1, required: true, value: t.capacity })])
      ]),
      h('label', null, ['Description', h('input', { name: 'description', maxlength: 200, value: t.description })]),
      h('div', { class: 'row' }, [
        h('label', null, ['Titre de la section sur votre page', h('input', { name: 'section_title', maxlength: 120, value: t.section_title, placeholder: 'Ex. Réservez votre place.' })]),
        h('label', null, ['Texte de la section', h('textarea', { name: 'section_text', rows: 2, maxlength: 800, value: t.section_text, placeholder: 'Quelques phrases pour présenter cette inscription' })])
      ]),
      h('div', { class: 'ed-checks-row' }, [
        h('label', { class: 'consent' }, [h('input', { type: 'checkbox', name: 'review', checked: t.requires_approval }), h('span', { text: 'Sur candidature (vous acceptez ou refusez chaque demande)' })]),
        h('label', { class: 'consent' }, [h('input', { type: 'checkbox', name: 'confirmed', checked: t.price_confirmed }), h('span', { text: 'Prix définitif' })]),
        h('label', { class: 'consent' }, [h('input', { type: 'checkbox', name: 'open', checked: t.is_open }), h('span', { text: 'Inscriptions ouvertes au public' })])
      ]),
      h('h4', { text: 'Questions du formulaire' }),
      h('p', { class: 'note', text: 'Le nom, le numéro WhatsApp, l’e-mail et les consentements sont toujours demandés : inutile de les ajouter.' }),
      qBox,
      h('button', { class: 'btn btn-ghost-dark', type: 'button', text: '+ Ajouter une question', onclick: function () { qs.push({ id: '', type: 'text', label: '', required: false }); drawQuestions(); } }),
      h('div', { class: 'actions' }, [
        h('button', { class: 'btn btn-navy', type: 'submit', text: 'Enregistrer ce type' }),
        h('a', { class: 'btn btn-ghost-dark', href: url('billetterie/?e=' + ev.slug + '&preview=' + ev.preview_token), target: '_blank', rel: 'noopener', text: 'Voir le formulaire' }),
        idx > 0 ? h('button', { class: 'linkbtn dark', type: 'button', text: '↑ Monter', onclick: async function () { await swap(all[idx - 1]); } }) : null,
        h('button', { class: 'linkbtn dark', type: 'button', text: 'Supprimer ce type', onclick: async function () {
          if (!confirm('Supprimer « ' + t.name + ' » ?')) return;
          var x = await sb.from('ticket_types').delete().eq('id', t.id);
          if (x.error) return msg(st, errText(x.error), 'err');
          reload();
        } })
      ]), st
    ]);
    async function swap(other) {
      var a = await sb.from('ticket_types').update({ sort: other.sort }).eq('id', t.id);
      var b = await sb.from('ticket_types').update({ sort: t.sort === other.sort ? t.sort + 1 : t.sort }).eq('id', other.id);
      if (a.error || b.error) return msg(st, errText(a.error || b.error), 'err');
      reload();
    }
    f.addEventListener('submit', async function (e) {
      e.preventDefault();
      // Identifiants des questions : stables pour celles qui existent, dérivés du libellé pour les nouvelles
      var used = {};
      for (var i = 0; i < qs.length; i++) {
        var q = qs[i];
        q.label = (q.label || '').trim();
        if (!q.label) return msg(st, 'La question ' + (i + 1) + ' n’a pas de libellé.', 'err');
        if ((q.type === 'select' || q.type === 'multi') && !(q.options || []).length) return msg(st, 'Ajoutez des choix à la question « ' + q.label + ' ».', 'err');
        if (!q.id) q.id = slugify(q.label, 30) || 'q';
        var base = q.id, n = 2; while (used[q.id]) q.id = base + '-' + (n++);
        used[q.id] = 1;
        if (q.type !== 'select' && q.type !== 'multi') delete q.options;
        if (q.type !== 'multi') delete q.max;
        q.required = !!q.required;
      }
      var price = Math.max(0, Math.round(Number(f.price.value) || 0));
      var row = { name: f.name.value.trim(), description: f.description.value.trim() || null, price_htg: price,
        capacity: Math.max(0, Math.round(Number(f.capacity.value) || 0)), requires_approval: f.review.checked,
        price_confirmed: f.confirmed.checked || price === 0, is_open: f.open.checked, questions: qs,
        section_title: f.section_title.value.trim() || null, section_text: f.section_text.value.trim() || null };
      if (row.is_open && !row.price_confirmed) return msg(st, 'Cochez « Prix définitif » avant d’ouvrir les inscriptions.', 'err');
      var btn = $('button[type=submit]', f); btn.disabled = true;
      var x = await sb.from('ticket_types').update(row).eq('id', t.id);
      btn.disabled = false;
      if (x.error) return msg(st, errText(x.error), 'err');
      Object.assign(t, row);
      msg(st, 'Enregistré ✓', 'ok');
      head.replaceChildren(h('b', { text: t.name }), h('span', { class: 'ed-badge ' + (t.is_open ? 'on' : 'off'), text: t.is_open ? 'Ouvert' : 'Fermé' }),
        h('span', { class: 'note', text: money(t.price_htg) + ' · ' + t.capacity + ' places' + (t.requires_approval ? ' · sur candidature' : '') }));
    });
    if (!canEditEvent(ev)) Array.prototype.forEach.call(f.querySelectorAll('input, select, textarea, button'), function (x) { x.disabled = true; });

    var head = h('summary', { class: 'ed-type-head' }, [h('b', { text: t.name }), h('span', { class: 'ed-badge ' + (t.is_open ? 'on' : 'off'), text: t.is_open ? 'Ouvert' : 'Fermé' }),
      h('span', { class: 'note', text: money(t.price_htg) + ' · ' + t.capacity + ' places' + (t.requires_approval ? ' · sur candidature' : '') })]);
    return h('details', { class: 'panel ed-type' }, [head, f]);
  }

  /* ---------- Organisateurs (équipe BiZ) ---------- */
  async function orgsView() {
    app.replaceChildren(topBar([h('a', { class: 'btn btn-ghost-dark', href: '#', text: '← Événements' })]), h('p', { class: 'note', text: 'Chargement…' }));
    var r = await sb.from('organizations').select('id, slug, name, whatsapp, org_members(email, role)').order('name');
    if (r.error) { app.replaceChildren(app.firstChild, h('p', { class: 'note err', text: errText(r.error) })); return; }
    var st = h('div', { 'aria-live': 'polite' });
    var nf = h('form', { class: 'panel' }, [
      h('h2', { text: 'Nouvel organisateur' }),
      h('div', { class: 'row' }, [
        h('label', null, ['Nom', h('input', { name: 'name', required: true, maxlength: 80, oninput: function () { if (!nf.slug.dataset.touched) nf.slug.value = slugify(nf.name.value, 40); } })]),
        h('label', null, ['Identifiant (adresse)', h('input', { name: 'slug', required: true, pattern: '[a-z0-9-]{2,60}', oninput: function () { nf.slug.dataset.touched = '1'; } })])
      ]),
      h('div', { class: 'row' }, [
        h('label', null, ['E-mail du responsable', h('input', { name: 'email', type: 'email', required: true })]),
        h('label', null, ['WhatsApp (facultatif)', h('input', { name: 'whatsapp', maxlength: 20, placeholder: 'Ex. 4872-2671' })])
      ]),
      h('button', { class: 'btn btn-gold', type: 'submit', text: 'Créer l’organisateur' }), st
    ]);
    nf.addEventListener('submit', async function (e) {
      e.preventDefault();
      var o = await sb.from('organizations').insert({ name: nf.name.value.trim(), slug: nf.slug.value.trim(), whatsapp: waNumber(nf.whatsapp.value) }).select('id').single();
      if (o.error) return msg(st, /duplicate/i.test(o.error.message) ? 'Cet identifiant existe déjà.' : errText(o.error), 'err');
      var m = await sb.from('org_members').insert({ org_id: o.data.id, email: nf.email.value.trim().toLowerCase(), role: 'owner' });
      if (m.error) return msg(st, errText(m.error), 'err');
      location.reload();
    });
    var list = h('div', { class: 'orders' }, r.data.map(function (o) {
      var mst = h('div', { 'aria-live': 'polite' });
      var mf = h('form', { class: 'row ed-member' }, [
        h('input', { name: 'email', type: 'email', required: true, placeholder: 'E-mail', 'aria-label': 'E-mail' }),
        h('select', { name: 'role', 'aria-label': 'Rôle' }, [h('option', { value: 'owner', text: 'Responsable (modifie les événements)' }), h('option', { value: 'staff', text: 'Service client (suivi des inscrits, sans accès aux codes ni aux badges)' })]),
        h('button', { class: 'btn btn-ghost-dark', type: 'submit', text: 'Ajouter' })
      ]);
      mf.addEventListener('submit', async function (e) {
        e.preventDefault();
        var x = await sb.from('org_members').insert({ org_id: o.id, email: mf.email.value.trim().toLowerCase(), role: mf.role.value });
        if (x.error) return msg(mst, /duplicate/i.test(x.error.message) ? 'Cette personne a déjà accès.' : errText(x.error), 'err');
        orgsView();
      });
      return h('article', { class: 'panel' }, [
        h('h3', { text: o.name }), h('p', { class: 'note', text: 'Identifiant : ' + o.slug + (o.whatsapp ? ' · WhatsApp : ' + o.whatsapp : '') }),
        h('ul', { class: 'ed-members' }, (o.org_members.length ? o.org_members : []).map(function (m) {
          return h('li', null, [m.email + ' — ' + (m.role === 'owner' ? 'responsable' : 'service client') + ' ',
            h('button', { class: 'linkbtn dark', type: 'button', text: 'Retirer', onclick: async function () {
              if (!confirm('Retirer l’accès de ' + m.email + ' ?')) return;
              var x = await sb.from('org_members').delete().eq('org_id', o.id).eq('email', m.email);
              if (x.error) return msg(mst, errText(x.error), 'err');
              orgsView();
            } })]);
        })),
        mf, mst
      ]);
    }));
    app.replaceChildren(app.firstChild,
      h('div', { class: 'panel' }, [
        h('p', { class: 'note', text: 'Ajoutez l’e-mail d’une personne, puis envoyez-lui le lien de connexion : ' + url('admin/') + '. Elle crée son compte avec ce même e-mail et trouve son espace dans « Mes événements ».' })]),
      nf, list);
  }

  /* ---------- Ma page : la page publique de l'organisateur (p/?o=…) ---------- */
  var STYLES = [['moderne', 'Moderne (comme Cap Talent Lab)'], ['sobre', 'Sobre'], ['classique', 'Classique (titres à empattement)']];
  function lumOf(hex) {
    var n = parseInt((hex || '#000000').slice(1), 16), c = [n >> 16, (n >> 8) & 255, n & 255].map(function (v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); });
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  }
  async function pageView() {
    if (!ORG || ORG.id === SHARED.id || !canEdit()) { location.hash = ''; return; }
    app.replaceChildren(topBar([h('a', { class: 'btn btn-ghost-dark', href: '#', text: '← Mes événements' })]), h('p', { class: 'note', text: 'Chargement…' }));
    var r = await sb.from('organizations').select('id, slug, name, logo_url, brand_color, accent_color, whatsapp, page').eq('id', ORG.id).single();
    if (r.error) { app.replaceChildren(app.firstChild, h('p', { class: 'note err', text: errText(r.error) })); return; }
    var org = r.data, p = JSON.parse(JSON.stringify(org.page || {})), colors = p.colors || {};
    var st = h('div', { 'aria-live': 'polite' }), logoSt = h('div', { 'aria-live': 'polite' });
    var link = url('p/?o=' + org.slug);
    function field(label, name, value, opts) { opts = opts || {}; return h('label', { class: opts.wide ? 'q-wide' : null }, [label, h(opts.area ? 'textarea' : 'input', Object.assign({ name: name, value: value || '', maxlength: opts.max || 160, rows: opts.area ? (opts.rows || 4) : null, type: opts.type || null, placeholder: opts.ph || null }))]); }
    var logoImg = h('img', { class: 'ed-logo' + (p.logo_light ? ' dark' : ''), alt: 'Logo', src: org.logo_url ? (/^https:/.test(org.logo_url) ? org.logo_url : ROOT + org.logo_url) : null, hidden: !org.logo_url });
    var logoUrl = org.logo_url;
    var file = h('input', { type: 'file', accept: 'image/png,image/jpeg,image/webp', 'aria-label': 'Logo', onchange: async function () {
      var fl = file.files[0]; if (!fl) return;
      if (fl.size > 2 * 1024 * 1024) return msg(logoSt, 'Image trop lourde (2 Mo au maximum).', 'err');
      var ext = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp' }[fl.type]; if (!ext) return msg(logoSt, 'Format accepté : PNG, JPG ou WebP.', 'err');
      msg(logoSt, 'Envoi…');
      var path = org.id + '/logo-' + rand(6) + '.' + ext;
      var up = await sb.storage.from('logos').upload(path, fl, { contentType: fl.type, upsert: false });
      if (up.error) return msg(logoSt, errText(up.error), 'err');
      logoUrl = sb.storage.from('logos').getPublicUrl(path).data.publicUrl;
      logoImg.src = logoUrl; logoImg.hidden = false; msg(logoSt, 'Logo prêt : pensez à enregistrer.', 'ok');
    } });
    var stats = (p.stats || []).concat([{}, {}, {}, {}]).slice(0, 4), points = (p.points || []).concat([{}, {}, {}]).slice(0, 3);
    var f = h('form', { class: 'panel ed-form ed-page' }, [
      h('p', { class: 'note' }, ['Votre page publique : ', h('a', { href: link, target: '_blank', rel: 'noopener', text: link }), '. Elle présente votre prochain événement et ses inscriptions ouvertes.']),
      h('h2', { text: 'Identité' }),
      h('div', { class: 'row' }, [h('div', { class: 'ed-logo-wrap' }, [logoImg]), h('label', null, ['Logo (PNG, JPG ou WebP, 2 Mo au maximum)', file, logoSt])]),
      h('label', { class: 'consent' }, [h('input', { type: 'checkbox', name: 'logo_light', checked: !!p.logo_light, onchange: function (e) { logoImg.classList.toggle('dark', e.target.checked); } }), h('span', { text: 'Mon logo est blanc ou clair (il s’affiche sur le fond foncé, sans cadre blanc)' })]),
      h('div', { class: 'row' }, [
        h('label', null, ['Couleur principale (fonds foncés)', h('input', { type: 'color', name: 'c_main', value: colors.main || org.brand_color || '#0F172A' })]),
        h('label', null, ['Couleur d’accent (boutons)', h('input', { type: 'color', name: 'c_accent', value: colors.accent || org.accent_color || '#F5B841' })]),
        h('label', null, ['Couleur secondaire (détails)', h('input', { type: 'color', name: 'c_second', value: colors.second || '#30A1FC' })]),
        h('label', null, ['Style des titres', h('select', { name: 'style' }, STYLES.map(function (x) { return h('option', { value: x[0], selected: (p.style || 'moderne') === x[0], text: x[1] }); }))])
      ]),
      h('h2', { text: 'Haut de page' }),
      h('div', { class: 'row' }, [field('Grand titre', 'hero_title', p.hero_title, { max: 120, ph: 'Par défaut : le nom de l’événement' }), field('Mot(s) en couleur dans le titre', 'hero_accent', p.hero_accent, { max: 60, ph: 'Ex. opportunités' })]),
      field('Petit texte au-dessus du titre', 'eyebrow', p.eyebrow, { max: 120, ph: 'Par défaut : les dates et le lieu de l’événement' }),
      field('Phrase d’accroche', 'tagline', p.tagline, { max: 300, area: true, rows: 2 }),
      h('h2', { text: 'Chiffres clés (facultatif)' }),
      field('Légende', 'stats_caption', p.stats_caption, { max: 100, ph: 'Ex. Bilan de la 1re édition' }),
      h('div', { class: 'ed-stats' }, stats.map(function (x, i) { return h('div', { class: 'row' }, [field('Chiffre ' + (i + 1), 'sn' + i, x.n, { max: 12, ph: '+200' }), field('Libellé', 'sl' + i, x.l, { max: 60, ph: 'Candidatures' })]); })),
      h('h2', { text: 'À propos (facultatif)' }),
      field('Titre', 'about_title', p.about_title, { max: 120 }),
      field('Texte (laissez une ligne vide entre deux paragraphes)', 'about_text', p.about_text, { max: 2000, area: true, rows: 6 }),
      h('div', { class: 'ed-stats' }, points.map(function (x, i) { return h('div', { class: 'row' }, [field('Point fort ' + (i + 1), 'pt' + i, x.t, { max: 60 }), field('Explication', 'pd' + i, x.d, { max: 200 })]); })),
      h('h2', { text: 'Contact et réseaux' }),
      h('div', { class: 'row' }, [field('E-mail', 'email', p.email, { type: 'email', max: 120 }), field('Téléphone', 'phone', p.phone, { max: 30 }), field('WhatsApp (ex. 4872-2671)', 'whatsapp', org.whatsapp, { max: 20 })]),
      h('div', { class: 'row' }, [field('Site web', 'website', p.website, { type: 'url', max: 200, ph: 'https://…' }), field('Facebook', 'facebook', p.facebook, { type: 'url', max: 200, ph: 'https://facebook.com/…' })]),
      h('div', { class: 'row' }, [field('Instagram', 'instagram', p.instagram, { type: 'url', max: 200, ph: 'https://instagram.com/…' }), field('LinkedIn', 'linkedin', p.linkedin, { type: 'url', max: 200 }), field('TikTok', 'tiktok', p.tiktok, { type: 'url', max: 200 })]),
      field('Texte du pied de page', 'footer_text', p.footer_text, { max: 300, area: true, rows: 2 }),
      h('p', { class: 'note', text: 'Les sections d’inscription viennent de vos événements : leur titre et leur texte se règlent dans chaque type d’inscription.' }),
      h('div', { class: 'actions' }, [h('button', { class: 'btn btn-navy', type: 'submit', text: 'Enregistrer' }), h('a', { class: 'btn btn-ghost-dark', href: link, target: '_blank', rel: 'noopener', text: 'Voir ma page' })]),
      st
    ]);
    f.addEventListener('submit', async function (e) {
      e.preventDefault();
      if (lumOf(f.c_main.value) > 0.25) return msg(st, 'La couleur principale est trop claire : le texte blanc ne serait pas lisible. Choisissez une couleur plus foncée.', 'err');
      var v = function (n) { return f[n].value.trim(); };
      var bad = ['website', 'facebook', 'instagram', 'linkedin', 'tiktok'].filter(function (n) { return v(n) && !/^https?:\/\/\S+$/i.test(v(n)); });
      if (bad.length) return msg(st, 'Adresse invalide (elle doit commencer par https://) : ' + bad.join(', '), 'err');
      var page = {
        colors: { main: f.c_main.value, accent: f.c_accent.value, second: f.c_second.value }, style: f.style.value, logo_light: f.logo_light.checked,
        hero_title: v('hero_title'), hero_accent: v('hero_accent'), eyebrow: v('eyebrow'), tagline: v('tagline'),
        stats_caption: v('stats_caption'), stats: [0, 1, 2, 3].map(function (i) { return { n: v('sn' + i), l: v('sl' + i) }; }).filter(function (x) { return x.n || x.l; }),
        about_title: v('about_title'), about_text: v('about_text'),
        points: [0, 1, 2].map(function (i) { return { t: v('pt' + i), d: v('pd' + i) }; }).filter(function (x) { return x.t || x.d; }),
        email: v('email'), phone: v('phone'), website: v('website'), facebook: v('facebook'), instagram: v('instagram'), linkedin: v('linkedin'), tiktok: v('tiktok'),
        footer_text: v('footer_text')
      };
      var btn = $('button[type=submit]', f); btn.disabled = true;
      var x = await sb.from('organizations').update({ page: page, logo_url: logoUrl || null, brand_color: f.c_main.value.toUpperCase(), accent_color: f.c_accent.value.toUpperCase(), whatsapp: waNumber(v('whatsapp')) }).eq('id', org.id);
      btn.disabled = false;
      if (x.error) return msg(st, errText(x.error), 'err');
      msg(st, 'Enregistré ✓ — ouvrez « Voir ma page » pour vérifier.', 'ok');
    });
    app.replaceChildren(app.firstChild, f);
  }

  start();
})();
