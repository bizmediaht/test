/* BiZ Insider — CRM des inscriptions : tableau de bord, étapes (pipeline), contacts, fiche complète,
   filtres et export, messages groupés (WhatsApp en série ou courriel). Pour toute l'équipe d'un événement. */
(function () {
  'use strict';
  var SUPABASE_URL = 'https://sljzkbcpkecpvvpzskxa.supabase.co';
  var SUPABASE_KEY = 'sb_publishable_SSQwmuNgdfpoK-RJdBD0pw_TWgG-uA4';
  var app = document.querySelector('#app');
  if (!window.supabase) { app.textContent = 'La page n’a pas pu se charger. Vérifiez votre connexion, puis actualisez la page.'; return; }
  if (/(^|[#&])error(_code)?=/.test(location.hash)) history.replaceState(null, '', location.pathname + location.search);
  var sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
  var ROOT = document.body.getAttribute('data-root') || '';
  var TZ = 'America/Port-au-Prince';
  var ME = null, ACCESS = null;
  var S = { events: [], ev: null, orders: [], sessions: [], team: [], tab: 'dash', f: {}, open: null, mgr: false, volType: null, vol: { a: {}, needs: {} }, vf: {} };
  /* Le code d'accès (PIN), le lien privé et le code complet du badge ne sont jamais chargés ici :
     seuls les responsables peuvent les obtenir, un par un, et chaque consultation est notée au journal. */
  var COLS = 'id, event_id, status, quantity, amount_htg, buyer_name, buyer_phone, buyer_email, answers, payment_method, payment_ref, proof_path, payment_sent_at, pay_by, reject_reason, reviewed_at, reviewed_by, created_at, assigned_to, tags, consent_biz, ticket_type_id, approval_requested_by, approval_requested_at, pay_point_id, pay_point_at, ticket_types(name, key, price_usd, requires_approval, session_rules, questions), order_sessions(event_sessions(id, title, slot, room, starts_at)), tickets(code_hint, checked_in_at, checked_in_by, revoked_at, revoke_reason, created_at)';

  /* ---------- utilitaires ---------- */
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
      else if (k === 'value') el.value = attrs[k] == null ? '' : attrs[k];
      else if (k.slice(0, 2) === 'on') el.addEventListener(k.slice(2), attrs[k]);
      else if (attrs[k] !== null && attrs[k] !== undefined && attrs[k] !== false) el.setAttribute(k, attrs[k] === true ? '' : attrs[k]);
    });
    (kids || []).forEach(function (c) { if (c !== null && c !== undefined && c !== false) el.appendChild(typeof c === 'string' || typeof c === 'number' ? document.createTextNode(String(c)) : c); });
    return el;
  }
  function url(p) { return new URL(ROOT + p, location.href).href; }
  function msg(el, t, k) { el.replaceChildren(t ? h('p', { class: 'note ' + (k || ''), text: t }) : ''); }
  function nf(n) { return new Intl.NumberFormat('fr-FR').format(Math.round(n || 0)); }
  function when(d) { return d ? new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: TZ }).format(new Date(d)) : ''; }
  function day(d) { return new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(d)); }
  function hm(d) { return new Intl.DateTimeFormat('fr-FR', { hour: '2-digit', minute: '2-digit', timeZone: TZ }).format(new Date(d)).replace(':', 'h'); }
  function first(n) { return String(n || '').trim().split(/\s+/)[0] || ''; }
  function waNum(p) { var d = String(p || '').replace(/\D/g, ''); if (d.length === 8) d = '509' + d; return d; }
  function left(ms) {
    if (ms <= 0) return 'expiré';
    var hh = Math.floor(ms / 36e5), m = Math.floor(ms / 6e4) % 60;
    return hh >= 24 ? Math.floor(hh / 24) + ' j ' + (hh % 24) + ' h' : hh + ' h ' + String(m).padStart(2, '0');
  }
  function initials(e) { return String(e || '?').split('@')[0].split(/[._-]/).map(function (x) { return x[0] || ''; }).join('').slice(0, 2).toUpperCase(); }

  /* ---------- étapes ---------- */
  var STAGES = [
    { k: 'reserved', label: 'Réservé — paiement attendu', short: 'Réservés', color: '#f59e0b' },
    { k: 'tocheck', label: 'Paiement à vérifier', short: 'À vérifier', color: '#3b82f6' },
    { k: 'review', label: 'Candidature à examiner', short: 'Candidatures', color: '#8b5cf6' },
    { k: 'confirmed', label: 'Confirmé', short: 'Confirmés', color: '#16a34a' },
    { k: 'present', label: 'Présent le jour J', short: 'Présents', color: '#0f766e' },
    { k: 'lost', label: 'Expiré ou refusé', short: 'Perdus', color: '#94a3b8' }
  ];
  function stageOf(o) {
    var t = o.ticket_types || {};
    if (o.status === 'rejected') return 'lost';
    if (o.status === 'paid') return live(o).some(function (x) { return x.checked_in_at; }) ? 'present' : 'confirmed';
    if (t.requires_approval) return 'review';
    if (o.payment_sent_at || o.payment_ref) return 'tocheck';
    if (o.pay_by && new Date(o.pay_by) < Date.now()) return 'lost';
    return 'reserved';
  }
  function live(o) { return (o.tickets || []).filter(function (k) { return !k.revoked_at; }); }
  function noProof(o) { return o.amount_htg > 0 && !o.proof_path && !o.payment_ref && !o.payment_sent_at; }
  function stageInfo(k) { return STAGES.filter(function (s) { return s.k === k; })[0]; }
  function answer(o, id) { return (o.answers || {})[id] || ''; }
  function sectors(o) { return answer(o, 'secteur').split(' · ').filter(Boolean); }
  function sessionsOf(o) { return (o.order_sessions || []).map(function (x) { return x.event_sessions; }).filter(Boolean).sort(function (a, b) { return a.slot - b.slot; }); }
  function groupOf(o) {
    var t = o.ticket_types || {}, groups = (t.session_rules && t.session_rules.groups) || [];
    var slots = sessionsOf(o).map(function (s) { return s.slot; }).join();
    var g = groups.filter(function (x) { return x.slots.slice().sort().join() === slots; })[0];
    return g ? g.label : '';
  }

  /* ---------- démarrage ---------- */
  async function start() {
    var s = await sb.auth.getSession();
    if (!s.data.session) {
      app.replaceChildren(h('div', { class: 'panel' }, [h('p', { class: 'lead', text: 'Connectez-vous d’abord.' }), h('a', { class: 'btn btn-navy', href: ROOT + 'admin/', text: 'Se connecter' })]));
      return;
    }
    ME = s.data.session.user.email;
    var a = await sb.rpc('my_access'); ACCESS = a.data || { orgs: [] };
    document.body.classList.add('logged');
    if (ACCESS.superadmin) document.body.classList.add('super');
    if (ACCESS.superadmin || (ACCESS.orgs || []).some(function (o) { return o.role === 'owner'; })) document.body.classList.add('owner');
    if (ACCESS.superadmin || (ACCESS.orgs || []).some(function (o) { return o.role === 'owner'; }) || (ACCESS.events || []).some(function (e) { return e.role === 'owner'; })) document.body.classList.add('manager');
    $('#who').replaceChildren(h('span', { class: 'who-mail', text: ME }),
      h('button', { class: 'side-out', type: 'button', onclick: async function () { await sb.auth.signOut(); location.href = ROOT + 'admin/'; } }, [h('span', { text: 'Déconnexion' })]));
    var ev = await sb.from('events').select('id, title, starts_at, ends_at, venue, slug, organizations(name, slug)').order('starts_at', { ascending: false });
    S.events = ev.data || [];
    if (!S.events.length) { app.replaceChildren(h('p', { class: 'note', text: 'Aucun événement accessible avec ce compte.' })); return; }
    var want = sessionStorage.getItem('crm-ev');
    S.ev = S.events.filter(function (e) { return e.id === want; })[0] || S.events[0];
    try { S.f = JSON.parse(sessionStorage.getItem('crm-f') || '{}'); } catch (e) { S.f = {}; }
    S.tab = sessionStorage.getItem('crm-tab') || 'dash';
    await load();
  }

  async function load() {
    app.replaceChildren(h('p', { class: 'note', text: 'Chargement des inscriptions…' }));
    var id = S.ev.id;
    var r = await sb.from('orders').select(COLS).eq('event_id', id).order('created_at', { ascending: false });
    if (r.error) { msg(app, r.error.message, 'err'); return; }
    S.orders = r.data || [];
    var ss = await sb.from('event_sessions').select('id, title, slot, room, capacity, starts_at').eq('event_id', id).order('sort');
    S.sessions = ss.data || [];
    var tm = await sb.rpc('crm_team', { p_event: id });
    S.team = (tm.data || []).map(function (x) { return x.email; });
    var mg = await sb.rpc('can_manage_event', { p_event: id }); S.mgr = !!mg.data;
    if (!S.mgr && S.tab === 'log') S.tab = 'dash';
    /* Bénévoles : affectations et besoins, seulement si l'événement a un type « bénévole » */
    var vt = await sb.from('ticket_types').select('id, key, name, questions').eq('event_id', id).eq('key', 'benevole').maybeSingle();
    S.volType = vt.data || null; S.vol = { a: {}, needs: {} };
    if (S.volType) {
      var va = await sb.from('volunteer_assignments').select('*').eq('event_id', id);
      (va.data || []).forEach(function (x) { S.vol.a[x.order_id] = x; });
      var vn = await sb.from('volunteer_needs').select('poste, day, needed').eq('event_id', id);
      (vn.data || []).forEach(function (x) { S.vol.needs[x.poste + '|' + x.day] = x.needed; });
    } else if (S.tab === 'vol') S.tab = 'dash';
    render();
  }

  /* ---------- filtres ---------- */
  function saveF() { try { sessionStorage.setItem('crm-f', JSON.stringify(S.f)); } catch (e) {} }
  function filtered(skipStage) {
    var f = S.f, q = (f.q || '').toLowerCase().trim();
    return S.orders.filter(function (o) {
      var st = stageOf(o);
      if (!skipStage && f.stage && st !== f.stage) return false;
      if (f.type && o.ticket_type_id !== f.type) return false;
      if (f.sector && sectors(o).indexOf(f.sector) < 0) return false;
      if (f.domain && answer(o, 'domaine') !== f.domain) return false;
      if (f.city && answer(o, 'ville').trim().toLowerCase() !== f.city) return false;
      if (f.session && !sessionsOf(o).some(function (s) { return s.id === f.session; })) return false;
      if (f.group && groupOf(o) !== f.group) return false;
      if (f.who === 'me' && o.assigned_to !== ME) return false;
      if (f.who === 'none' && o.assigned_to) return false;
      if (f.who && f.who.indexOf('@') > 0 && o.assigned_to !== f.who) return false;
      if (f.soon && !(st === 'reserved' && o.pay_by && new Date(o.pay_by) - Date.now() < 864e5)) return false;
      if (f.tag && (o.tags || []).indexOf(f.tag) < 0) return false;
      if (q && [o.buyer_name, o.buyer_phone, o.buyer_email, o.payment_ref].concat(Object.values(o.answers || {})).join(' ').toLowerCase().indexOf(q) < 0) return false;
      return true;
    });
  }
  function uniq(list) { return Array.from(new Set(list.filter(Boolean))).sort(function (a, b) { return a.localeCompare(b, 'fr'); }); }
  function filterBar(onChange) {
    var f = S.f;
    function sel(key, label, opts) {
      return h('label', { class: 'crm-f' }, [h('span', { text: label }), h('select', { onchange: function (e) { f[key] = e.target.value; saveF(); onChange(); } },
        [h('option', { value: '', text: 'Tous' })].concat(opts.map(function (o) { return h('option', { value: o[0], text: o[1], selected: f[key] === o[0] }); })))]);
    }
    var types = uniq(S.orders.map(function (o) { return o.ticket_type_id + '|' + (o.ticket_types || {}).name; })).map(function (x) { return x.split('|'); });
    var allSectors = uniq([].concat.apply([], S.orders.map(sectors)));
    var domains = uniq(S.orders.map(function (o) { return answer(o, 'domaine'); }));
    var cities = uniq(S.orders.map(function (o) { return answer(o, 'ville').trim().toLowerCase(); }));
    var groups = uniq(S.orders.map(groupOf));
    var tags = uniq([].concat.apply([], S.orders.map(function (o) { return o.tags || []; })));
    var search = h('input', { type: 'search', placeholder: 'Nom, téléphone, e-mail, référence…', value: f.q || '', 'aria-label': 'Rechercher',
      oninput: function (e) { f.q = e.target.value; saveF(); clearTimeout(search._t); search._t = setTimeout(onChange, 250); } });
    var n = filtered().length;
    var active = Object.keys(f).filter(function (k) { return f[k]; }).length;
    return h('div', { class: 'crm-filters' }, [
      h('div', { class: 'crm-frow' }, [search,
        h('label', { class: 'crm-chk' }, [h('input', { type: 'checkbox', checked: !!f.soon, onchange: function (e) { f.soon = e.target.checked; saveF(); onChange(); } }), h('span', { text: 'Délai < 24 h' })]),
        h('span', { class: 'crm-count', text: n + ' personne' + (n > 1 ? 's' : '') }),
        active ? h('button', { class: 'linkbtn dark', type: 'button', text: 'Effacer les filtres', onclick: function () { S.f = {}; saveF(); onChange(); } }) : null,
        S.mgr ? h('button', { class: 'btn btn-ghost-dark', type: 'button', text: 'Exporter (Excel)', onclick: exportCsv }) : null]),
      h('div', { class: 'crm-frow crm-sel' }, [
        S.tab !== 'pipe' ? sel('stage', 'Étape', STAGES.map(function (s) { return [s.k, s.short]; })) : null,
        types.length > 1 ? sel('type', 'Inscription', types) : null,
        allSectors.length ? sel('sector', 'Secteur', allSectors.map(function (x) { return [x, x]; })) : null,
        domains.length ? sel('domain', 'Domaine', domains.map(function (x) { return [x, x]; })) : null,
        cities.length ? sel('city', 'Ville', cities.map(function (x) { return [x, x.replace(/^./, function (c) { return c.toUpperCase(); })]; })) : null,
        S.sessions.length ? sel('session', 'Atelier', S.sessions.map(function (s) { return [s.id, hm(s.starts_at) + ' · ' + s.title]; })) : null,
        groups.length ? sel('group', 'Groupe', groups.map(function (x) { return [x, x]; })) : null,
        sel('who', 'Suivi par', [['me', 'Moi'], ['none', 'Personne']].concat(S.team.map(function (e) { return [e, e]; }))),
        tags.length ? sel('tag', 'Étiquette', tags.map(function (x) { return [x, x]; })) : null
      ])
    ]);
  }
  function exportCsv() {
    var rows = filtered();
    sb.rpc('crm_log', { p_event: S.ev.id, p_action: 'export', p_detail: { lignes: rows.length } });
    var qs = []; rows.forEach(function (o) { ((o.ticket_types || {}).questions || []).forEach(function (q) { if (!qs.some(function (x) { return x.id === q.id; })) qs.push(q); }); });
    var head = ['Nom', 'WhatsApp', 'E-mail', 'Inscription', 'Étape', 'Montant HTG', 'Paiement', 'Référence', 'Ateliers', 'Groupe', 'Suivi par', 'Étiquettes', 'Inscrit le'].concat(qs.map(function (q) { return q.label; }));
    var lines = [head].concat(rows.map(function (o) {
      return [o.buyer_name, o.buyer_phone, o.buyer_email || '', (o.ticket_types || {}).name, stageInfo(stageOf(o)).short, o.amount_htg, o.payment_method || '', o.payment_ref || '',
        sessionsOf(o).map(function (s) { return hm(s.starts_at) + ' ' + s.title; }).join(' | '), groupOf(o), o.assigned_to || '', (o.tags || []).join(', '), when(o.created_at)]
        .concat(qs.map(function (q) { return ansText(q, answer(o, q.id)); }));
    }));
    var csv = '﻿' + lines.map(function (r) { return r.map(function (c) { c = String(c == null ? '' : c); return /[";\n]/.test(c) ? '"' + c.replace(/"/g, '""') + '"' : c; }).join(';'); }).join('\n');
    var a = h('a', { href: URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' })), download: 'inscriptions-' + (S.ev.slug || 'evenement') + '.csv' });
    document.body.append(a); a.click(); a.remove();
  }

  /* ---------- rendu général ---------- */
  function render() {
    var sel = h('select', { 'aria-label': 'Événement', onchange: function () { S.ev = S.events.filter(function (e) { return e.id === sel.value; })[0]; sessionStorage.setItem('crm-ev', S.ev.id); S.f = {}; saveF(); load(); } },
      S.events.map(function (e) { return h('option', { value: e.id, selected: e.id === S.ev.id, text: e.title }); }));
    var tabs = [['dash', 'Tableau de bord'], ['pipe', 'Étapes'], ['list', 'Contacts'], ['msg', 'Messages']].concat(S.volType ? [['vol', 'Bénévoles']] : []).concat(S.mgr ? [['log', 'Journal']] : []);
    var counts = { tocheck: S.orders.filter(function (o) { return stageOf(o) === 'tocheck' || (o.status === 'pending' && o.approval_requested_by); }).length };
    var bar = h('div', { class: 'tabs crm-tabs', role: 'tablist' }, tabs.map(function (t) {
      return h('button', { type: 'button', role: 'tab', class: 'tab' + (S.tab === t[0] ? ' on' : ''), 'aria-selected': S.tab === t[0] ? 'true' : 'false',
        onclick: function () { S.tab = t[0]; sessionStorage.setItem('crm-tab', t[0]); render(); } },
        [t[1], t[0] === 'pipe' && counts.tocheck ? h('span', { class: 'cnt hot', text: String(counts.tocheck) }) : null]);
    }));
    var body = h('div', { class: 'crm-body' });
    app.replaceChildren(h('div', { class: 'adm-bar crm-top' }, [sel, h('button', { class: 'btn btn-ghost-dark', type: 'button', text: 'Actualiser', onclick: load })]), bar, body);
    ({ dash: dashView, pipe: pipeView, list: listView, msg: msgView, vol: volView, log: logView })[S.tab](body);
  }

  /* ---------- tableau de bord ---------- */
  function dashView(body) {
    var rows = filtered(true), by = {};
    STAGES.forEach(function (s) { by[s.k] = []; });
    rows.forEach(function (o) { by[stageOf(o)].push(o); });
    var paid = by.confirmed.concat(by.present);
    function usd(list) { return list.reduce(function (a, o) { return a + ((o.ticket_types || {}).price_usd || 0) * (o.quantity || 1); }, 0); }
    function htg(list) { return list.reduce(function (a, o) { return a + (o.amount_htg || 0); }, 0); }
    var open = by.reserved.concat(by.tocheck);
    var soon = by.reserved.filter(function (o) { return o.pay_by && new Date(o.pay_by) - Date.now() < 864e5; });
    var total = rows.length, conv = total ? Math.round(100 * paid.length / total) : 0;
    function card(label, val, sub, cls, go) {
      return h(go ? 'button' : 'div', { class: 'st crm-kpi ' + (cls || ''), type: go ? 'button' : null, onclick: go || null }, [h('span', { text: label }), h('b', { text: val }), sub ? h('small', { text: sub }) : null]);
    }
    function goStage(k) { return function () { S.f = { stage: k }; saveF(); S.tab = 'list'; sessionStorage.setItem('crm-tab', 'list'); render(); }; }
    var kpis = h('div', { class: 'crm-kpis' }, [
      card('Inscriptions', nf(total), conv + ' % confirmées', 'st-blue'),
      card('Paiements à vérifier', nf(by.tocheck.length), 'à traiter', 'st-gold', goStage('tocheck')),
      card('Réservés, non payés', nf(by.reserved.length), soon.length + ' expirent dans 24 h', 'st-grey', goStage('reserved')),
      card('Confirmés', nf(paid.length), by.present.length + ' présents le jour J', 'st-green', goStage('confirmed')),
      card('Recettes confirmées', nf(usd(paid)) + ' $ US', nf(htg(paid)) + ' HTG', 'st-violet'),
      card('En attente', nf(usd(open)) + ' $ US', nf(htg(open)) + ' HTG à encaisser', 'st-grey'),
      card('Expirés ou refusés', nf(by.lost.length), '', 'st-grey', goStage('lost'))
    ]);
    // entonnoir
    var funnel = h('div', { class: 'panel' }, [h('h2', { text: 'Parcours des inscrits' }), h('div', { class: 'crm-funnel' }, STAGES.map(function (s) {
      var n = by[s.k].length, pc = total ? Math.round(100 * n / total) : 0;
      return h('div', { class: 'crm-fun' }, [h('span', { text: s.label }), h('div', { class: 'crm-bar' }, [h('i', { style: 'width:' + pc + '%;background:' + s.color })]), h('b', { text: n + ' · ' + pc + ' %' })]);
    }))]);
    // inscriptions par jour (30 derniers jours)
    var days = []; for (var i = 29; i >= 0; i--) days.push(day(Date.now() - i * 864e5));
    var perDay = {}; rows.forEach(function (o) { var d = day(o.created_at); perDay[d] = (perDay[d] || 0) + 1; });
    var max = Math.max.apply(null, days.map(function (d) { return perDay[d] || 0; }).concat([1]));
    var chart = h('div', { class: 'panel' }, [h('h2', { text: 'Inscriptions par jour (30 jours)' }), h('div', { class: 'crm-days', role: 'img', 'aria-label': 'Inscriptions par jour' }, days.map(function (d) {
      var n = perDay[d] || 0;
      return h('div', { class: 'crm-day', title: d.slice(8) + '/' + d.slice(5, 7) + ' : ' + n }, [h('i', { style: 'height:' + Math.round(100 * n / max) + '%' }), h('span', { text: d.slice(8) })]);
    }))]);
    // répartitions
    function breakdown(title, list) {
      var c = {}; list.forEach(function (v) { if (v) c[v] = (c[v] || 0) + 1; });
      var keys = Object.keys(c).sort(function (a, b) { return c[b] - c[a]; }).slice(0, 10), top = keys.length ? c[keys[0]] : 1;
      return h('div', { class: 'panel crm-brk' }, [h('h3', { text: title }), keys.length ? h('div', { class: 'hbars' }, keys.map(function (k) {
        return h('div', { class: 'hb sm light' }, [h('span', { class: 'hb-l', text: k }), h('span', { class: 'hb-track' }, [h('span', { class: 'hb-fill', style: 'width:' + Math.round(100 * c[k] / top) + '%' })]), h('b', { class: 'hb-v', text: String(c[k]) })]);
      })) : h('p', { class: 'note', text: 'Pas encore de réponses.' })]);
    }
    var live = rows.filter(function (o) { return stageOf(o) !== 'lost'; });
    var ws = S.sessions.length ? h('div', { class: 'panel crm-brk' }, [h('h3', { text: 'Remplissage des ateliers' }), h('div', { class: 'hbars' }, S.sessions.map(function (s) {
      var n = S.orders.filter(function (o) { return stageOf(o) !== 'lost' && sessionsOf(o).some(function (x) { return x.id === s.id; }); }).length;
      return h('div', { class: 'hb sm light' }, [h('span', { class: 'hb-l', text: hm(s.starts_at) + ' · ' + s.title + ' (' + (s.room || '') + ')' }),
        h('span', { class: 'hb-track' }, [h('span', { class: 'hb-fill', style: 'width:' + Math.min(100, Math.round(100 * n / s.capacity)) + '%' })]), h('b', { class: 'hb-v', text: n + ' / ' + s.capacity })]);
    }))]) : null;
    body.replaceChildren(kpis, h('div', { class: 'crm-two' }, [funnel, chart]), ws, h('div', { class: 'crm-grid3' }, [
      breakdown('Secteurs recherchés', [].concat.apply([], live.map(sectors))),
      breakdown('Domaines', live.map(function (o) { return answer(o, 'domaine'); })),
      breakdown('Statut', live.map(function (o) { return answer(o, 'statut'); })),
      breakdown('Villes', live.map(function (o) { var v = answer(o, 'ville').trim(); return v ? v[0].toUpperCase() + v.slice(1).toLowerCase() : ''; })),
      breakdown('Groupes', live.map(groupOf)),
      breakdown('Moyens de paiement', rows.map(function (o) { return o.payment_method; })),
      breakdown('Comment ils nous ont connus', live.map(function (o) { return answer(o, 'source'); })),
      breakdown('Suivi par', live.map(function (o) { return o.assigned_to || 'Personne'; }))
    ]));
  }

  /* ---------- étapes (pipeline) ---------- */
  function pipeView(body) {
    var fb = filterBar(function () { pipeView(body); });
    var rows = filtered(true);
    var cols = STAGES.filter(function (s) { return s.k !== 'review' || rows.some(function (o) { return stageOf(o) === 'review'; }); });
    body.replaceChildren(fb, h('div', { class: 'crm-pipe' }, cols.map(function (s) {
      var list = rows.filter(function (o) { return stageOf(o) === s.k; });
      if (s.k === 'reserved') list.sort(function (a, b) { return new Date(a.pay_by || 0) - new Date(b.pay_by || 0); });
      var shown = list.slice(0, 60);
      return h('div', { class: 'crm-col', style: '--c:' + s.color }, [
        h('div', { class: 'crm-colh' }, [h('b', { text: s.label }), h('span', { text: String(list.length) })]),
        h('div', { class: 'crm-cards' }, shown.map(pipeCard).concat(list.length > 60 ? [h('p', { class: 'note', text: '+ ' + (list.length - 60) + ' autres : utilisez la recherche ou les filtres.' })] : []))
      ]);
    })));
  }
  function pipeCard(o) {
    var st = stageOf(o), t = o.ticket_types || {};
    var meta = [];
    if (st === 'reserved' && o.pay_by) { var ms = new Date(o.pay_by) - Date.now(); meta.push(h('span', { class: 'crm-left' + (ms < 864e5 ? ' hot' : ''), text: '⏱ ' + left(ms) })); }
    if (st === 'tocheck') meta.push(h('span', { class: 'crm-ref', text: (o.payment_method || '') + ' · ' + (o.payment_ref || '') }));
    if (o.status === 'pending' && o.pay_point_id) meta.push(h('span', { class: 'crm-ref', text: '🏢 Paiera au guichet (choisi le ' + when(o.pay_point_at) + ')' }));
    if (o.status === 'pending' && o.approval_requested_by) meta.push(h('span', { class: 'crm-left hot', text: 'Validation demandée par ' + o.approval_requested_by }));
    var acts = [];
    if (st === 'tocheck' || st === 'review' || (S.mgr && o.status === 'pending' && o.approval_requested_by)) acts.push(h('button', { class: 'btn btn-gold sm', type: 'button', text: st === 'review' ? 'Accepter' : 'Paiement reçu ✓', onclick: function (e) { e.stopPropagation(); approve(o, e.target); } }));
    if (o.proof_path) acts.push(h('button', { class: 'btn btn-ghost-dark sm', type: 'button', text: 'Preuve', onclick: function (e) { e.stopPropagation(); proof(o); } }));
    acts.push(h('a', { class: 'btn btn-wa sm', href: waLink(o, defaultWa(o)), target: '_blank', rel: 'noopener', text: 'WhatsApp', onclick: function (e) { e.stopPropagation(); } }));
    return h('article', { class: 'crm-card', tabindex: '0', role: 'button', 'aria-label': 'Ouvrir la fiche de ' + o.buyer_name,
      onclick: function () { openFiche(o.id); }, onkeydown: function (e) { if (e.key === 'Enter') openFiche(o.id); } }, [
      h('div', { class: 'crm-card-top' }, [h('b', { text: o.buyer_name }), o.assigned_to ? h('span', { class: 'crm-av', title: 'Suivi par ' + o.assigned_to, text: initials(o.assigned_to) }) : null]),
      h('span', { class: 'crm-sub', text: t.name + ' · ' + o.buyer_phone }),
      meta.length ? h('div', { class: 'crm-meta' }, meta) : null,
      (o.tags || []).length ? h('div', { class: 'crm-tags' }, o.tags.map(function (x) { return h('span', { text: x }); })) : null,
      h('div', { class: 'crm-acts' }, acts)
    ]);
  }
  function defaultWa(o) {
    var st = stageOf(o), f = first(o.buyer_name), ev = S.ev.title;
    if (st === 'reserved') return 'Bonjour ' + f + ', votre place au ' + ev + ' vous attend. Pour finaliser votre inscription, il ne reste qu’à confirmer votre participation' + (o.pay_by ? ' avant le ' + when(o.pay_by) : '') + ', depuis votre espace réservation : ' + accessUrl() + ' (avec votre numéro WhatsApp et votre code personnel à 6 chiffres).';
    if (st === 'tocheck') return 'Bonjour ' + f + ', nous avons bien reçu votre paiement pour le ' + ev + '. L’équipe le vérifie, vous recevrez votre badge très vite.';
    if (st === 'confirmed' || st === 'present') return 'Bonjour ' + f + ', votre participation au ' + ev + ' est confirmée ✅ Votre badge vous attend dans votre espace réservation : ' + accessUrl() + ' (avec votre numéro WhatsApp et votre code personnel à 6 chiffres). Ne le partagez avec personne.';
    return 'Bonjour ' + f + ',\n';
  }
  /* Lien public de l'espace réservation : la personne s'y connecte avec son numéro et son code personnel */
  function accessUrl() { var g = S.ev.organizations || {}; return url('billetterie/commande/' + (g.slug ? '?o=' + g.slug : '')); }
  /* Ouvre un onglet tout de suite (sinon le navigateur le bloque après l'attente), puis y charge l'adresse */
  function openLater() { var w = window.open('', '_blank'); if (w) w.opener = null; return function (u) { if (!u) { if (w) w.close(); return; } if (w) w.location.href = u; else location.href = u; }; }
  async function secrets(o, why) {
    var r = await sb.rpc('order_secrets', { p_order: o.id, p_why: why });
    if (r.error) { alert(r.error.message); return null; }
    return r.data;
  }
  async function viewPrivate(o) {
    var go = openLater(), d = await secrets(o, o.status === 'paid' ? 'badge' : 'espace');
    if (!d) return go(null);
    go(o.status === 'paid' && d.tickets.length ? url('billet/?c=' + d.tickets[0]) : url('billetterie/commande/?t=' + d.token));
  }
  async function resendAccess(o, channel, st) {
    var q = channel === 'email'
      ? 'Envoyer un nouveau code d’accès à ' + o.buyer_email + ' ?\nL’ancien code et les anciens liens ne fonctionneront plus.'
      : 'Créer un nouveau code d’accès et l’envoyer par WhatsApp à ' + o.buyer_phone + ' ?\nL’ancien code ne fonctionnera plus. Vérifiez d’abord que vous parlez bien à la personne inscrite.';
    if (!confirm(q)) return;
    var go = channel === 'whatsapp' ? openLater() : null;
    var r = await sb.rpc('crm_resend_access', { p_order: o.id, p_channel: channel });
    if (r.error) { if (go) go(null); return msg(st, r.error.message, 'err'); }
    if (channel === 'email') return msg(st, 'Nouveau code envoyé par courriel. Personne dans l’équipe ne le voit.', 'ok');
    go(waLink(o, 'Bonjour ' + first(o.buyer_name) + ', voici votre nouveau code d’accès personnel pour le ' + S.ev.title + ' : ' + r.data.pin
      + '\nVotre espace réservation : ' + accessUrl() + ' (avec votre numéro WhatsApp et ce code).\nCe code est personnel : ne le communiquez à personne.'));
    msg(st, 'Nouveau code créé. L’ancien ne fonctionne plus.', 'ok');
  }
  async function revoke(o, st) {
    var why = prompt('Annuler le badge de ' + o.buyer_name + ' et en créer un nouveau.\nL’ancien QR code sera refusé à l’entrée.\n\nMotif (obligatoire, noté au journal) :', 'Badge partagé ou publié');
    if (why === null) return;
    var r = await sb.rpc('revoke_ticket', { p_order: o.id, p_reason: why });
    if (r.error) return msg(st, r.error.message, 'err');
    await reloadOne(o.id);
    alert('Badge annulé et remplacé.' + (r.data.emailed ? ' Le nouveau badge a été envoyé par courriel.' : ' La personne n’a pas d’e-mail : prévenez-la sur WhatsApp, son nouveau badge est dans son espace réservation.'));
  }
  function waLink(o, text) { return 'https://wa.me/' + waNum(o.buyer_phone) + '?text=' + encodeURIComponent(text); }
  async function approve(o, btn) {
    if (btn) btn.disabled = true;
    var r = await sb.rpc('approve_order', { p_order: o.id });
    if (r.error) { alert(r.error.message); if (btn) btn.disabled = false; return; }
    if (r.data && r.data.pending) alert('Aucune preuve de paiement pour cette personne : la demande de validation est envoyée à un responsable.');
    await reloadOne(o.id);
  }
  async function reject(o) {
    var why = prompt('Motif du refus (visible par la personne) :', (o.ticket_types || {}).requires_approval ? '' : 'Paiement introuvable');
    if (why === null) return;
    var r = await sb.rpc('reject_order', { p_order: o.id, p_reason: why });
    if (r.error) return alert(r.error.message);
    await reloadOne(o.id);
  }
  async function proof(o) {
    var s = await sb.storage.from('proofs').createSignedUrl(o.proof_path, 300);
    if (s.data) window.open(s.data.signedUrl, '_blank', 'noopener');
  }
  async function reloadOne(id) {
    var r = await sb.from('orders').select(COLS).eq('id', id).single();
    if (r.data) S.orders = S.orders.map(function (o) { return o.id === id ? r.data : o; });
    render(); if (S.open === id) openFiche(id);
  }

  /* ---------- contacts ---------- */
  function listView(body) {
    var fb = filterBar(function () { listView(body); });
    var rows = filtered(), shown = rows.slice(0, 200);
    var table = h('div', { class: 'crm-table-wrap' }, [h('table', { class: 'crm-table' }, [
      h('thead', null, [h('tr', null, ['Nom', 'WhatsApp', 'Inscription', 'Étape', 'Secteurs', 'Suivi par', 'Inscrit le'].map(function (x) { return h('th', { scope: 'col', text: x }); }))]),
      h('tbody', null, shown.map(function (o) {
        var s = stageInfo(stageOf(o));
        return h('tr', { tabindex: '0', onclick: function () { openFiche(o.id); }, onkeydown: function (e) { if (e.key === 'Enter') openFiche(o.id); } }, [
          h('td', null, [h('b', { text: o.buyer_name }), o.buyer_email ? h('small', { text: o.buyer_email }) : null]),
          h('td', { text: o.buyer_phone }), h('td', { text: (o.ticket_types || {}).name }),
          h('td', null, [h('span', { class: 'crm-pill', style: '--c:' + s.color, text: s.short })]),
          h('td', { class: 'crm-sm', text: sectors(o).join(', ') }),
          h('td', null, [o.assigned_to ? h('span', { class: 'crm-av', title: o.assigned_to, text: initials(o.assigned_to) }) : h('small', { text: '—' })]),
          h('td', { class: 'crm-sm', text: when(o.created_at) })
        ]);
      }))
    ])]);
    body.replaceChildren(fb, rows.length ? table : h('p', { class: 'note', text: 'Personne ne correspond à ces filtres.' }),
      rows.length > 200 ? h('p', { class: 'note', text: '200 premières personnes affichées sur ' + rows.length + '. Affinez avec les filtres, ou exportez la liste complète.' }) : '');
  }

  /* ---------- fiche complète ---------- */
  async function openFiche(id) {
    var o = S.orders.filter(function (x) { return x.id === id; })[0]; if (!o) return;
    S.open = id;
    var old = $('.crm-drawer'); if (old) old.remove();
    var panel = h('div', { class: 'crm-drawer-in' }, [h('p', { class: 'note', text: 'Chargement…' })]);
    var drawer = h('aside', { class: 'crm-drawer', role: 'dialog', 'aria-label': 'Fiche de ' + o.buyer_name }, [h('div', { class: 'crm-shade', onclick: closeFiche }), panel]);
    document.body.append(drawer);
    document.addEventListener('keydown', escClose);
    var res = await Promise.all([
      sb.from('order_notes').select('id, body, author, created_at').eq('order_id', id).order('created_at', { ascending: false }),
      sb.from('message_sends').select('sent_at, sent_by, messages(title, channel)').eq('order_id', id),
      sb.from('email_outbox').select('kind, sent_at, created_at, error, messages(title)').eq('order_id', id),
      S.mgr ? sb.from('audit_log').select('actor, action, detail, flagged, at').eq('order_id', id) : Promise.resolve({ data: [] })
    ]);
    var notes = res[0].data || [], sends = res[1].data || [], mails = res[2].data || [], logs = res[3].data || [];
    var st = stageInfo(stageOf(o)), t = o.ticket_types || {};
    // chronologie
    var KIND = { reserved: 'Courriel « place réservée »', received: 'Courriel « inscription enregistrée »', payment_sent: 'Courriel « paiement reçu »', application: 'Courriel « candidature reçue »',
      confirmed: 'Courriel « badge prêt »', rejected: 'Courriel « réservation expirée / refusée »', reminder: 'Courriel de relance', broadcast: 'Courriel groupé', access: 'Courriel « nouvel accès »' };
    var ev = [{ at: o.created_at, t: 'Réservation créée', i: '●' }];
    if (o.pay_point_at && o.status === 'pending') ev.push({ at: o.pay_point_at, t: 'A choisi de payer en espèces à un point de paiement', i: '🏢' });
    if (o.payment_sent_at) ev.push({ at: o.payment_sent_at, t: 'Paiement indiqué : ' + (o.payment_method || '') + ' · ' + (o.payment_ref || ''), i: '💳' });
    if (o.reviewed_at) ev.push({ at: o.reviewed_at, t: (o.status === 'paid' ? 'Validé' : 'Refusé') + ' par ' + (o.reviewed_by || '—') + (o.reject_reason ? ' — ' + o.reject_reason : ''), i: o.status === 'paid' ? '✓' : '✕' });
    (o.tickets || []).forEach(function (k) { if (k.checked_in_at) ev.push({ at: k.checked_in_at, t: 'Entrée scannée (' + (k.checked_in_by || '') + ')', i: '🎟' }); });
    logs.filter(function (l) { return ['checkin', 'approve', 'reject', 'assign'].indexOf(l.action) < 0 || l.flagged; }).forEach(function (l) { ev.push({ at: l.at, t: logText(l), i: l.flagged ? '⚠' : '🔒', bad: l.flagged }); });
    mails.forEach(function (m) { ev.push({ at: m.sent_at || m.created_at, t: (KIND[m.kind] || m.kind) + (m.messages ? ' : ' + m.messages.title : '') + (m.sent_at ? '' : m.error ? ' — échec' : ' — en file'), i: '✉' }); });
    sends.forEach(function (s) { ev.push({ at: s.sent_at, t: 'WhatsApp : ' + (s.messages ? s.messages.title : 'message') + ' (par ' + s.sent_by + ')', i: '💬' }); });
    notes.forEach(function (n) { ev.push({ at: n.created_at, t: 'Note de ' + n.author + ' : ' + n.body, i: '📝' }); });
    ev.sort(function (a, b) { return new Date(b.at) - new Date(a.at); });
    // attribution et étiquettes
    var assign = h('select', { 'aria-label': 'Suivi par', onchange: async function () { var r = await sb.rpc('crm_assign', { p_order: id, p_email: assign.value }); if (r.error) return alert(r.error.message); o.assigned_to = assign.value || null; render(); } },
      [h('option', { value: '', text: 'Personne' })].concat(uniq(S.team.concat([ME])).map(function (e) { return h('option', { value: e, selected: o.assigned_to === e, text: e === ME ? e + ' (moi)' : e }); })));
    var tagIn = h('input', { value: (o.tags || []).join(', '), placeholder: 'VIP, à rappeler, entreprise…', 'aria-label': 'Étiquettes' });
    tagIn.addEventListener('change', async function () {
      var tags = tagIn.value.split(',').map(function (x) { return x.trim(); }).filter(Boolean);
      var r = await sb.rpc('crm_tags', { p_order: id, p_tags: tags }); if (r.error) return alert(r.error.message);
      o.tags = tags; render();
    });
    var nst = h('div', { 'aria-live': 'polite' });
    var nf2 = h('form', { class: 'row' }, [h('input', { name: 'body', required: true, maxlength: 1000, placeholder: 'Appel, besoin particulier, suivi…', 'aria-label': 'Nouvelle note' }), h('button', { class: 'btn btn-ghost-dark', type: 'submit', text: 'Ajouter' })]);
    nf2.addEventListener('submit', async function (e) {
      e.preventDefault();
      var x = await sb.from('order_notes').insert({ order_id: id, body: nf2.body.value.trim(), author: ME });
      if (x.error) return msg(nst, x.error.message, 'err');
      openFiche(id);
    });
    var qs = t.questions || [];
    var acts = [h('a', { class: 'btn btn-wa', href: waLink(o, defaultWa(o)), target: '_blank', rel: 'noopener', text: 'WhatsApp' })];
    if (o.buyer_email) acts.push(h('a', { class: 'btn btn-ghost-dark', href: 'mailto:' + o.buyer_email, text: 'E-mail' }));
    var ast = h('div', { 'aria-live': 'polite' });
    if (S.mgr) acts.push(h('button', { class: 'btn btn-ghost-dark', type: 'button', text: o.status === 'paid' ? 'Voir le badge' : 'Voir son espace', onclick: function () { viewPrivate(o); } }));
    if (o.status === 'pending') {
      var ask = !S.mgr && noProof(o);
      acts.unshift(h('button', { class: 'btn btn-gold', type: 'button', disabled: ask && o.approval_requested_by ? true : null,
        text: t.requires_approval ? 'Accepter ✓' : ask ? (o.approval_requested_by ? 'Validation demandée' : 'Demander la validation') : 'Paiement reçu ✓', onclick: function (e) { approve(o, e.target); } }));
      acts.push(h('button', { class: 'btn btn-ghost-dark', type: 'button', text: 'Refuser', onclick: function () { reject(o); } }));
    }
    if (o.proof_path) acts.push(h('button', { class: 'btn btn-ghost-dark', type: 'button', text: 'Voir la preuve', onclick: function () { proof(o); } }));
    /* Suppression définitive d'une candidature de bénévole (responsables seulement) */
    if (S.mgr && t.key === 'benevole') acts.push(h('button', { class: 'btn btn-danger', type: 'button', text: 'Supprimer', onclick: function (e) { volDelete(o, e.target, ast); } }));
    var sec = [];
    if (o.buyer_email && o.status !== 'rejected') sec.push(h('button', { class: 'btn btn-ghost-dark sm', type: 'button', text: 'Nouveau code par e-mail', onclick: function () { resendAccess(o, 'email', ast); } }));
    if (S.mgr && o.status !== 'rejected') sec.push(h('button', { class: 'btn btn-ghost-dark sm', type: 'button', text: 'Nouveau code par WhatsApp', onclick: function () { resendAccess(o, 'whatsapp', ast); } }));
    if (S.mgr && o.status === 'paid') sec.push(h('button', { class: 'btn btn-danger sm', type: 'button', text: 'Annuler le badge', onclick: function () { revoke(o, ast); } }));
    var secBox = h('div', { class: 'crm-sec crm-secure' }, [h('h3', { text: 'Accès et badge' }),
      h('p', { class: 'note', text: S.mgr ? 'Le code d’accès et le badge sont personnels. Chaque consultation ou changement est noté au journal.'
        : 'Le code d’accès et le badge sont personnels : ils ne sont visibles que par la personne. Si elle a perdu son code, envoyez-lui un nouveau code par e-mail' + (o.buyer_email ? '' : ' (pas d’adresse ici : demandez à un responsable)') + '.' }),
      sec.length ? h('div', { class: 'actions' }, sec) : null, ast]);
    var ss = sessionsOf(o), g = groupOf(o);
    panel.replaceChildren.apply(panel, [
      h('div', { class: 'crm-dh' }, [h('div', { class: 'crm-dh-who' }, [t.key === 'benevole' ? photoBox(o) : null, h('div', null, [h('h2', { text: o.buyer_name }), h('span', { class: 'crm-pill', style: '--c:' + st.color, text: st.label })])]),
        h('button', { class: 'crm-x', type: 'button', 'aria-label': 'Fermer', text: '×', onclick: closeFiche })]),
      h('div', { class: 'actions crm-dacts' }, acts),
      h('dl', { class: 'crm-dl' }, [
        ['WhatsApp', o.buyer_phone], ['E-mail', o.buyer_email || '—'], ['Inscription', t.name + (o.amount_htg ? ' · ' + nf(o.amount_htg) + ' HTG' : '')],
        ['Code d’accès', '•••••• (personnel)'], ['Inscrit le', when(o.created_at)],
        o.pay_by && o.status === 'pending' && !o.payment_sent_at ? ['Délai de paiement', when(o.pay_by) + ' (' + left(new Date(o.pay_by) - Date.now()) + ')'] : null,
        o.payment_ref ? ['Paiement', (o.payment_method || '') + ' · ' + o.payment_ref] : null,
        (o.tickets || []).length ? ['Badge', o.tickets.map(function (k) { return k.code_hint + (k.revoked_at ? ' (annulé)' : k.checked_in_at ? ' (présent)' : ''); }).join(', ')] : null,
        o.status === 'pending' && o.approval_requested_by ? ['Validation demandée', 'par ' + o.approval_requested_by + ', ' + when(o.approval_requested_at)] : null,
        ['Contact BiZ', o.consent_biz ? 'Accepte d’être recontacté' : 'Non']
      ].filter(Boolean).map(function (r) { return h('div', null, [h('dt', { text: r[0] }), h('dd', { text: r[1] })]); })),
      h('div', { class: 'crm-row2' }, [h('label', null, ['Suivi par', assign]), h('label', null, ['Étiquettes (séparées par des virgules)', tagIn])]),
      secBox,
      ss.length ? h('div', { class: 'crm-sec' }, [h('h3', { text: 'Ateliers et créneaux' + (g ? ' · ' + g : '') }), h('ul', null, ss.map(function (s) { return h('li', { text: hm(s.starts_at) + ' · ' + s.title + (s.room ? ' · ' + s.room : '') }); }))]) : null,
      qs.length ? h('div', { class: 'crm-sec' }, [h('h3', { text: 'Réponses au formulaire' }), h('dl', { class: 'crm-dl' }, qs.filter(function (q) { return answer(o, q.id); }).map(function (q) { return h('div', { class: q.type === 'photo' ? 'ans-ph' : null }, [h('dt', { text: q.label }), ansNode(q, answer(o, q.id))]); }))]) : null,
      h('div', { class: 'crm-sec' }, [h('h3', { text: 'Notes de l’équipe' }), nf2, nst]),
      h('div', { class: 'crm-sec' }, [h('h3', { text: 'Historique' }), h('ol', { class: 'crm-tl' }, ev.map(function (x) { return h('li', { class: x.bad ? 'bad' : null }, [h('span', { class: 'crm-tli', 'aria-hidden': 'true', text: x.i }), h('div', null, [h('b', { text: x.t }), h('small', { text: when(x.at) })])]); }))])
    ].filter(Boolean));
  }
  async function volDelete(o, btn, st) {
    if (!confirm('Supprimer définitivement la candidature de ' + o.buyer_name + ' ?\n\nSes réponses, sa photo, son affectation et ses notes seront effacées. Cette action est irréversible.')) return;
    btn.disabled = true;
    var r = await sb.rpc('vol_delete', { p_order: o.id });
    if (r.error) { btn.disabled = false; return msg(st, r.error.message, 'err'); }
    if (r.data && r.data !== 'photo') { try { await sb.storage.from('photos').remove([r.data]); } catch (e) {} }
    S.orders = S.orders.filter(function (x) { return x.id !== o.id; });
    closeFiche(); render();
  }
  function escClose(e) { if (e.key === 'Escape') closeFiche(); }
  function closeFiche() { var d = $('.crm-drawer'); if (d) d.remove(); S.open = null; document.removeEventListener('keydown', escClose); }

  /* ---------- messages groupés ---------- */
  var TPL = [
    ['libre', 'Message libre', 'Bonjour {prenom},\n\n— {organisateur}'],
    ['finaliser', 'Rappel : finaliser l’inscription', 'Bonjour {prenom},\nVotre place au {evenement} vous attend : vos ateliers et vos créneaux pour rencontrer les entreprises sont réservés à votre nom.\nPour finaliser votre inscription, il ne reste qu’à confirmer votre participation avant le {delai} : {lien}\nAu plaisir de vous accueillir !\n— {organisateur}'],
    ['infos', 'Informations pratiques', 'Bonjour {prenom},\nVoici les informations pratiques pour le {evenement} ({date}, {lieu}) :\n- \n- \nVotre espace : {lien}\n— {organisateur}'],
    ['veille', 'Rappel la veille', 'Bonjour {prenom},\nRendez-vous demain au {evenement}, à {lieu}.\nPensez à votre badge (QR code) : {lien}\nÀ demain !\n— {organisateur}'],
    ['merci', 'Merci après l’événement', 'Bonjour {prenom},\nMerci d’avoir participé au {evenement} ! Qu’avez-vous pensé de l’événement ? Votre avis compte.\n— {organisateur}']
  ];
  var VARS = '{prenom} {nom} {evenement} {date} {lieu} {lien} {delai} {organisateur}';
  function fill(body, o) {
    var e = S.ev, f = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long', timeZone: TZ });
    var map = { prenom: first(o.buyer_name), nom: o.buyer_name, evenement: e.title, date: f.format(new Date(e.starts_at)) + (e.ends_at && day(e.ends_at) !== day(e.starts_at) ? ' – ' + f.format(new Date(e.ends_at)) : ''),
      lieu: e.venue || '', lien: accessUrl(), delai: o.pay_by ? when(o.pay_by) : '', organisateur: (e.organizations && e.organizations.name) || '' };
    return body.replace(/\{(prenom|nom|evenement|date|lieu|lien|delai|organisateur)\}/g, function (_, k) { return map[k]; });
  }
  async function msgView(body) {
    var fb = filterBar(function () { msgView(body); });
    var rows = filtered();
    var hist = await sb.from('messages').select('id, title, body, channel, recipients, audience, created_by, created_at, message_sends(order_id)').eq('event_id', S.ev.id).order('created_at', { ascending: false });
    var mailStats = {};
    var ob = await sb.from('email_outbox').select('message_id, sent_at').not('message_id', 'is', null);
    (ob.data || []).forEach(function (x) { var s = mailStats[x.message_id] = mailStats[x.message_id] || { q: 0, s: 0 }; s.q++; if (x.sent_at) s.s++; });
    var st = h('div', { 'aria-live': 'polite' });
    var tpl = h('select', { 'aria-label': 'Modèle' }, TPL.map(function (t) { return h('option', { value: t[0], text: t[1] }); }));
    var chan = 'whatsapp';
    var chanBox = h('div', { class: 'chips crm-chan', role: 'radiogroup', 'aria-label': 'Canal' }, [['whatsapp', 'WhatsApp (en série)'], ['email', 'Courriel']].map(function (c, i) {
      return h('label', { class: 'chip' }, [h('input', { type: 'radio', name: 'chan', value: c[0], checked: i === 0, onchange: function () { chan = c[0]; refresh(); } }), h('span', { text: c[1] })]);
    }));
    var title = h('input', { required: true, maxlength: 120, 'aria-label': 'Titre' });
    var text = h('textarea', { required: true, rows: 7, maxlength: 2000, 'aria-label': 'Message' });
    var count = h('p', { class: 'note' }), pv = h('div', { class: 'msg-preview' });
    function targets() { return chan === 'email' ? rows.filter(function (o) { return o.buyer_email; }) : rows; }
    function refresh() {
      var t = targets();
      count.textContent = t.length + ' personne(s) recevront ce message' + (chan === 'email' && t.length < rows.length ? ' (' + (rows.length - t.length) + ' sans adresse e-mail)' : '') + '. La liste suit les filtres ci-dessus.';
      pv.replaceChildren(t.length ? h('div', null, [h('b', { text: 'Aperçu pour ' + t[0].buyer_name + ' :' }), h('pre', { text: fill(text.value, t[0]) })]) : '');
    }
    function applyTpl() { var t = TPL.filter(function (x) { return x[0] === tpl.value; })[0]; text.value = t[2]; title.value = t[1]; refresh(); }
    tpl.addEventListener('change', applyTpl); text.addEventListener('input', refresh);
    var go = h('button', { class: 'btn btn-gold', type: 'submit', text: 'Préparer l’envoi' });
    var form = h('form', { class: 'panel msg-form' }, [h('h2', { text: 'Nouveau message groupé' }), chanBox,
      h('div', { class: 'row' }, [h('label', null, ['Modèle', tpl]), h('label', null, ['Titre (sujet du courriel)', title])]),
      h('label', null, ['Message', text]), h('p', { class: 'note', text: 'Remplacés pour chaque personne : ' + VARS + '. {lien} = le lien de l’espace réservation : chaque personne s’y connecte avec son numéro et son code personnel (badge, paiement, ateliers).' }),
      count, pv, go, st]);
    form.addEventListener('submit', async function (e) {
      e.preventDefault();
      var t = targets(); if (!t.length) return msg(st, 'Personne à qui envoyer avec ces filtres.', 'err');
      if (chan === 'email' && !confirm('Envoyer ce courriel à ' + t.length + ' personne(s) ?')) return;
      go.disabled = true;
      var x = await sb.from('messages').insert({ event_id: S.ev.id, title: title.value.trim(), body: text.value, channel: chan, audience: S.f, recipients: t.length, created_by: ME }).select('id, title, body, channel, recipients, created_by, created_at').single();
      if (x.error) { go.disabled = false; return msg(st, x.error.message, 'err'); }
      if (chan === 'email') {
        var r = await sb.rpc('crm_send_email', { p_message: x.data.id, p_orders: t.map(function (o) { return o.id; }) });
        go.disabled = false;
        if (r.error) return msg(st, r.error.message, 'err');
        msg(st, r.data + ' courriel(s) en cours d’envoi. Ils partent dans les minutes qui suivent.', 'ok');
        setTimeout(function () { msgView(body); }, 2500);
      } else { series(x.data, t); }
    });
    applyTpl();
    var histBox = h('div', { class: 'panel' }, [h('h2', { text: 'Messages envoyés' }), (hist.data || []).length ? h('ul', { class: 'crm-hist' }, hist.data.map(function (m) {
      var done = m.channel === 'email' ? (mailStats[m.id] || { s: 0 }).s : (m.message_sends || []).length;
      return h('li', null, [h('div', null, [h('b', { text: m.title }), h('small', { text: (m.channel === 'email' ? 'Courriel' : 'WhatsApp') + ' · ' + when(m.created_at) + ' · par ' + m.created_by })]),
        h('span', { class: 'crm-pill', style: '--c:' + (done >= m.recipients ? '#16a34a' : '#f59e0b'), text: done + ' / ' + m.recipients + ' envoyé(s)' }),
        m.channel !== 'email' && done < m.recipients ? h('button', { class: 'btn btn-ghost-dark sm', type: 'button', text: 'Reprendre l’envoi', onclick: function () {
          var sentIds = (m.message_sends || []).map(function (x) { return x.order_id; });
          var todo = S.orders.filter(function (o) { return sentIds.indexOf(o.id) < 0 && matches(o, m.audience || {}); });
          series(m, todo);
        } }) : null]);
    })) : h('p', { class: 'note', text: 'Aucun message pour l’instant.' })]);
    body.replaceChildren(fb, form, histBox);
  }
  function matches(o, f) { var keep = S.f; S.f = f; var ok = filtered().indexOf(o) >= 0; S.f = keep; return ok; }


  /* Photo du bénévole en tête de fiche ; sans photo (inscrit avant qu'elle soit demandée), l'équipe peut en ajouter une */
  function shrinkPhoto(file) {
    return new Promise(function (resolve, reject) {
      var img = new Image(), src = URL.createObjectURL(file);
      img.onload = function () {
        var k = Math.min(1, 1200 / Math.max(img.naturalWidth, img.naturalHeight)), c = document.createElement('canvas');
        c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
        var x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(src); c.toBlob(function (b) { b ? resolve(b) : reject(new Error('photo')); }, 'image/jpeg', 0.82);
      };
      img.onerror = function () { URL.revokeObjectURL(src); reject(new Error('photo')); };
      img.src = src;
    });
  }
  function photoBox(o) {
    var path = answer(o, 'photo');
    var box = h('div', { class: 'crm-ph' });
    var st = h('small', { class: 'crm-ph-st' });
    var fin = h('input', { type: 'file', accept: 'image/*', hidden: true, onchange: async function () {
      var f = fin.files[0]; if (!f) return;
      st.textContent = 'Envoi…';
      try {
        var blob = await shrinkPhoto(f), p = o.event_id + '/' + crypto.randomUUID() + '.jpg';
        var up = await sb.storage.from('photos').upload(p, blob, { contentType: 'image/jpeg' }); if (up.error) throw up.error;
        var r = await sb.rpc('vol_set_photo', { p_order: o.id, p_path: p }); if (r.error) throw r.error;
        o.answers = Object.assign({}, o.answers || {}, { photo: p }); render(); openFiche(o.id);
      } catch (e) { st.textContent = 'Échec : ' + (e.message || 'photo illisible'); }
    } });
    if (path && path !== 'photo') {
      var img = h('img', { class: 'crm-ph-img', alt: 'Photo de ' + o.buyer_name });
      var a = photoLink(h('a', { href: '#', title: 'Agrandir la photo' }, [img]), 'Photo de ' + o.buyer_name);
      sb.storage.from('photos').createSignedUrl(path, 3600).then(function (r) { if (r.data) { img.src = r.data.signedUrl; a.href = r.data.signedUrl; } });
      box.append(a, h('button', { class: 'linkbtn dark crm-ph-chg', type: 'button', text: 'Changer', onclick: function () { fin.click(); } }), fin, st);
    } else {
      box.classList.add('none');
      box.append(h('button', { class: 'crm-ph-add', type: 'button', title: 'Ajouter une photo', onclick: function () { fin.click(); } }, [h('span', { text: '+' }), h('small', { text: 'Photo' })]), fin,
        h('small', { class: 'crm-ph-st', text: 'Pas de photo' }), st);
    }
    return box;
  }
  /* ---------- bénévoles : affectations, besoins par poste et par jour, messages par équipe ---------- */
  var CRENEAUX = ['Journée complète', 'Matin', 'Après-midi', 'Absent ce jour'];
  function volQ(id) { return ((S.volType && S.volType.questions) || []).filter(function (q) { return q.id === id; })[0] || { options: [] }; }
  function volPostes() { return (volQ('poste').options || []).filter(function (x) { return !/peu importe/i.test(x); }); }
  function volDays() { return (volQ('disponibilite').options || []).filter(function (x) { return !/deux|both/i.test(x); }).slice(0, 2).map(function (x, i) { return { k: 'j' + (i + 1), label: x }; }); }
  function volAvail(o, d) { var v = answer(o, 'disponibilite'); return v === d.label || /deux|both/i.test(v); }
  function volState(o) { return o.status === 'rejected' ? 'Refusé' : o.status === 'paid' ? 'Accepté' : 'À examiner'; }
  function volList() { return S.orders.filter(function (o) { return (o.ticket_types || {}).key === 'benevole'; }); }
  function volA(o) { return S.vol.a[o.id] || {}; }
  /* Profil en une ligne : âge, situation, domaine (quand le bénévole les a donnés) */
  function volProfile(o) { var ag = ageOf(answer(o, 'naissance')); return [ag === null ? '' : ag + ' ans', answer(o, 'statut'), answer(o, 'domaine')].filter(Boolean).join(' · '); }
  var THUMBS = {};
  function volThumb(path) {
    var img = h('img', { class: 'vol-thumb', alt: '', title: 'Agrandir la photo', onclick: function (e) { e.stopPropagation(); openPhoto(img.src); } });
    if (THUMBS[path]) img.src = THUMBS[path];
    else sb.storage.from('photos').createSignedUrl(path, 3600).then(function (r) { if (r.data) { THUMBS[path] = r.data.signedUrl; img.src = r.data.signedUrl; } });
    return img;
  }
  function volOn(o, d) { var a = volA(o); return o.status === 'paid' && a.poste && volAvail(o, d) && a['creneau_' + d.k] !== 'Absent ce jour'; }
  async function volSave(o, fields, st) {
    var r = await sb.rpc('vol_assign', { p_order: o.id, p_fields: fields });
    if (r.error) { if (st) msg(st, r.error.message, 'err'); return false; }
    S.vol.a[o.id] = Object.assign({}, volA(o), fields, { order_id: o.id });
    if (st) { msg(st, 'Enregistré', 'ok'); setTimeout(function () { st.replaceChildren(); }, 1500); }
    return true;
  }
  function volView(body) {
    var postes = volPostes(), days = volDays(), all = volList(), f = S.vf;
    var present = all.filter(function (o) { return live(o).some(function (k) { return k.checked_in_at; }); });
    function card(label, val, sub, cls) { return h('div', { class: 'st crm-kpi ' + (cls || '') }, [h('span', { text: label }), h('b', { text: val }), sub ? h('small', { text: sub }) : null]); }
    var acc = all.filter(function (o) { return o.status === 'paid'; });
    var kpis = h('div', { class: 'crm-kpis' }, [
      card('Candidatures', nf(all.length), '', 'st-blue'),
      card('À examiner', nf(all.filter(function (o) { return volState(o) === 'À examiner'; }).length), 'ouvrir la fiche pour accepter', 'st-gold'),
      card('Acceptés', nf(acc.length), acc.filter(function (o) { return volA(o).poste; }).length + ' avec un poste', 'st-green'),
      card('Formés', nf(acc.filter(function (o) { return volA(o).formation; }).length), 'séance d’information suivie', 'st-violet'),
      card('Chefs d’équipe', nf(all.filter(function (o) { return o.status !== 'rejected' && volA(o).chef; }).length), 'voir la liste ci-dessous', 'st-blue'),
      card('Présents le jour J', nf(present.length), 'badge scanné à l’entrée', 'st-grey')
    ]);
    // couverture des postes
    var need = function (p, d) { return S.vol.needs[p + '|' + d.k] || 0; };
    var cand = all.filter(function (o) { return o.status !== 'rejected'; });
    var cov = h('table', { class: 'crm-table vol-cov' }, [
      h('thead', null, [h('tr', null, [h('th', { text: '' })].concat(days.map(function (d) { return h('th', { colspan: 4, class: 'vol-day', text: d.label }); }))), h('tr', null, [h('th', { text: 'Poste' })].concat([].concat.apply([], days.map(function () { return [h('th', { text: 'Besoin' }), h('th', { text: 'Candidats', title: 'Ont postulé (hors refusés) et sont disponibles ce jour-là' }), h('th', { text: 'Affectés' }), h('th', { text: 'Manque' })]; }))))]),
      h('tbody', null, postes.map(function (p) {
        return h('tr', null, [h('td', null, [h('b', { text: p })])].concat([].concat.apply([], days.map(function (d) {
          var n = need(p, d), got = acc.filter(function (o) { return volA(o).poste === p && volOn(o, d); }).length, miss = Math.max(0, n - got);
          var inp = S.mgr ? h('input', { type: 'number', min: 0, max: 1000, value: n, class: 'vol-need', 'aria-label': 'Besoin ' + p + ' · ' + d.label,
            onchange: async function (e) { var v = Math.max(0, parseInt(e.target.value || '0', 10)); var r = await sb.rpc('vol_set_need', { p_event: S.ev.id, p_poste: p, p_day: d.k, p_needed: v }); if (!r.error) { S.vol.needs[p + '|' + d.k] = v; volView(body); } } }) : h('span', { text: String(n) });
          var c1 = cand.filter(function (o) { return answer(o, 'poste') === p && volAvail(o, d); }).length;
          return [h('td', null, [inp]), h('td', { class: 'vol-cand' }, [h('b', { text: String(c1) })]), h('td', { text: String(got) }), h('td', null, [n ? h('span', { class: 'crm-pill', style: '--c:' + (miss ? '#dc2626' : '#16a34a'), text: miss ? miss + ' à trouver' : 'complet' }) : h('small', { text: 'pas de besoin' })])];
        }))));
      })),
      /* Candidats sans préférence : disponibles pour n'importe quel poste */
      h('tfoot', null, [h('tr', null, [h('td', null, [h('b', { text: 'Peu importe (tout poste)' })])].concat([].concat.apply([], days.map(function (d) {
        var n = cand.filter(function (o) { return /peu importe/i.test(answer(o, 'poste')) && volAvail(o, d); }).length;
        return [h('td'), h('td', { class: 'vol-cand' }, [h('b', { text: String(n) })]), h('td'), h('td')];
      }))))])
    ]);
    var covBox = h('div', { class: 'panel vol-wide' }, [h('h2', { text: 'Couverture des postes' }),
      h('p', { class: 'note', text: 'Candidats : personnes qui ont postulé pour ce poste en 1er choix (hors refusés) et disponibles ce jour-là (le 2e choix n’est pas compté). Affectés : bénévoles acceptés à qui ce poste a été attribué.' + (S.mgr ? ' Modifiez les besoins directement dans le tableau.' : '') }),
      h('div', { class: 'crm-table-wrap' }, [cov])]);
    // chefs d'équipe : un coup d'œil par poste, avec leur WhatsApp
    var chefs = all.filter(function (o) { return o.status !== 'rejected' && volA(o).chef; });
    var chefBox = h('div', { class: 'panel vol-wide' }, [
      h('div', { class: 'vol-chef-hd' }, [h('h2', { text: 'Chefs d’équipe (' + chefs.length + ')' }),
        chefs.length ? h('button', { class: 'btn btn-ghost-dark sm', type: 'button', text: f.chef ? 'Voir tous les bénévoles' : 'Afficher seulement les chefs dans la liste', onclick: function () { f.chef = !f.chef; volView(body); } }) : null]),
      h('div', { class: 'vol-chefs' }, postes.concat(['']).map(function (p) {
        var list = chefs.filter(function (o) { return (volA(o).poste || '') === p; });
        if (!p && !list.length) return null;
        return h('div', { class: 'vol-chef' + (list.length ? '' : ' none') }, [h('b', { text: p || 'Sans poste' }),
          list.length ? h('ul', null, list.map(function (o) {
            var dd = days.filter(function (d) { return volAvail(o, d); }).map(function (d) { var c = volA(o)['creneau_' + d.k]; return d.label.split(' ').slice(0, 2).join(' ') + (c ? ' · ' + c : ''); });
            return h('li', null, [h('button', { class: 'linkbtn dark', type: 'button', text: o.buyer_name, onclick: function () { openFiche(o.id); } }),
              h('a', { href: 'https://wa.me/' + waNum(o.buyer_phone), target: '_blank', rel: 'noopener', text: o.buyer_phone }), h('small', { text: dd.join(' · ') + (o.status !== 'paid' ? ' · candidature à valider' : '') })]);
          })) : h('small', { text: 'Aucun chef pour ce poste' })]);
      }))
    ]);
    // filtres
    function sel(key, label, opts) {
      return h('label', { class: 'crm-f' }, [h('span', { text: label }), h('select', { onchange: function (e) { f[key] = e.target.value; volView(body); } },
        [h('option', { value: '', text: 'Tous' })].concat(opts.map(function (o) { return h('option', { value: o[0], text: o[1], selected: f[key] === o[0] }); })))]);
    }
    var q = (f.q || '').toLowerCase().trim();
    var rows = all.filter(function (o) {
      var a = volA(o);
      if (f.state && volState(o) !== f.state) return false;
      if (f.chef && !a.chef) return false;
      if (f.xp && answer(o, 'benevolat') !== f.xp) return false;
      if (f.poste === '-' && a.poste) return false;
      if (f.poste && f.poste !== '-' && a.poste !== f.poste) return false;
      if (f.day) { var d = days.filter(function (x) { return x.k === f.day; })[0]; if (d && !volAvail(o, d)) return false; }
      if (q && [o.buyer_name, o.buyer_phone, o.buyer_email, answer(o, 'ville'), answer(o, 'poste'), answer(o, 'poste2'), answer(o, 'statut'), answer(o, 'domaine'), answer(o, 'langues'), answer(o, 'benevolat_ou')].join(' ').toLowerCase().indexOf(q) < 0) return false;
      return true;
    });
    var search = h('input', { type: 'search', placeholder: 'Nom, téléphone, ville, domaine…', value: f.q || '', 'aria-label': 'Rechercher un bénévole',
      oninput: function (e) { f.q = e.target.value; clearTimeout(search._t); search._t = setTimeout(function () { volView(body); setTimeout(function () { var s2 = body.querySelector('.vol-search'); if (s2) { s2.focus(); s2.setSelectionRange(s2.value.length, s2.value.length); } }, 0); }, 300); } });
    search.classList.add('vol-search');
    var bar = h('div', { class: 'crm-filters' }, [
      h('div', { class: 'crm-frow' }, [search,
        h('label', { class: 'crm-chk' }, [h('input', { type: 'checkbox', checked: !!f.chef, onchange: function (e) { f.chef = e.target.checked; volView(body); } }), h('span', { text: 'Chefs d’équipe seulement' })]),
        h('span', { class: 'crm-count', text: rows.length + ' bénévole' + (rows.length > 1 ? 's' : '') }),
        S.mgr ? h('button', { class: 'btn btn-ghost-dark', type: 'button', text: 'Exporter (Excel)', onclick: function () { volExport(rows, days); } }) : null]),
      h('div', { class: 'crm-frow crm-sel' }, [
        sel('state', 'Statut', [['À examiner', 'À examiner'], ['Accepté', 'Accepté'], ['Refusé', 'Refusé']]),
        sel('poste', 'Poste attribué', [['-', 'Sans poste']].concat(postes.map(function (p) { return [p, p]; }))),
        sel('day', 'Disponible', days.map(function (d) { return [d.k, d.label]; })),
        sel('xp', 'Déjà bénévole', [['Oui', 'Oui'], ['Non', 'Non']])
      ])]);
    // liste
    var table = h('table', { class: 'crm-table vol-table' }, [
      h('thead', null, [h('tr', null, ['Bénévole', 'Disponibilité', 'Déjà bénévole', 'Langues', 'Poste souhaité', 'Poste attribué', 'Chef'].concat(days.map(function (d) { return 'Créneau · ' + d.label; })).concat(['Formé', 'Statut', 'Notes']).map(function (t) { return h('th', { text: t }); }))]),
      h('tbody', null, rows.length ? rows.map(function (o) {
        var a = volA(o), st = h('span', { class: 'vol-st', 'aria-live': 'polite' }), here = live(o).some(function (k) { return k.checked_in_at; });
        function stop(e) { e.stopPropagation(); }
        var poste = h('select', { onclick: stop, 'aria-label': 'Poste attribué', onchange: function (e) { volSave(o, { poste: e.target.value }, st).then(function () { volView(body); }); } },
          [h('option', { value: '', text: '—' })].concat(postes.map(function (p) { return h('option', { value: p, text: p, selected: a.poste === p }); })));
        var chef = h('input', { type: 'checkbox', checked: !!a.chef, onclick: stop, 'aria-label': 'Chef d’équipe', onchange: function (e) { volSave(o, { chef: e.target.checked }, st).then(function () { volView(body); }); } });
        var form = h('input', { type: 'checkbox', checked: !!a.formation, onclick: stop, 'aria-label': 'Formation suivie', onchange: function (e) { volSave(o, { formation: e.target.checked }, st).then(function () { volView(body); }); } });
        var notes = h('input', { type: 'text', value: a.notes || '', maxlength: 500, placeholder: '…', onclick: stop, 'aria-label': 'Notes', onchange: function (e) { volSave(o, { notes: e.target.value }, st); } });
        return h('tr', { tabindex: '0', onclick: function () { openFiche(o.id); }, onkeydown: function (e) { if (e.key === 'Enter' && e.target === e.currentTarget) openFiche(o.id); } }, [
          h('td', null, [answer(o, 'photo') && answer(o, 'photo') !== 'photo' ? volThumb(answer(o, 'photo')) : h('span', { class: 'vol-thumb none', title: 'Pas encore de photo', text: initials(o.buyer_name) }), h('b', { text: o.buyer_name }), h('small', null, [h('a', { href: 'https://wa.me/' + waNum(o.buyer_phone), target: '_blank', rel: 'noopener', onclick: stop, text: o.buyer_phone }), answer(o, 'ville') ? ' · ' + answer(o, 'ville') : '']), volProfile(o) ? h('small', { class: 'vol-prof', text: volProfile(o) }) : null, st]),
          h('td', { text: answer(o, 'disponibilite') || '—' }),
          (function () { var x = answer(o, 'benevolat'), w = answer(o, 'benevolat_ou');
            return h('td', { class: 'vol-xp' }, x === 'Oui' ? [h('span', { class: 'xp-yes', text: 'Oui' }), w ? h('small', { text: w, title: w }) : null] : x === 'Non' ? [h('span', { class: 'xp-no', text: 'Non' })] : [h('small', { text: '—' })]); })(),
          h('td', { class: 'vol-lang' }, answer(o, 'langues') ? answer(o, 'langues').split(' · ').map(function (l) { return h('span', { text: l }); }) : [h('small', { text: '—' })]),
          h('td', null, [answer(o, 'poste') || '—', h('small', { class: 'vol-p2' + (answer(o, 'poste2') ? '' : ' none'), text: '2e choix : ' + (answer(o, 'poste2') || '—'), title: answer(o, 'poste2') ? null : 'Pas de 2e choix (candidature envoyée avant l’ajout de la question)' })]),
          h('td', null, [poste]), h('td', null, [chef])
        ].concat(days.map(function (d) {
          if (!volAvail(o, d)) return h('td', null, [h('small', { text: 'non disponible' })]);
          return h('td', null, [h('select', { onclick: stop, 'aria-label': 'Créneau ' + d.label, onchange: function (e) { var x = {}; x['creneau_' + d.k] = e.target.value; volSave(o, x, st).then(function () { volView(body); }); } },
            [h('option', { value: '', text: '—' })].concat(CRENEAUX.map(function (c) { return h('option', { value: c, text: c, selected: a['creneau_' + d.k] === c }); })))]);
        })).concat([
          h('td', null, [form]),
          h('td', null, [h('span', { class: 'crm-pill', style: '--c:' + ({ 'Accepté': '#16a34a', 'Refusé': '#94a3b8' }[volState(o)] || '#f59e0b'), text: volState(o) }), here ? h('small', { text: 'présent' }) : null]),
          h('td', null, [notes])
        ]));
      }) : [h('tr', null, [h('td', { colspan: 9 + days.length, text: all.length ? 'Aucun bénévole avec ces filtres.' : 'Aucune candidature de bénévole pour l’instant.' })])])
    ]);
    // message à la sélection
    var mt = h('input', { maxlength: 120, value: 'Cap Talent Lab : votre mission', 'aria-label': 'Titre' });
    var mb = h('textarea', { rows: 4, maxlength: 2000, 'aria-label': 'Message' });
    mb.value = 'Bonjour {prenom}, merci de faire partie de l’équipe de bénévoles du {evenement}. ';
    var ms = h('div', { 'aria-live': 'polite' });
    var target = rows.filter(function (o) { return o.status !== 'rejected'; });
    async function send(chan) {
      var t = chan === 'email' ? target.filter(function (o) { return o.buyer_email; }) : target;
      if (!t.length) return msg(ms, 'Personne à qui écrire dans cette sélection.', 'err');
      if (chan === 'email' && !confirm('Envoyer ce courriel à ' + t.length + ' bénévole(s) ?')) return;
      var x = await sb.from('messages').insert({ event_id: S.ev.id, title: mt.value.trim() || 'Bénévoles', body: mb.value, channel: chan, audience: { benevoles: f }, recipients: t.length, created_by: ME }).select('id, title, body, channel, recipients, created_by, created_at').single();
      if (x.error) return msg(ms, x.error.message, 'err');
      if (chan === 'email') { var r = await sb.rpc('crm_send_email', { p_message: x.data.id, p_orders: t.map(function (o) { return o.id; }) }); msg(ms, r.error ? r.error.message : r.data + ' courriel(s) en cours d’envoi.', r.error ? 'err' : 'ok'); }
      else series(x.data, t);
    }
    var msgBox = h('div', { class: 'panel vol-wide' }, [h('h2', { text: 'Écrire à cette sélection' }),
      h('p', { class: 'note', text: target.length + ' bénévole(s) dans la sélection ci-dessus (hors refusés). Filtrez par poste pour écrire à une seule équipe. Remplacés pour chaque personne : ' + VARS + '.' }),
      h('label', null, ['Titre', mt]), h('label', null, ['Message', mb]),
      h('div', { class: 'actions' }, [h('button', { class: 'btn btn-wa', type: 'button', text: 'WhatsApp en série', onclick: function () { send('whatsapp'); } }),
        h('button', { class: 'btn btn-ghost-dark', type: 'button', text: 'Courriel', onclick: function () { send('email'); } })]), ms]);
    body.replaceChildren(kpis, chefBox, covBox, bar, h('div', { class: 'crm-table-wrap' }, [table]), msgBox);
  }
  function volExport(rows, days) {
    sb.rpc('crm_log', { p_event: S.ev.id, p_action: 'export', p_detail: { lignes: rows.length, liste: 'bénévoles' } });
    var head = ['Nom', 'WhatsApp', 'E-mail', 'Ville', 'Date de naissance', 'Âge', 'Situation', 'Domaine', 'Langues', 'Déjà bénévole', 'Où (bénévolat)', 'Disponibilité', 'Poste souhaité (1er choix)', '2e choix', 'Poste attribué', 'Chef d’équipe'].concat(days.map(function (d) { return 'Créneau ' + d.label; })).concat(['Formé', 'Statut', 'Présent', 'Notes']);
    var lines = [head].concat(rows.map(function (o) {
      var a = volA(o);
      var ag = ageOf(answer(o, 'naissance'));
      return [o.buyer_name, o.buyer_phone, o.buyer_email || '', answer(o, 'ville'), birthText(answer(o, 'naissance')), ag === null ? '' : ag, answer(o, 'statut'), answer(o, 'domaine'), answer(o, 'langues'), answer(o, 'benevolat'), answer(o, 'benevolat_ou'), answer(o, 'disponibilite'), answer(o, 'poste'), answer(o, 'poste2'), a.poste || '', a.chef ? 'Oui' : '']
        .concat(days.map(function (d) { return a['creneau_' + d.k] || ''; })).concat([a.formation ? 'Oui' : '', volState(o), live(o).some(function (k) { return k.checked_in_at; }) ? 'Oui' : '', a.notes || '']);
    }));
    var csv = '\ufeff' + lines.map(function (r) { return r.map(function (c) { c = String(c == null ? '' : c); return /[";\n]/.test(c) ? '"' + c.replace(/"/g, '""') + '"' : c; }).join(';'); }).join('\n');
    var a = h('a', { href: URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' })), download: 'benevoles-' + (S.ev.slug || 'evenement') + '.csv' });
    document.body.append(a); a.click(); a.remove();
  }

  /* ---------- journal d'activité (responsables) ---------- */
  var ACT = { approve: 'Paiement / inscription validé', approval_request: 'Validation demandée (sans preuve)', reject: 'Inscription refusée',
    checkin: 'Entrée scannée', scan_repeat: 'Badge scanné une 2e fois', scan_revoked: 'Badge annulé présenté à l’entrée',
    secrets_view: 'Badge ou espace consulté', access_resend: 'Nouveau code d’accès', ticket_revoke: 'Badge annulé et remplacé',
    assign: 'Dossier attribué', export: 'Liste exportée', photo_set: 'Photo ajoutée par l’équipe', volunteer_delete: 'Candidature de bénévole supprimée', volunteer_assign: 'Bénévole : affectation modifiée', point_payment: 'Paiement encaissé au guichet', point_code_fail: 'Code erroné au guichet', point_create: 'Point de paiement créé' };
  function logText(l) {
    var d = l.detail || {}, x = ACT[l.action] || l.action;
    if (d.nom) x += ' — ' + d.nom;
    if (l.action === 'approve' && d.sans_preuve) x += ' · SANS PREUVE' + (d.demande_par ? ' (demandé par ' + d.demande_par + ')' : '');
    if (d.motif) x += ' · motif : ' + d.motif;
    if (d.canal) x += ' · ' + (d.canal === 'email' ? 'par e-mail' : 'par WhatsApp');
    if (d.a) x += ' → ' + d.a;
    if (d.pour) x += ' (' + d.pour + ')';
    if (d.lignes != null) x += ' · ' + d.lignes + ' ligne(s)';
    if (d.recu) x += ' · ' + new Intl.NumberFormat('fr-FR').format(d.montant || 0) + ' HTG (' + (d.devise === 'USD' ? 'reçu en dollars' : 'reçu en gourdes') + ') · reçu ' + d.recu;
    if (d.point && !d.recu && l.action !== 'point_code_fail') x += ' · ' + d.point;
    return x + ' · par ' + l.actor;
  }
  async function logView(body) {
    body.replaceChildren(h('p', { class: 'note', text: 'Chargement du journal…' }));
    var r = await sb.from('audit_log').select('actor, action, detail, flagged, at, order_id').eq('event_id', S.ev.id).order('at', { ascending: false }).limit(500);
    if (r.error) return msg(body, r.error.message, 'err');
    var only = sessionStorage.getItem('crm-log-bad') === '1', q = '';
    var list = h('ol', { class: 'crm-tl crm-log' });
    function draw() {
      var rows = (r.data || []).filter(function (l) { return (!only || l.flagged) && (!q || logText(l).toLowerCase().indexOf(q) >= 0); });
      list.replaceChildren.apply(list, rows.length ? rows.map(function (l) {
        return h('li', { class: l.flagged ? 'bad' : null, tabindex: l.order_id ? '0' : null, onclick: l.order_id ? function () { openFiche(l.order_id); } : null },
          [h('span', { class: 'crm-tli', 'aria-hidden': 'true', text: l.flagged ? '⚠' : '•' }), h('div', null, [h('b', { text: logText(l) }), h('small', { text: when(l.at) })])]);
      }) : [h('li', null, [h('div', null, [h('b', { text: only ? 'Aucune alerte.' : 'Rien pour l’instant.' })])])]);
    }
    var bad = (r.data || []).filter(function (l) { return l.flagged; }).length;
    body.replaceChildren(h('div', { class: 'panel' }, [
      h('h2', { text: 'Journal d’activité' }),
      h('p', { class: 'note', text: 'Qui a fait quoi, et quand. Personne ne peut modifier ni effacer ce journal. En rouge : à vérifier (validation sans preuve, badge scanné deux fois, badge annulé présenté à l’entrée).' }),
      h('div', { class: 'crm-frow' }, [
        h('input', { type: 'search', placeholder: 'Nom, membre de l’équipe, action…', 'aria-label': 'Rechercher dans le journal', oninput: function (e) { q = e.target.value.toLowerCase().trim(); draw(); } }),
        h('label', { class: 'crm-chk' }, [h('input', { type: 'checkbox', checked: only, onchange: function (e) { only = e.target.checked; try { sessionStorage.setItem('crm-log-bad', only ? '1' : ''); } catch (_) {} draw(); } }), h('span', { text: 'Alertes seulement (' + bad + ')' })])
      ]),
      list]));
    draw();
  }

  /* Envoi WhatsApp en série : une personne à la fois, le message déjà rempli, un clic pour ouvrir WhatsApp puis passer à la suivante */
  function series(m, people) {
    var i = 0, sent = 0;
    var box = h('div', { class: 'crm-series' });
    var dlg = h('div', { class: 'crm-drawer', role: 'dialog', 'aria-label': 'Envoi WhatsApp en série' }, [h('div', { class: 'crm-shade' }), h('div', { class: 'crm-drawer-in crm-series-in' }, [box])]);
    document.body.append(dlg);
    function close() { dlg.remove(); render(); }
    function draw() {
      if (i >= people.length) {
        box.replaceChildren(h('h2', { text: 'Envoi terminé' }), h('p', { class: 'lead', text: sent + ' message(s) envoyé(s) sur ' + people.length + '.' }), h('button', { class: 'btn btn-gold', type: 'button', text: 'Fermer', onclick: close }));
        return;
      }
      var o = people[i], text = fill(m.body, o);
      box.replaceChildren(
        h('div', { class: 'crm-dh' }, [h('h2', { text: m.title }), h('button', { class: 'crm-x', type: 'button', 'aria-label': 'Fermer', text: '×', onclick: close })]),
        h('div', { class: 'crm-bar' }, [h('i', { style: 'width:' + Math.round(100 * i / people.length) + '%;background:#16a34a' })]),
        h('p', { class: 'note', text: (i + 1) + ' sur ' + people.length + ' · ' + sent + ' envoyé(s)' }),
        h('h3', { text: o.buyer_name + ' · ' + o.buyer_phone }),
        h('pre', { class: 'crm-pre', text: text }),
        h('div', { class: 'actions' }, [
          h('a', { class: 'btn btn-wa', href: waLink(o, text), target: '_blank', rel: 'noopener', text: 'Ouvrir WhatsApp et passer au suivant', onclick: async function () {
            await sb.from('message_sends').insert({ message_id: m.id, order_id: o.id, sent_by: ME }); sent++; i++; setTimeout(draw, 300);
          } }),
          h('button', { class: 'btn btn-ghost-dark', type: 'button', text: 'Passer', onclick: function () { i++; draw(); } })
        ]),
        h('p', { class: 'note', text: 'Astuce : sur ordinateur, gardez WhatsApp Web ouvert. Chaque clic ouvre la conversation avec le message prêt ; appuyez sur Entrée dans WhatsApp, puis revenez ici.' })
      );
    }
    draw();
  }

  start();
})();
