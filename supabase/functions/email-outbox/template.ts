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

/* Contenu selon l'étape : sujet, titre, texte, bouton */
export function compose(kind, p, site) {
  const ev = p.event, short = String(ev.title).split(/\s+[—–-]\s+/)[0];
  const review = p.type && p.type.requires_approval;
  const orderUrl = site + '/billetterie/commande/?t=' + p.token;
  const ticketUrl = p.tickets && p.tickets.length ? site + '/billet/?c=' + p.tickets[0] : orderUrl;
  const methods = String(ev.payment_methods || 'MonCash, NatCash').split(/\s*,\s*/).join(' ou ');
  const hi = 'Bonjour ' + first(p.name) + ',';
  let c;
  if (kind === 'reserved') c = {
    subject: 'Votre place est réservée — ' + short,
    title: 'Votre place est réservée', emoji: '🎉',
    lines: [hi, 'Nous avons bien reçu votre réservation pour <b>' + esc(ev.title) + '</b>.',
      'Pour la <b>confirmer</b>, envoyez <b>' + esc(money(p.amount_htg, p.amount_usd)) + '</b> par ' + esc(methods) + ' au <b>' + esc(ev.payment_number) + '</b>'
        + (p.pay_by ? ' avant le <b>' + esc(longDate(p.pay_by)) + '</b>' : '') + ', puis indiquez le numéro de transaction sur votre page de réservation.'],
    note: p.pay_by ? 'Passé ce délai, la place sera libérée pour une autre personne.' : '',
    cta: ['Confirmer mon paiement', orderUrl], showPlan: true };
  else if (kind === 'received') c = {
    subject: 'Commande reçue — ' + short, title: 'Commande reçue', emoji: '🧾',
    lines: [hi, 'Nous avons bien reçu votre commande pour <b>' + esc(ev.title) + '</b>. Nous vérifions votre paiement : votre billet vous sera envoyé dès qu’il est confirmé.'],
    cta: ['Suivre ma commande', orderUrl], showPlan: true };
  else if (kind === 'payment_sent') c = {
    subject: 'Paiement reçu — vérification en cours', title: 'Paiement reçu', emoji: '🧾',
    lines: [hi, 'Nous avons bien reçu votre paiement pour <b>' + esc(ev.title) + '</b>'
      + (p.payment_method ? ' (' + esc(p.payment_method) + (p.payment_ref ? ' · réf. ' + esc(p.payment_ref) : '') + ')' : '') + '.',
      'L’équipe le vérifie. Votre billet avec QR code vous sera envoyé dès que le paiement est confirmé.'],
    cta: ['Suivre ma réservation', orderUrl], showPlan: false };
  else if (kind === 'application') c = {
    subject: 'Candidature reçue — ' + short, title: 'Candidature reçue', emoji: '🙌',
    lines: [hi, 'Merci ! Nous avons bien reçu votre candidature (' + esc(p.type.name) + ') pour <b>' + esc(ev.title) + '</b>.',
      'L’équipe l’examine et vous répondra très bientôt.'],
    cta: ['Suivre ma candidature', orderUrl], showPlan: false };
  else if (kind === 'confirmed') c = review ? {
    subject: 'Candidature acceptée — ' + short, title: 'Bienvenue dans l’équipe', emoji: '✅',
    lines: [hi, 'Bonne nouvelle : votre candidature (' + esc(p.type.name) + ') pour <b>' + esc(ev.title) + '</b> est acceptée.', 'Voici votre badge : présentez son QR code à l’entrée.'],
    cta: ['Ouvrir mon badge', ticketUrl], showPlan: true } : {
    subject: 'Votre billet — ' + short, title: p.amount_htg > 0 ? 'Réservation confirmée' : 'Inscription confirmée', emoji: '✅',
    lines: [hi, (p.amount_htg > 0 ? 'Votre paiement est confirmé. ' : '') + 'Votre place pour <b>' + esc(ev.title) + '</b> est confirmée.',
      'Voici votre billet : présentez son QR code à l’entrée. Vous pouvez aussi le télécharger en image depuis sa page.'],
    cta: ['Ouvrir mon billet', ticketUrl], showPlan: true };
  else if (kind === 'rejected') {
    const late = /délai/i.test(p.reviewed_by || '');
    c = {
      subject: (late ? 'Réservation annulée — ' : review ? 'Votre candidature — ' : 'Votre commande — ') + short,
      title: late ? 'Réservation annulée' : review ? 'Candidature non retenue' : 'Commande refusée', emoji: '',
      lines: [hi, late ? 'Le délai de paiement de votre réservation pour <b>' + esc(ev.title) + '</b> est dépassé : la place a été libérée.'
        : review ? 'Merci pour votre candidature pour <b>' + esc(ev.title) + '</b>. Elle n’a malheureusement pas été retenue cette fois.'
        : 'Votre commande pour <b>' + esc(ev.title) + '</b> n’a pas pu être validée.',
        (!late && p.reject_reason ? 'Motif : ' + esc(p.reject_reason) : late ? 'Vous pouvez faire une nouvelle réservation tant qu’il reste des places.' : '')].filter(Boolean),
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
    if (p.group) (p.group.interviews || []).forEach((s, i) => { plan += row(i ? '' : 'Entrevues', esc(s) + (i === 0 && p.group.label ? ' <span style="color:#64748b;font-weight:400">(' + esc(p.group.label) + ')</span>' : '')); });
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
    + '<table role="presentation" cellpadding="0" cellspacing="0" style="margin:8px 0 4px"><tr><td style="background:' + esc(acc) + ';border-radius:10px">'
    + '<a href="' + esc(c.cta[1]) + '" style="display:inline-block;padding:14px 26px;color:' + onAcc + ';font-size:15px;font-weight:700;text-decoration:none;' + font + '">' + esc(c.cta[0]) + '</a></td></tr></table>'
    + plan
    + '</td></tr>'
    + '<tr><td style="padding:18px 28px 24px;color:#64748b;font-size:12.5px;line-height:1.6;' + font + '">'
    + 'Une question ? Répondez simplement à ce courriel' + (o.name ? ', l’équipe ' + esc(o.name) + ' vous lira.' : '.')
    + '</td></tr>'
    + '<tr><td style="background:#0f172a;padding:14px 28px;' + font + '">'
    + '<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>'
    + '<td style="' + font + '"><span style="color:#ffffff;font-size:17px;font-weight:800;letter-spacing:.5px">BiZ</span>'
    + '<span style="color:#f5b841;font-size:17px;font-weight:800">.</span>'
    + '<span style="color:#cbd5e1;font-size:10px;font-weight:700;letter-spacing:3px;padding-left:6px">INSIDER</span></td>'
    + '<td align="right" style="color:#cbd5e1;font-size:12px;' + font + '">Billetterie · <a href="https://bizinsiderht.com" style="color:#f5b841;text-decoration:none;font-weight:700">bizinsiderht.com</a></td>'
    + '</tr></table></td></tr>'
    + '</table></td></tr></table></body></html>';
  const text = [c.title, '', ...c.lines.map((l) => l.replace(/<[^>]+>/g, '')), c.note || '', '', c.cta[0] + ' : ' + c.cta[1], '', 'Billetterie BiZ Insider · bizinsiderht.com'].join('\n');
  return { subject: c.subject, html: html, text: text };
}
