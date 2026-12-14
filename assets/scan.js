/* BiZ Insider — Scanner d'équipe : scan/ (sans compte, avec un code d'accès créé par l'organisateur).
   Le code peut arriver dans l'adresse (scan/#CODE) : il est alors gardé sur le téléphone et retiré de l'adresse. */
(function () {
  'use strict';
  var SUPABASE_URL = 'https://sljzkbcpkecpvvpzskxa.supabase.co';
  var SUPABASE_KEY = 'sb_publishable_SSQwmuNgdfpoK-RJdBD0pw_TWgG-uA4';
  var KEY = 'biz-scan-code';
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
  function clean(c) { return String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8); }
  function store(k, v) { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (_) {} }
  function read(k) { try { return localStorage.getItem(k); } catch (_) { return null; } }
  var TZ = 'America/Port-au-Prince';
  function whenEvent(ev) {
    var f = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: TZ });
    var a = new Date(ev.starts_at), b = ev.ends_at ? new Date(ev.ends_at) : null;
    if (b && f.format(a) !== f.format(b)) { try { return f.formatRange(a, b); } catch (_) { return f.format(a) + ' – ' + f.format(b); } }
    return f.format(a);
  }
  function time(d) { return new Intl.DateTimeFormat('fr-FR', { weekday: 'short', hour: '2-digit', minute: '2-digit', timeZone: TZ }).format(new Date(d)); }

  if (!window.supabase) {
    app.replaceChildren(h('div', { class: 'sc-card' }, [h('p', { class: 'sc-err', text: 'La page n’a pas pu se charger. Vérifiez votre connexion, puis actualisez.' }),
      h('button', { class: 'sc-btn', type: 'button', text: 'Actualiser', onclick: function () { location.reload(); } })]));
    return;
  }
  var sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: false } });

  /* Sons de confirmation (le navigateur les autorise après un premier toucher) */
  var audio = null;
  function beep(ok) {
    try {
      audio = audio || new (window.AudioContext || window.webkitAudioContext)();
      if (audio.state === 'suspended') audio.resume();
      var o = audio.createOscillator(), g = audio.createGain();
      o.frequency.value = ok ? 880 : 220; o.type = ok ? 'sine' : 'square';
      g.gain.setValueAtTime(0.18, audio.currentTime); g.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + (ok ? 0.18 : 0.45));
      o.connect(g); g.connect(audio.destination); o.start(); o.stop(audio.currentTime + (ok ? 0.2 : 0.5));
    } catch (_) {}
    if (navigator.vibrate) navigator.vibrate(ok ? 80 : [80, 60, 80, 60, 80]);
  }
  document.addEventListener('touchstart', function () { try { audio = audio || new (window.AudioContext || window.webkitAudioContext)(); audio.resume(); } catch (_) {} }, { once: true });

  /* Installation sur l'écran d'accueil (Android : bouton ; iPhone : explication) */
  var installEvt = null;
  window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); installEvt = e; var b = document.getElementById('sc-install'); if (b) b.hidden = false; });
  function installHint() {
    var standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
    if (standalone) return null;
    var ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
    return h('div', { class: 'sc-hint' }, [
      h('button', { class: 'sc-btn sc-btn-light', type: 'button', id: 'sc-install', hidden: !installEvt, text: 'Installer sur le téléphone',
        onclick: async function (e) { if (!installEvt) return; installEvt.prompt(); await installEvt.userChoice; installEvt = null; e.target.hidden = true; } }),
      h('p', { text: ios ? 'Astuce : touchez « Partager », puis « Sur l’écran d’accueil » pour ouvrir le scanner comme une application.'
        : 'Astuce : dans le menu du navigateur (⋮), choisissez « Ajouter à l’écran d’accueil » pour ouvrir le scanner comme une application.' })
    ]);
  }

  /* ---------- Écran 1 : le code d'accès ---------- */
  function codeView(message) {
    var input = h('input', { id: 'sc-code', inputmode: 'text', autocomplete: 'one-time-code', autocapitalize: 'characters', spellcheck: 'false',
      maxlength: 9, placeholder: 'XXXX-XXXX', 'aria-label': 'Code d’accès',
      oninput: function () { var c = clean(input.value); input.value = c.length > 4 ? c.slice(0, 4) + '-' + c.slice(4) : c; } });
    var st = h('p', { class: 'sc-err', 'aria-live': 'polite', text: message || '' });
    var f = h('form', { class: 'sc-card' }, [
      h('h1', { text: 'Scanner les billets' }),
      h('p', { class: 'sc-sub', text: 'Entrez le code d’accès reçu de l’organisateur.' }),
      input, h('button', { class: 'sc-btn', type: 'submit', text: 'Commencer' }), st
    ]);
    f.addEventListener('submit', async function (e) {
      e.preventDefault();
      var c = clean(input.value);
      if (c.length !== 8) { st.textContent = 'Le code compte 8 caractères.'; return; }
      var b = f.querySelector('button'); b.disabled = true; b.textContent = 'Vérification…';
      await open(c);
      b.disabled = false; b.textContent = 'Commencer';
    });
    app.replaceChildren(f, installHint());
    setTimeout(function () { input.focus(); }, 50);
  }

  async function open(code) {
    var r = await sb.rpc('scan_session', { p_code: code });
    if (r.error) return codeView('Pas de connexion. Vérifiez internet, puis réessayez.');
    if (!r.data) { store(KEY, null); return codeView('Code invalide, retiré ou expiré. Demandez un nouveau code à l’organisateur.'); }
    store(KEY, code);
    scanView(code, r.data);
  }

  /* ---------- Écran 2 : le scanner ---------- */
  var cam = null;
  function scanView(code, s) {
    var count = h('b', { text: s.stats.checked + ' / ' + s.stats.total });
    var res = h('div', { class: 'sc-res idle', 'aria-live': 'assertive' }, [h('b', { text: 'Prêt à scanner' }), h('span', { text: 'Placez le QR code du billet dans le cadre.' })]);
    var manual = h('form', { class: 'sc-manual' }, [
      h('input', { name: 'code', autocomplete: 'off', autocapitalize: 'characters', maxlength: 20, placeholder: 'Code du billet', 'aria-label': 'Code du billet' }),
      h('button', { class: 'sc-btn', type: 'submit', text: 'Vérifier' })
    ]);
    manual.addEventListener('submit', function (e) { e.preventDefault(); check(manual.code.value); manual.code.value = ''; });
    app.replaceChildren(
      h('header', { class: 'sc-top' }, [
        h('div', null, [h('b', { class: 'sc-ev', text: s.event.title }), h('span', { class: 'sc-meta', text: whenEvent(s.event) + ' · ' + s.label })]),
        h('div', { class: 'sc-count' }, [count, h('span', { text: 'entrées' })])
      ]),
      h('div', { id: 'reader' }), res, manual,
      h('button', { class: 'sc-link', type: 'button', text: 'Quitter (changer de code)', onclick: async function () {
        if (!confirm('Quitter le scanner sur ce téléphone ?')) return;
        store(KEY, null); try { if (cam) await cam.stop(); } catch (_) {} cam = null; codeView();
      } })
    );
    var busy = false, last = '', lastAt = 0, reset = null;
    async function check(raw) {
      var t = String(raw || '').trim();
      try { var u = new URL(t); t = u.searchParams.get('c') || t; } catch (_) {}
      t = t.toUpperCase();
      if (!t || busy || (t === last && Date.now() - lastAt < 3000)) return;
      busy = true; last = t; lastAt = Date.now();
      var r = await sb.rpc('scan_check', { p_code: code, p_ticket: t });
      busy = false;
      if (r.error) { show('bad', 'PAS DE CONNEXION', 'Le billet n’a pas été vérifié. Réessayez.'); return; }
      var d = r.data || {};
      if (d.stats) count.textContent = d.stats.checked + ' / ' + d.stats.total;
      if (d.result === 'no_access') { store(KEY, null); try { if (cam) await cam.stop(); } catch (_) {} return codeView('Votre accès a été retiré ou a expiré.'); }
      if (d.result === 'ok') show('ok', 'ENTRÉE VALIDÉE', d.holder + ' · ' + d.type, 'Pièce d’identité : le nom doit être « ' + d.holder + ' »');
      else if (d.result === 'revoked') show('bad', 'BADGE ANNULÉ', d.holder + ' — ce badge a été remplacé. La personne doit ouvrir son nouveau badge dans son espace réservation.');
      else if (d.result === 'already') show('warn', 'DÉJÀ UTILISÉ', d.holder + ' · ' + d.type + ' — scanné ' + time(d.checked_in_at) + (d.by ? ' (' + d.by.replace(/^scan : /, '') + ')' : ''));
      else if (d.result === 'other_event') show('bad', 'AUTRE ÉVÉNEMENT', 'Ce billet n’est pas pour cet événement.');
      else show('bad', 'BILLET INVALIDE', t);
    }
    function show(kind, title, detail, id) {
      res.className = 'sc-res ' + kind;
      res.replaceChildren(h('b', { text: title }), h('span', { text: detail }), id ? h('span', { class: 'sc-id', text: '🪪 ' + id }) : '');
      beep(kind === 'ok');
      clearTimeout(reset);
      reset = setTimeout(function () { res.className = 'sc-res idle'; res.replaceChildren(h('b', { text: 'Prêt à scanner' }), h('span', { text: 'Placez le QR code du billet dans le cadre.' })); }, kind === 'ok' ? 3500 : 5000);
    }
    if (window.Html5Qrcode) {
      cam = new window.Html5Qrcode('reader', { verbose: false });
      cam.start({ facingMode: 'environment' }, { fps: 12, qrbox: function (w, hh) { var m = Math.floor(Math.min(w, hh) * 0.72); return { width: m, height: m }; } }, check, function () {})
        .catch(function () { document.getElementById('reader').replaceChildren(h('p', { class: 'sc-err', text: 'Caméra indisponible : autorisez la caméra pour ce site, ou tapez le code du billet ci-dessous.' })); });
    }
  }

  /* Démarrage : code dans l'adresse, sinon code gardé sur le téléphone */
  var fromUrl = clean(decodeURIComponent(location.hash.slice(1)));
  if (fromUrl) history.replaceState(null, '', location.pathname + location.search);
  var saved = fromUrl.length === 8 ? fromUrl : clean(read(KEY));
  if (saved.length === 8) { app.replaceChildren(h('p', { class: 'sc-sub', text: 'Connexion…' })); open(saved); } else codeView();
})();
