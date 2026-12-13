/* BiZ Insider — Page publique d'un organisateur : p/?o=<organisation>[&e=<événement>&preview=<jeton>]
   Le contenu vient de la base (organizations.page, événement, types d'inscription) ; chaque type d'inscription
   ouvert devient une section avec son formulaire, rempli ensuite par assets/billetterie.js (signal « biz:ready »). */
(function () {
  'use strict';
  var SUPABASE_URL = 'https://sljzkbcpkecpvvpzskxa.supabase.co';
  var SUPABASE_KEY = 'sb_publishable_SSQwmuNgdfpoK-RJdBD0pw_TWgG-uA4';
  var body = document.body;
  var ROOT = body.getAttribute('data-root') || '';
  var main = document.getElementById('main');
  var TZ = 'America/Port-au-Prince';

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
  function param(n) { return new URLSearchParams(location.search).get(n); }
  function clean(s) { return String(s == null ? '' : s).trim(); }
  function safeUrl(u) { u = clean(u); return /^https?:\/\/[^\s"<>]+$/i.test(u) ? u : null; }
  function asset(u) { u = clean(u); if (!u) return null; return /^https:\/\//.test(u) ? u : (/^[\w\/.-]+$/.test(u) ? ROOT + u : null); }
  function fail(text) {
    main.replaceChildren(h('section', { class: 'ct-sec' }, [h('p', { class: 'note err', text: text })]));
    document.dispatchEvent(new Event('biz:ready'));
  }
  if (!window.supabase) return fail('La page n’a pas pu se charger. Vérifiez votre connexion, puis actualisez la page.');
  var sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

  /* ---------- Couleurs : lisibilité garantie ---------- */
  function rgb(hex) { var m = /^#?([0-9a-f]{6})$/i.exec(hex || ''); if (!m) return null; var n = parseInt(m[1], 16); return [n >> 16, (n >> 8) & 255, n & 255]; }
  function hex(c) { return '#' + c.map(function (x) { return ('0' + Math.max(0, Math.min(255, Math.round(x))).toString(16)).slice(-2); }).join(''); }
  function lum(c) { return c.map(function (v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }).reduce(function (s, v, i) { return s + v * [0.2126, 0.7152, 0.0722][i]; }, 0); }
  function contrast(a, b) { var x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); }
  function mix(c, d, t) { return c.map(function (v, i) { return v + (d[i] - v) * t; }); }
  function darkEnough(c, bg, ratio) { var x = c; for (var i = 0; i < 20 && contrast(x, bg) < ratio; i++) x = mix(x, [0, 0, 0], 0.12); return x; }
  function theme(p, org) {
    var W = [255, 255, 255];
    var navy = rgb(p.colors && p.colors.main) || rgb(org.brand_color) || [0, 37, 72];
    navy = darkEnough(navy, W, 7);                                   // fond des grandes zones, texte blanc dessus
    var accent = rgb(p.colors && p.colors.accent) || rgb(org.accent_color) || [255, 93, 33];
    var sky = rgb(p.colors && p.colors.second) || mix(navy, W, 0.55);
    var onAccent = contrast(accent, W) >= 3 ? '#ffffff' : '#0b1220';   // texte des boutons
    var vars = {
      navy: hex(navy), 'navy-mid': hex(mix(navy, W, 0.08)), accent: hex(accent), 'accent-dk': hex(darkEnough(accent, W, 4.5)),
      'on-accent': onAccent, sky: hex(sky), 'sky-light': hex(mix(sky, W, 0.55)), pale: hex(mix(sky, W, 0.92))
    };
    Object.keys(vars).forEach(function (k) { body.style.setProperty('--' + k, vars[k]); });
    var fonts = { moderne: ["'Poppins'", "'Space Grotesk'", "'DM Sans'"], sobre: ['Manrope', 'Manrope', 'Manrope'], classique: ["'Playfair Display'", "'Playfair Display'", "'DM Sans'"] }[p.style] || null;
    if (fonts) {
      if (p.style !== 'moderne') document.head.appendChild(h('link', { rel: 'stylesheet', href: 'https://fonts.googleapis.com/css2?family=' + (p.style === 'sobre' ? 'Manrope:wght@400;500;600;700;800' : 'Playfair+Display:wght@600;700;800') + '&display=swap' }));
      body.style.setProperty('--font-h', fonts[0] + ',system-ui,sans-serif');
      body.style.setProperty('--font-d', fonts[1] + ',system-ui,sans-serif');
      body.style.setProperty('--font-b', fonts[2] + ',system-ui,sans-serif');
    }
  }

  function whenEvent(ev) {
    var f = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: TZ });
    var a = new Date(ev.starts_at), b = ev.ends_at ? new Date(ev.ends_at) : null;
    if (b && f.format(a) !== f.format(b)) { try { return f.formatRange(a, b); } catch (_) { return f.format(a) + ' – ' + f.format(b); } }
    return new Intl.DateTimeFormat('fr-FR', { dateStyle: 'long', timeStyle: 'short', timeZone: TZ }).format(a);
  }
  /* Titre : le ou les mots « en couleur » choisis par l'organisateur */
  function titleWithAccent(title, word) {
    word = clean(word); var i = word ? title.toLowerCase().indexOf(word.toLowerCase()) : -1;
    if (i < 0) return [title];
    return [title.slice(0, i), h('span', { class: 'ac', text: title.slice(i, i + word.length) }), title.slice(i + word.length)];
  }

  async function start() {
    var slug = clean(param('o')).toLowerCase();
    if (!/^[a-z0-9-]{2,60}$/.test(slug)) return fail('Organisateur introuvable.');
    var o = await sb.from('organizations').select('id, slug, name, logo_url, brand_color, accent_color, whatsapp, page').eq('slug', slug).maybeSingle();
    if (o.error || !o.data) return fail('Organisateur introuvable.');
    var org = o.data, p = org.page || {};
    theme(p, org);
    body.setAttribute('data-org', org.slug);

    /* Événement présenté : celui de l'adresse, sinon le prochain qui a des inscriptions ouvertes */
    var e = clean(param('e')), preview = param('preview'), ev = null;
    if (e && preview) {
      var pr = await sb.rpc('event_preview', { p_slug: e, p_token: preview });
      ev = pr.data && pr.data.organizations && pr.data.organizations.slug === org.slug ? pr.data : null;
    } else {
      var q = await sb.from('events').select('id, slug, title, description, venue, starts_at, ends_at, ticket_types(key, name, description, section_title, section_text, is_open, sort)')
        .eq('org_id', org.id).eq('is_published', true).order('starts_at');
      var evs = (q.data || []).filter(function (x) { return x.ticket_types.some(function (t) { return t.is_open; }); });
      if (e) ev = (q.data || []).filter(function (x) { return x.slug === e; })[0] || null;
      else {
        var now = Date.now();
        ev = evs.filter(function (x) { return new Date(x.ends_at || x.starts_at).getTime() >= now; })[0] || evs[evs.length - 1] || null;
      }
    }
    if (ev && !e) body.setAttribute('data-event', ev.slug);
    var types = ev ? ev.ticket_types.filter(function (t) { return t.key && (preview || t.is_open); }).sort(function (a, b) { return a.sort - b.sort; }) : [];
    document.title = (ev ? ev.title + ' — ' : '') + org.name;
    render(org, p, ev, types);
    document.dispatchEvent(new Event('biz:ready'));
  }

  function render(org, p, ev, types) {
    var logo = asset(org.logo_url);
    var secs = types.map(function (t) { return { id: 'ins-' + t.key, label: clean(t.section_title) || t.name, t: t }; });
    var hasAbout = clean(p.about_title) || clean(p.about_text) || (p.points || []).some(function (x) { return clean(x.t); });
    var hasStats = (p.stats || []).some(function (x) { return clean(x.n) && clean(x.l); });

    /* Navigation */
    var nav = h('header', { class: 'ct-nav' }, [
      h('a', { class: 'ct-logo' + (logo && !p.logo_light ? ' ct-logo-box' : ''), href: '#top' }, [logo ? h('img', { src: logo, alt: org.name, height: 36 }) : h('b', { class: 'ct-name', text: org.name })]),
      h('nav', { class: 'ct-links', 'aria-label': 'Navigation' }, [
        hasAbout ? h('a', { class: 'ct-l', href: '#apropos', text: 'À propos' }) : null
      ].concat(secs.slice(0, 3).map(function (s) { return h('a', { class: 'ct-l', href: '#' + s.id, text: s.label }); }))
        .concat([secs.length ? h('a', { class: 'ct-cta', href: '#' + secs[0].id, text: 'S’inscrire' }) : null]))
    ]);
    document.body.insertBefore(nav, main);

    var kids = [];
    /* Haut de page */
    var title = clean(p.hero_title) || (ev ? ev.title : org.name);
    var eyebrow = clean(p.eyebrow) || (ev ? whenEvent(ev) + (ev.venue ? ' · ' + ev.venue : '') : '');
    var lead = clean(p.tagline) || (ev && ev.description) || '';
    var dots = h('span', { class: 'ct-dots', 'aria-hidden': 'true' }, [h('i'), h('i'), h('i')]);
    kids.push(h('section', { class: 'ct-hero', id: 'top' }, [
      eyebrow ? h('p', { class: 'ct-hero-eyebrow' }, [dots, eyebrow, dots.cloneNode(true)]) : null,
      h('h1', null, titleWithAccent(title, p.hero_accent)),
      h('div', { class: 'ct-hero-bottom' }, [
        h('div', null, [
          ev ? h('p', { class: 'ct-hero-meta' }, [h('b', { text: whenEvent(ev) + (ev.venue ? ' · ' + ev.venue : '') }), h('span', { text: org.name })]) : null,
          secs.length ? h('div', { class: 'ct-hero-cta' }, secs.slice(0, 3).map(function (s, i) { return h('a', { class: 'ct-btn ' + (i ? 'ct-btn-ghost' : 'ct-btn-primary'), href: '#' + s.id, text: s.label }); })) : null
        ]),
        lead ? h('p', { class: 'ct-hero-desc', text: lead }) : null
      ])
    ]));
    /* Chiffres clés */
    if (hasStats) {
      kids.push(h('section', { class: 'ct-stats', 'aria-label': 'Chiffres clés' }, [
        clean(p.stats_caption) ? h('p', { class: 'ct-stats-cap', text: p.stats_caption }) : null,
        h('div', { class: 'ct-stats-grid' }, p.stats.filter(function (x) { return clean(x.n) && clean(x.l); }).slice(0, 4).map(function (x) {
          return h('div', { class: 'ct-stat' }, [h('b', { text: clean(x.n) }), h('span', { text: clean(x.l) })]);
        }))
      ]));
    }
    /* À propos */
    if (hasAbout) {
      var pts = (p.points || []).filter(function (x) { return clean(x.t); }).slice(0, 3);
      kids.push(h('section', { class: 'ct-sec ct-pale', id: 'apropos' }, [h('div', { class: pts.length ? 'ct-grid2' : '' }, [
        h('div', { class: 'ct-text' }, [h('p', { class: 'ct-eyebrow', text: 'À propos' }), clean(p.about_title) ? h('h2', { text: p.about_title }) : null]
          .concat(clean(p.about_text).split(/\n\s*\n/).filter(Boolean).map(function (para) { return h('p', { text: para.trim() }); }))),
        pts.length ? h('ol', { class: 'ct-steps' }, pts.map(function (x, i) {
          return h('li', { class: 'ct-step' }, [h('span', { class: 'n', 'aria-hidden': 'true', text: ('0' + (i + 1)).slice(-2) }), h('div', null, [h('b', { text: clean(x.t) }), clean(x.d) ? h('p', { text: clean(x.d) }) : null])]);
        })) : null
      ])]));
    }
    /* Une section par type d'inscription */
    if (!secs.length) {
      kids.push(h('section', { class: 'ct-sec', id: 'inscription' }, [h('p', { class: 'ct-eyebrow', text: 'Inscriptions' }),
        h('div', { 'data-reg': '-', 'data-soon': 'Aucune inscription ouverte pour le moment. Revenez bientôt.' })]));
    }
    var bgs = ['', 'ct-pale', 'ct-dark'];
    secs.forEach(function (s, i) {
      var t = s.t, text = clean(t.section_text) || clean(t.description);
      kids.push(h('section', { class: 'ct-sec ' + bgs[(i + (hasAbout ? 0 : 1)) % 3], id: s.id }, [h('div', { class: 'ct-grid2' }, [
        h('div', null, [h('p', { class: 'ct-eyebrow', text: t.name }), h('h2', { text: s.label })].concat(text.split(/\n\s*\n/).filter(Boolean).map(function (para) { return h('p', { class: 'ct-lead', text: para.trim() }); }))),
        h('div', { class: 'ct-reg', 'data-reg': t.key, 'data-soon': 'Les inscriptions ouvriront bientôt.' })
      ])]));
    });
    main.replaceChildren.apply(main, kids);

    /* Pied de page */
    var contact = [];
    if (clean(p.email) && /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(clean(p.email))) contact.push(h('li', null, [h('small', { text: 'E-mail' }), h('a', { href: 'mailto:' + clean(p.email), text: clean(p.email) })]));
    if (clean(p.phone)) contact.push(h('li', null, [h('small', { text: 'Téléphone' }), h('a', { href: 'tel:' + clean(p.phone).replace(/[^\d+]/g, ''), text: clean(p.phone) })]));
    var wa = String(org.whatsapp || '').replace(/\D/g, ''); if (wa.length === 8) wa = '509' + wa;   // 8 chiffres = numéro haïtien
    if (wa) contact.push(h('li', null, [h('small', { text: 'WhatsApp' }), h('a', { href: 'https://wa.me/' + wa, rel: 'noopener', text: '+' + wa })]));
    if (safeUrl(p.website)) contact.push(h('li', null, [h('small', { text: 'Site web' }), h('a', { href: safeUrl(p.website), rel: 'noopener', text: safeUrl(p.website).replace(/^https?:\/\/(www\.)?/i, '').replace(/\/$/, '') })]));
    var socials = [['Facebook', p.facebook], ['Instagram', p.instagram], ['LinkedIn', p.linkedin], ['TikTok', p.tiktok]]
      .filter(function (x) { return safeUrl(x[1]); }).map(function (x) { return h('a', { href: safeUrl(x[1]), rel: 'noopener', text: x[0] }); });
    var foot = h('footer', { class: 'ct-footer' }, [
      h('div', { class: 'ct-footer-top' }, [
        h('div', null, [logo ? h('img', { class: 'ct-footer-logo ct-footer-logo-sm' + (p.logo_light ? '' : ' ct-logo-box'), src: logo, alt: org.name }) : h('b', { class: 'ct-name', text: org.name }),
          clean(p.footer_text) || clean(p.tagline) ? h('p', { text: clean(p.footer_text) || clean(p.tagline) }) : null]),
        secs.length || hasAbout ? h('div', { class: 'ct-fcol' }, [h('h3', { text: 'Navigation' }), h('ul', null,
          (hasAbout ? [h('li', null, [h('a', { href: '#apropos', text: 'À propos' })])] : []).concat(secs.map(function (s) { return h('li', null, [h('a', { href: '#' + s.id, text: s.label })]); })))]) : null,
        contact.length ? h('div', { class: 'ct-fcol' }, [h('h3', { text: 'Contact' }), h('ul', null, contact)]) : null
      ]),
      h('div', { class: 'ct-footer-bottom' }, [
        h('span', { text: '© ' + new Date().getFullYear() + ' ' + org.name }),
        socials.length ? h('span', { class: 'ct-socials' }, socials) : null,
        h('span', null, ['Inscriptions et billetterie propulsées par ', h('a', { href: ROOT || './', text: 'BiZ Insider' })])
      ])
    ]);
    document.body.insertBefore(foot, main.nextSibling);
  }

  start().catch(function () { fail('Une erreur est survenue. Actualisez la page.'); });
})();
