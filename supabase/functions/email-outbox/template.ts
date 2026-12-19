// Courriels envoyés aux personnes inscrites (réservation, paiement, billet…), aux couleurs de l'organisateur.
// Fichier sans annotations de type : il se lit aussi bien en TypeScript (Deno) qu'en JavaScript (tests locaux).

const TZ = 'America/Port-au-Prince';

function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
function first(name) { return String(name || '').trim().split(/\s+/)[0] || ''; }
function hm(d) { return new Intl.DateTimeFormat('fr-FR', { hour: '2-digit', minute: '2-digit', timeZone: TZ }).format(new Date(d)).replace(':', 'h'); }
function longDate(d) { return new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit', timeZone: TZ }).format(new Date(d)); }
function dayKey(d) { return new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(d)); }
function dates(ev) {
  const f = (d, o) => new Intl.DateTimeFormat('fr-FR', Object.assign({ timeZone: TZ }, o)).format(new Date(d));
  if (ev.ends_at && dayKey(ev.ends_at) !== dayKey(ev.starts_at)) {
    return f(ev.starts_at, { weekday: 'long', day: 'numeric' }) + ' – ' + f(ev.ends_at, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  }
  return f(ev.starts_at, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
}
function money(htg, usd) {
  const h = new Intl.NumberFormat('fr-FR').format(htg).replace(/ /g, ' ') + ' HTG';
  return usd ? new Intl.NumberFormat('fr-FR').format(usd) + ' $ US (' + h + ')' : h;
}
function lum(hex) {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex || ''); if (!m) return 0;
  const n = parseInt(m[1], 16);
  const c = [n >> 16 & 255, n >> 8 & 255, n & 255].map((v) => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); });
  return .2126 * c[0] + .7152 * c[1] + .0722 * c[2];
}

/* Contenu selon l'étape : sujet, titre, texte, bouton. Ton : accueillant et professionnel ;
   le paiement est présenté comme la confirmation d'une participation, avec ce qu'elle comprend. */
export function compose(kind, p, site) {
  const ev = p.event, short = String(ev.title).split(/\s+[—–-]\s+/)[0];
  const review = p.type && p.type.requires_approval;
  const orderUrl = site + '/billetterie/commande/?t=' + p.token;
  const ticketUrl = p.tickets && p.tickets.length ? site + '/billet/?c=' + p.tickets[0] : orderUrl;
  const methods = String(ev.payment_methods || 'MonCash, NatCash').split(/\s*,\s*/).join(' ou ');
  const hi = 'Bonjour ' + first(p.name) + ',';
  const includes = (p.type && p.type.includes) || [];
  let c;
  if (kind === 'reserved') c = {
    subject: 'Votre place au ' + short + ' est réservée',
    title: 'Votre place est réservée', emoji: '',
    lines: [hi, 'Bienvenue au <b>' + esc(ev.title) + '</b> ! Votre place et vos ateliers sont réservés à votre nom.',
      'Il ne reste qu’une étape pour finaliser votre inscription : <b>confirmer votre participation</b>.'],
    includes: includes,
    pay: { amount: money(p.amount_htg, p.amount_usd), options: ev.pay_options || null,
      how: ev.pay_options ? 'Après le paiement, indiquez sa référence (numéro de transaction ou de reçu) dans votre espace de réservation.'
        : 'Par ' + methods + ' au ' + ev.payment_number + ', puis indiquez la référence de la transaction dans votre espace de réservation.',
      until: p.pay_by ? 'Votre place vous est réservée jusqu’au ' + longDate(p.pay_by) + '.' : '' },
    cta: ['Finaliser mon inscription', orderUrl], showPlan: true };
  else if (kind === 'received') c = {
    subject: 'Votre inscription au ' + short + ' est enregistrée', title: 'Inscription enregistrée', emoji: '',
    lines: [hi, 'Merci ! Votre inscription au <b>' + esc(ev.title) + '</b> est bien enregistrée. Notre équipe vérifie votre paiement ; votre badge vous sera envoyé dès sa validation.'],
    cta: ['Voir mon inscription', orderUrl], showPlan: true };
  else if (kind === 'payment_sent') c = {
    subject: 'Paiement bien reçu — ' + short, title: 'Merci, nous avons bien reçu votre paiement', emoji: '',
    lines: [hi, 'Nous avons bien reçu la référence de votre paiement pour le <b>' + esc(ev.title) + '</b>'
      + (p.payment_method ? ' (' + esc(p.payment_method) + (p.payment_ref ? ' · réf. ' + esc(p.payment_ref) : '') + ')' : '') + '.',
      'Notre équipe la vérifie. Dès la validation, vous recevrez votre badge nominatif avec QR code.'],
    cta: ['Suivre mon inscription', orderUrl], showPlan: false };
  else if (kind === 'application') c = {
    subject: 'Candidature reçue — ' + short, title: 'Merci pour votre candidature', emoji: '',
    lines: [hi, 'Nous avons bien reçu votre candidature (' + esc(p.type.name) + ') pour le <b>' + esc(ev.title) + '</b>.',
      'L’équipe l’examine avec attention et vous répondra très bientôt.'],
    cta: ['Suivre ma candidature', orderUrl], showPlan: false };
  else if (kind === 'confirmed') c = review ? {
    subject: 'Bienvenue dans l’équipe — ' + short, title: 'Bienvenue dans l’équipe', emoji: '',
    lines: [hi, 'Bonne nouvelle : votre candidature (' + esc(p.type.name) + ') pour le <b>' + esc(ev.title) + '</b> est acceptée.', 'Votre badge est prêt : présentez son QR code à l’accueil.'],
    cta: ['Ouvrir mon badge', ticketUrl], showPlan: true } : {
    subject: 'Bienvenue au ' + short + ' — votre badge est prêt', title: 'Votre participation est confirmée', emoji: '',
    lines: [hi, 'C’est confirmé : nous avons le plaisir de vous accueillir au <b>' + esc(ev.title) + '</b>.',
      'Votre badge nominatif est prêt. Présentez son QR code à l’accueil ; vous pouvez aussi l’enregistrer en image depuis sa page.'],
    cta: ['Ouvrir mon badge', ticketUrl], showPlan: true };
  else if (kind === 'reminder') c = {
    subject: 'Votre place vous attend — ' + short, title: 'Votre place vous attend', emoji: '',
    lines: [hi, 'Votre place au <b>' + esc(ev.title) + '</b> et vos ateliers sont toujours réservés à votre nom'
      + (p.pay_by ? ', jusqu’au <b>' + esc(longDate(p.pay_by)) + '</b>' : '') + '.',
      'Pour finaliser votre inscription, il ne reste qu’à confirmer votre participation.'],
    includes: includes,
    pay: { amount: money(p.amount_htg, p.amount_usd), options: ev.pay_options || null,
      how: 'Après le paiement, indiquez sa référence (numéro de transaction ou de reçu) dans votre espace de réservation.', until: '' },
    cta: ['Finaliser mon inscription', orderUrl], showPlan: false };
  else if (kind === 'broadcast') {
    const m = p.message || {}, hasTicket = p.tickets && p.tickets.length;
    const vars = { prenom: first(p.name), nom: p.name || '', evenement: ev.title, date: dates(ev), lieu: ev.venue || '',
      lien: hasTicket ? ticketUrl : orderUrl, delai: p.pay_by ? longDate(p.pay_by) : '', organisateur: (p.org && p.org.name) || '' };
    const body = String(m.body || '').replace(/\{(prenom|nom|evenement|date|lieu|lien|delai|organisateur)\}/g, (x, k) => vars[k]);
    c = { subject: m.title || short, title: m.title || short, emoji: '',
      lines: body.split(/\n+/).map((l) => l.trim()).filter(Boolean).map((l) => esc(l)),
      cta: [hasTicket ? 'Ouvrir mon badge' : 'Mon espace réservation', hasTicket ? ticketUrl : orderUrl], showPlan: false };
  }
  else if (kind === 'access') {
    const hasTicket = p.tickets && p.tickets.length && p.status === 'paid';
    c = { subject: 'Votre accès personnel — ' + short, title: 'Votre nouvel accès personnel', emoji: '',
      lines: [hi, 'Pour votre sécurité, l’équipe du <b>' + esc(ev.title) + '</b> a renouvelé votre accès personnel.'
        + (hasTicket ? ' Votre badge a aussi été renouvelé : utilisez uniquement celui ci-dessous, l’ancien ne fonctionne plus.' : ''),
        'Votre ancien code et vos anciens liens ne fonctionnent plus. Ce code est personnel : ne le communiquez à personne, pas même à un membre de l’équipe.'],
      cta: [hasTicket ? 'Ouvrir mon badge' : 'Mon espace réservation', hasTicket ? ticketUrl : orderUrl], showPlan: false };
  }
  else if (kind === 'rejected') {
    const late = /délai/i.test(p.reviewed_by || '');
    c = {
      subject: (late ? 'Votre réservation a expiré — ' : review ? 'Votre candidature — ' : 'Votre inscription — ') + short,
      title: late ? 'Votre réservation a expiré' : review ? 'Merci pour votre candidature' : 'Inscription non validée', emoji: '',
      lines: [hi, late ? 'Le délai de confirmation de votre réservation pour le <b>' + esc(ev.title) + '</b> est passé, et la place a été proposée à une autre personne.'
        : review ? 'Merci pour l’intérêt que vous portez au <b>' + esc(ev.title) + '</b>. Votre candidature n’a pas été retenue cette fois.'
        : 'Votre inscription au <b>' + esc(ev.title) + '</b> n’a pas pu être validée.',
        (!late && p.reject_reason ? 'Motif : ' + esc(p.reject_reason) : late ? 'Si vous souhaitez toujours participer, vous pouvez réserver à nouveau, dans la limite des places disponibles.' : '')].filter(Boolean),
      cta: ['Voir ma réservation', orderUrl], showPlan: false };
  }
  return c;
}

export function render(kind, p, site) {
  const c = compose(kind, p, site); if (!c) return null;
  const o = p.org || {}, main = o.main || '#0f172a', acc = o.accent || '#f5b942';
  const onAcc = lum(acc) > .35 ? (main && lum(main) < .2 ? main : '#0f172a') : '#ffffff';
  const logo = o.logo ? (/^https?:/.test(o.logo) ? o.logo : site + '/' + o.logo.replace(/^\//, '')) : '';
  const ev = p.event;
  const font = "font-family:'Segoe UI',Helvetica,Arial,sans-serif";
  const row = (k, v) => '<tr><td style="padding:6px 0;color:#64748b;font-size:13px;width:110px;vertical-align:top;' + font + '">' + esc(k) + '</td><td style="padding:6px 0;color:#0f172a;font-size:14px;font-weight:600;' + font + '">' + v + '</td></tr>';
  let plan = '';
  if (c.showPlan) {
    plan += row('Date', esc(dates(ev).replace(/^./, (x) => x.toUpperCase())));
    if (ev.venue) plan += row('Lieu', esc(ev.venue));
    plan += row('Inscription', esc(p.type.name));
    (p.sessions || []).forEach((s, i) => { plan += row(i ? '' : 'Ateliers', '<span style="color:' + esc(acc) + '">' + esc(hm(s.starts_at)) + '</span>&nbsp; ' + esc(s.title) + (s.room ? ' · ' + esc(s.room) : '')); });
    if (p.group) (p.group.interviews || []).forEach((s, i) => { plan += row(i ? '' : 'Entreprises', esc(s) + (i === 0 ? ' <span style="color:#64748b;font-weight:400">· rencontres et entrevues</span>' : '')); });
    plan = '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-top:1px solid #e2e8f0;margin-top:22px;padding-top:10px">' + plan + '</table>';
  }
  const html = '<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>' + esc(c.subject) + '</title></head>'
    + '<body style="margin:0;padding:0;background:#eef2f7">'
    + '<div style="display:none;max-height:0;overflow:hidden">' + esc(c.title + ' — ' + ev.title) + '</div>'
    + '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#eef2f7"><tr><td align="center" style="padding:24px 12px">'
    + '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:18px;overflow:hidden">'
    + '<tr><td style="background:' + esc(main) + ';padding:26px 28px 22px">'
    + (logo ? '<img src="' + esc(logo) + '" alt="' + esc(o.name) + '" height="48" style="display:block;height:48px;width:auto;border:0">' : '<span style="color:#fff;font-size:20px;font-weight:700;' + font + '">' + esc(o.name) + '</span>')
    + '<p style="margin:18px 0 0;color:' + esc(acc) + ';font-size:12px;font-weight:700;letter-spacing:1.5px;text-transform:uppercase;' + font + '">' + esc(ev.title) + '</p>'
    + '<h1 style="margin:6px 0 0;color:#ffffff;font-size:26px;line-height:1.2;' + font + '">' + esc(c.title) + (c.emoji ? ' ' + c.emoji : '') + '</h1>'
    + '</td></tr>'
    + '<tr><td style="height:5px;background:' + esc(acc) + ';line-height:5px;font-size:0">&nbsp;</td></tr>'
    + '<tr><td style="padding:26px 28px 8px">'
    + c.lines.map((l) => '<p style="margin:0 0 14px;color:#334155;font-size:15px;line-height:1.6;' + font + '">' + l + '</p>').join('')
    + (c.note ? '<p style="margin:0 0 14px;color:#b45309;font-size:13.5px;line-height:1.5;' + font + '">' + esc(c.note) + '</p>' : '')
    + (c.includes && c.includes.length ? '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f5f8fc;border-radius:12px;margin:6px 0 16px"><tr><td style="padding:16px 18px">'
      + '<p style="margin:0 0 8px;color:#0f172a;font-size:14px;font-weight:700;' + font + '">Votre participation comprend</p>'
      + c.includes.map((x) => '<p style="margin:0 0 6px;color:#334155;font-size:14px;line-height:1.45;' + font + '"><span style="color:' + esc(acc) + ';font-weight:700">✓</span>&nbsp; ' + esc(x) + '</p>').join('')
      + '</td></tr></table>' : '')
    + (c.pay ? '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border:1.5px solid #e2e8f0;border-radius:12px;margin:0 0 18px"><tr><td style="padding:14px 18px">'
      + '<p style="margin:0;color:#64748b;font-size:12px;letter-spacing:1px;text-transform:uppercase;' + font + '">Frais de participation</p>'
      + '<p style="margin:4px 0 6px;color:#0f172a;font-size:20px;font-weight:700;' + font + '">' + esc(c.pay.amount) + '</p>'
      + (c.pay.options ? '<p style="margin:10px 0 8px;color:#0f172a;font-size:13.5px;font-weight:700;' + font + '">' + (c.pay.options.length === 2 ? 'Deux façons de régler' : c.pay.options.length === 3 ? 'Trois façons de régler' : 'Comment régler') + '</p>'
        + c.pay.options.map((op, i) => '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 8px;background:#f8fafc;border-radius:10px"><tr>'
          + '<td width="34" valign="top" style="padding:10px 0 10px 12px"><span style="display:inline-block;width:22px;height:22px;line-height:22px;border-radius:11px;background:' + esc(main) + ';color:#ffffff;font-size:12px;font-weight:700;text-align:center;' + font + '">' + (i + 1) + '</span></td>'
          + '<td style="padding:10px 12px 10px 4px;' + font + '"><p style="margin:0 0 3px;color:#0f172a;font-size:14px;font-weight:700">' + esc(op.title) + '</p>'
          + (op.lines || []).map((l) => '<p style="margin:0;color:#475569;font-size:13px;line-height:1.5">' + esc(l) + '</p>').join('') + '</td></tr></table>').join('') : '')
      + '<p style="margin:' + (c.pay.options ? '6px' : '0') + ' 0 0;color:#475569;font-size:13.5px;line-height:1.5;' + font + '">' + esc(c.pay.how) + '</p>'
      + (c.pay.until ? '<p style="margin:8px 0 0;color:#475569;font-size:13.5px;line-height:1.5;' + font + '">' + esc(c.pay.until) + '</p>' : '')
      + '</td></tr></table>' : '')
    + '<table role="presentation" cellpadding="0" cellspacing="0" style="margin:8px 0 4px"><tr><td style="background:' + esc(acc) + ';border-radius:10px">'
    + '<a href="' + esc(c.cta[1]) + '" style="display:inline-block;padding:14px 26px;color:' + onAcc + ';font-size:15px;font-weight:700;text-decoration:none;' + font + '">' + esc(c.cta[0]) + '</a></td></tr></table>'
    + (p.pin && ['reserved', 'payment_sent', 'confirmed', 'received', 'reminder', 'access'].indexOf(kind) >= 0
      ? '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:18px 0 0;background:#f1f5f9;border-radius:12px"><tr><td style="padding:14px 18px;' + font + '">'
        + '<p style="margin:0;color:#64748b;font-size:12px;letter-spacing:1px;text-transform:uppercase">Votre espace réservation</p>'
        + '<p style="margin:4px 0;color:#0f172a;font-size:24px;font-weight:700;letter-spacing:4px">' + esc(String(p.pin).replace(/(\d{3})(\d{3})/, '$1 $2')) + '</p>'
        + '<p style="margin:0;color:#475569;font-size:13px;line-height:1.5">Votre code d’accès personnel. Avec votre numéro WhatsApp, il vous permet de retrouver votre espace à tout moment sur '
        + '<a href="' + esc(site + '/billetterie/commande/?o=' + (o.slug || '')) + '" style="color:' + esc(main) + ';font-weight:700">' + esc((site + '/billetterie/commande/').replace(/^https?:\/\//, '')) + '</a>. Ne le communiquez à personne.</p>'
        + '</td></tr></table>' : '')
    + plan
    + '</td></tr>'
    + '<tr><td style="padding:18px 28px 24px;color:#64748b;font-size:12.5px;line-height:1.6;' + font + '">'
    + 'Une question ? Répondez simplement à ce courriel' + (o.name ? ', l’équipe ' + esc(o.name) + ' vous lira.' : '.')
    + '</td></tr>'
    + '<tr><td style="background:#0f172a;padding:14px 28px;' + font + '">'
    + '<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>'
    + '<td><a href="https://bizinsiderht.com" style="text-decoration:none"><img src="' + esc(site) + '/assets/email/biz-insider.png" alt="BiZ Insider" width="68" height="20"'
    + ' style="display:block;width:68px;height:20px;border:0;color:#ffffff;font-size:14px;font-weight:800;' + font + '"></a></td>'
    + '<td align="right" style="color:#cbd5e1;font-size:12px;' + font + '">Billetterie · <a href="https://bizinsiderht.com" style="color:#f5b841;text-decoration:none;font-weight:700">bizinsiderht.com</a></td>'
    + '</tr></table></td></tr>'
    + '</table></td></tr></table></body></html>';
  const text = [c.title, '', ...c.lines.map((l) => l.replace(/<[^>]+>/g, '')),
    ...(c.includes && c.includes.length ? ['', 'Votre participation comprend :', ...c.includes.map((x) => '- ' + x)] : []),
    ...(c.pay ? ['', 'Frais de participation : ' + c.pay.amount, ...(c.pay.options || []).map((op, i) => (i + 1) + '. ' + op.title + ' — ' + (op.lines || []).join(' · ')), c.pay.how, c.pay.until] : []),
    '', c.cta[0] + ' : ' + c.cta[1], ...(p.pin ? ['', 'Votre code d’accès personnel : ' + p.pin + ' (avec votre numéro WhatsApp, sur ' + site + '/billetterie/commande/)'] : []), '', 'Billetterie BiZ Insider · bizinsiderht.com'].join('\n');
  return { subject: c.subject, html: html, text: text };
}
