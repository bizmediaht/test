/* BiZ Insider — Billetterie (paiement MonCash / NatCash vérifié manuellement) */
(function () {
  'use strict';
  var SUPABASE_URL = 'https://sljzkbcpkecpvvpzskxa.supabase.co';
  var SUPABASE_KEY = 'sb_publishable_SSQwmuNgdfpoK-RJdBD0pw_TWgG-uA4';
  var BIZ_WHATSAPP = '50948722671';
  var BIZ_SIGN = '\n🎟 Billetterie BiZ Insider · bizinsiderht.com';

  if (!window.supabase) {
    /* La bibliothèque de la base n'a pas pu se charger (connexion instable) : on le dit, avec un bouton pour réessayer */
    var english = (document.documentElement.lang || 'fr').slice(0, 2) === 'en';
    Array.prototype.forEach.call(document.querySelectorAll('[data-reg], #app'), function (m) {
      var p = document.createElement('p'); p.className = 'note err';
      p.textContent = english ? 'The form could not load. Check your connection, then ' : 'Le formulaire n’a pas pu se charger. Vérifiez votre connexion, puis ';
      var b = document.createElement('button'); b.type = 'button'; b.className = 'linkbtn dark';
      b.textContent = english ? 'reload the page' : 'actualisez la page';
      b.onclick = function () { location.reload(); };
      p.appendChild(b); p.appendChild(document.createTextNode('.'));
      m.replaceChildren(p);
    });
    return;
  }
  var sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
  var body = document.body;
  var ROOT = body.getAttribute('data-root') || '';
  var LANG = (document.documentElement.lang || 'fr').slice(0, 2);
  var EN = LANG === 'en';
  /* Pages clients en marque blanche : l'inscription s'affiche dans la page du client */
  var INLINE = body.hasAttribute('data-inline');   // formulaire intégré à la page (pas de page séparée)
  var SINGLE = body.hasAttribute('data-single');   // une inscription = une personne ou un stand (pas de quantité)
  var CHOOSE = body.getAttribute('data-choose');   // titre au-dessus des types de billet
  var COMPACT = body.hasAttribute('data-compact'); // page d'organisateur : l'événement est déjà présenté par la page

  var L = {
    fr: {
      loading: 'Chargement…', noEvents: 'Aucun événement en vente pour le moment.', noEventsOrg: 'Les inscriptions pour la prochaine édition ouvriront bientôt.', buy: 'Acheter un billet',
      seatsLeft: function (n) { return n > 0 ? n + ' place' + (n > 1 ? 's' : '') + ' restante' + (n > 1 ? 's' : '') : 'Complet'; },
      chooseType: 'Type de billet', qty: 'Nombre de billets', total: 'Total à payer',
      payTitle: 'Comment payer', payStep1: function (amt, m, num) { return 'Envoyez ' + amt + ' par ' + m + ' au ' + num + '.'; },
      payStep2: 'Notez le numéro de transaction reçu par SMS.', payStep3: 'Remplissez le formulaire ci-dessous. Nous vérifions votre paiement et vous envoyons vos billets sur WhatsApp.',
      name: 'Nom complet', phone: 'Numéro WhatsApp', previewTitle: 'Aperçu privé', previewText: 'Cet événement n’est pas encore publié. Vous voyez la page telle que le public la verra ; l’envoi du formulaire est désactivé.', previewSubmit: 'Aperçu : le formulaire est complet, mais rien n’a été envoyé.', free: 'Entrée gratuite', register: 'S’inscrire', freeNote: 'Entrée gratuite : votre billet est créé immédiatement.', choose: '— Choisir —', sendFree: 'Obtenir mon billet', email: 'E-mail (facultatif, pour recevoir votre confirmation)', emailReq: 'E-mail (vous recevrez la confirmation de votre demande)',
      cEvent: function (o) { return 'J’accepte que ' + o + ' utilise mes informations pour gérer ma participation à cet événement, et que BiZ Insider me contacte pour d’autres événements et opportunités.'; },
      photoPick: 'Choisir une photo', photoWorking: 'Préparation de la photo…', photoReady: function (kb) { return 'Photo prête (' + kb + ' Ko après réduction).'; },
      photoBad: 'Cette image ne peut pas être lue. Choisissez une photo JPG ou PNG.', photoAdded: 'Photo ajoutée ✓', photoUpload: 'La photo n’a pas pu être envoyée. Vérifiez votre connexion et réessayez.',
      organizer: 'Organisé par ', withdraw: 'Ne plus être contacté par BiZ Insider', withdrawn: 'C’est noté : BiZ Insider ne vous contactera plus.', method: 'Paiement envoyé par', ref: 'Numéro de transaction', proof: 'Capture d’écran du paiement (facultatif)',
      submit: 'Envoyer ma commande', sending: 'Envoi en cours…', notFound: 'Événement introuvable.', back: '← Tous les événements',
      errGeneric: 'Une erreur est survenue. Réessayez ou écrivez-nous sur WhatsApp.', soldOut: 'Complet',
      orderPending: 'Commande reçue — paiement en cours de vérification',
      orderPendingText: 'Nous vérifions votre paiement. Vos billets apparaîtront sur cette page et vous seront envoyés sur WhatsApp. Gardez ce lien.',
      orderPaid: 'Paiement confirmé — voici vos billets', orderFree: 'Inscription confirmée — voici votre billet', orderRejected: 'Commande refusée', reason: 'Motif : ',
      contact: 'Écrire à BiZ sur WhatsApp', refresh: 'Actualiser', openTicket: 'Ouvrir le billet', orderNotFound: 'Commande introuvable.',
      ticketUsed: 'Billet déjà utilisé le ', ticketValid: 'Billet valide — présentez ce QR code à l’entrée', ticketNotFound: 'Billet introuvable.', ticketRevoked: 'Ce badge a été annulé et ne permet plus d’entrer. Son titulaire retrouve son nouveau badge dans son espace réservation.',
      holder: 'Titulaire', type: 'Type', date: 'Date', venue: 'Lieu', code: 'Code', amount: 'Montant',
      waOrder: function (o) { return 'Bonjour BiZ Insider, je viens de commander ' + o + '. Merci de vérifier mon paiement.'; },
      /* Inscriptions sur candidature (ex. bénévoles) */
      onApplication: 'Sur candidature', sendApply: 'Envoyer ma candidature',
      applyNote: 'Votre candidature sera examinée par l’équipe. Vous recevrez la réponse sur WhatsApp.',
      applyPending: 'Candidature reçue — en cours d’examen',
      applyPendingText: 'L’équipe examine votre candidature. Si elle est retenue, votre badge apparaîtra sur cette page et vous sera envoyé sur WhatsApp. Gardez ce lien.',
      applyAccepted: 'Candidature acceptée — voici votre badge', applyRejected: 'Candidature non retenue',
      waApply: function (o) { return 'Bonjour BiZ Insider, je viens d’envoyer ma candidature : ' + o + '.'; },
      pickEvent: 'Choisissez d’abord un événement dans la section d’inscription.',
      closedNow: 'Fermé au public pour l’instant',
      /* Billet confirmé : le garder sous la main jusqu'au jour de l'événement */
      keepHint: 'Gardez ce lien ou faites une capture d’écran du QR code : il vous sera demandé à l’entrée.',
      laterLine: function (p, n) { return 'Frais de participation : ' + p + (n ? ', à régler dans les ' + n + '\u00a0h qui suivent la réservation' : '') + '.'; },
      congrats: function (n) { return 'Félicitations ' + n + ' !'; }, booked: function (e) { return 'Votre place au ' + e + ' est réservée.'; },
      toConfirm: 'Dernière étape : confirmer votre participation', confirmText: function (amt, m, num, by) { return 'Frais de participation : ' + amt + ', par ' + m + ' au ' + num + '. Indiquez ensuite la référence de la transaction sur cette page' + (by ? ' ; votre place vous est réservée jusqu’au ' + by : '') + '.'; },
      paidNow: 'Finaliser mon inscription', close: 'Fermer',
      payWithin: function (n) { return 'Vous avez ' + n + ' heures pour payer ; passé ce délai, la réservation est annulée.'; }, payBy: 'Place réservée jusqu’au ',
      draftAlmost: 'Réservation presque terminée', draftOngoing: 'Réservation en cours',
      draftTitle: function (n) { return n ? n + ', terminez votre réservation en 1 minute' : 'Terminez votre réservation en 1 minute'; },
      draftText: function (t, n) { return 'Vos informations pour « ' + t + ' » sont gardées sur cet appareil. ' + (n <= 1 ? 'Il ne reste que la confirmation.' : 'Il reste ' + n + ' étapes.'); },
      draftResume: 'Reprendre ma réservation', draftRestart: 'Recommencer',
      next: 'Continuer', back2: '← Retour', edit: 'Modifier mes informations', recapTitle: 'Vérifiez avant d’envoyer',
      stepOf: function (i, n) { return 'Étape ' + i + ' sur ' + n; }, steps: { you: 'Vos coordonnées', profile: 'Votre profil', sessions: 'Vos ateliers', confirm: 'Confirmation' },
      pickUpTo: function (m) { return 'Choisissez jusqu’à ' + m + ' réponses'; }, chosen: function (n, m) { return n + ' sur ' + m + ' choisi' + (n > 1 ? 's' : ''); },
      pickAtLeast: 'Choisissez au moins une réponse.',
      missingOne: 'Il manque une information :', missingMany: 'Il manque des informations :', whyEmail: 'adresse e-mail invalide', whyPhone: 'numéro invalide', whyShort: 'trop court', whyInvalid: 'réponse invalide',
      dmy: ['Jour', 'Mois', 'Année'], months: ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'], badDate: 'cette date n’existe pas', already: 'Vous avez déjà postulé avec ce numéro. Inutile d’envoyer une nouvelle candidature : l’équipe l’examine et vous répondra sur WhatsApp.', checking: 'Vérification…', sameChoice: 'choisissez un poste différent du 1er choix', diffHelp: 'Choisissez un poste différent de votre 1er choix.', diffTaken: ' (déjà votre 1er choix)', diffReset: function (v) { return '« ' + v + ' » est déjà votre 1er choix : choisissez un autre poste ici.'; },
      ticketing: 'Billetterie', pitchTitle: 'Vous organisez un événement ?', pitchText: 'Billetterie, inscriptions et scan des billets avec BiZ Insider.', pitchLink: 'Découvrir →', poweredShort: 'Propulsé par',
      download: 'Télécharger mon billet', downloading: 'Préparation de l’image…', ticketOf: 'Billet', poweredBy: 'Billetterie BiZ Insider',
      reserve: 'Réserver ma place', laterNote: 'Réservez maintenant, payez ensuite : votre place et vos ateliers sont gardés. La réservation est confirmée dès que votre paiement est vérifié.',
      reservedTitle: 'Votre place est réservée — dernière étape : confirmer votre participation',
      reservedTextOpts: function (amt) { return 'Votre place et vos ateliers sont réservés à votre nom. Pour finaliser votre inscription, réglez les frais de participation, soit ' + amt + ', de l’une des façons ci-dessous, puis indiquez la référence du paiement. Votre badge apparaîtra sur cette page dès la validation.'; },
      confirmTextOpts: function (amt, by) { return 'Frais de participation : ' + amt + ', à régler de l’une des façons indiquées. Indiquez ensuite la référence du paiement sur cette page' + (by ? ' ; votre place vous est réservée jusqu’au ' + by : '') + '.'; },
      payWays: function (n) { return n === 2 ? 'Deux façons de régler' : n === 3 ? 'Trois façons de régler' : 'Comment régler'; }, mBank: 'Virement bancaire', mOffice: 'Paiement au bureau d’un partenaire', refAny: 'Référence (n° de transaction ou de reçu)',
      reservedText: function (amt, m, num) { return 'Votre place et vos ateliers sont réservés à votre nom. Pour finaliser votre inscription, réglez les frais de participation (' + amt + ') par ' + m + ' au ' + num + ', puis indiquez ci-dessous la référence de la transaction. Votre badge apparaîtra sur cette page dès la validation.'; },
      paySend: 'Envoyer la référence', payHere: 'Finaliser mon inscription', keepLink: 'Gardez ce lien : il vous permet de finaliser votre inscription et de retrouver votre badge.', keepResa: 'Garder ma réservation dans WhatsApp',
      noSession: 'Pas d’atelier à cette session', session: 'Session', pickSessions: function (n) { return 'Choisissez ' + n + ' ateliers, dans ' + n + ' sessions différentes.'; },
      badCombo: 'Cette combinaison de sessions n’est pas possible. Choisissez une autre session.', yourGroup: 'Votre parcours', interviews: 'Vos créneaux entreprises', workshops: 'Vos ateliers', bonus: 'En plus',
      keepWa: 'Garder mon billet dans WhatsApp', waKeep: function (t) { return 'Mon billet — ' + t + ' :'; },
      htg: ' HTG'
    },
    en: {
      loading: 'Loading…', noEvents: 'No events on sale right now.', noEventsOrg: 'Registration for the next edition opens soon.', buy: 'Buy a ticket',
      seatsLeft: function (n) { return n > 0 ? n + ' seat' + (n > 1 ? 's' : '') + ' left' : 'Sold out'; },
      chooseType: 'Ticket type', qty: 'Number of tickets', total: 'Total to pay',
      payTitle: 'How to pay', payStep1: function (amt, m, num) { return 'Send ' + amt + ' via ' + m + ' to ' + num + '.'; },
      payStep2: 'Note the transaction number you receive by SMS.', payStep3: 'Fill in the form below. We check your payment and send your tickets on WhatsApp.',
      name: 'Full name', phone: 'WhatsApp number', previewTitle: 'Private preview', previewText: 'This event is not published yet. You see the page as the public will; form submission is disabled.', previewSubmit: 'Preview: the form is complete, but nothing was sent.', free: 'Free entry', register: 'Register', freeNote: 'Free entry: your ticket is created right away.', choose: '— Choose —', sendFree: 'Get my ticket', email: 'Email (optional, to receive your confirmation)', emailReq: 'Email (you will receive the confirmation of your request)',
      cEvent: function (o) { return 'I agree that ' + o + ' may use my information to manage my attendance at this event, and that BiZ Insider may contact me about other events and opportunities.'; },
      photoPick: 'Choose a photo', photoWorking: 'Preparing the photo…', photoReady: function (kb) { return 'Photo ready (' + kb + ' KB after resizing).'; },
      photoBad: 'This image cannot be read. Choose a JPG or PNG photo.', photoAdded: 'Photo added ✓', photoUpload: 'The photo could not be sent. Check your connection and try again.',
      organizer: 'Organized by ', withdraw: 'Stop BiZ Insider from contacting me', withdrawn: 'Done: BiZ Insider will no longer contact you.', method: 'Payment sent with', ref: 'Transaction number', proof: 'Payment screenshot (optional)',
      submit: 'Send my order', sending: 'Sending…', notFound: 'Event not found.', back: '← All events',
      errGeneric: 'Something went wrong. Try again or message us on WhatsApp.', soldOut: 'Sold out',
      orderPending: 'Order received — payment being checked',
      orderPendingText: 'We are checking your payment. Your tickets will appear on this page and be sent to you on WhatsApp. Keep this link.',
      orderPaid: 'Payment confirmed — here are your tickets', orderFree: 'Registration confirmed — here is your ticket', orderRejected: 'Order declined', reason: 'Reason: ',
      contact: 'Message BiZ on WhatsApp', refresh: 'Refresh', openTicket: 'Open ticket', orderNotFound: 'Order not found.',
      ticketUsed: 'Ticket already used on ', ticketValid: 'Valid ticket — show this QR code at the door', ticketNotFound: 'Ticket not found.', ticketRevoked: 'This badge has been cancelled and no longer grants entry. Its holder will find the new badge in their booking space.',
      holder: 'Holder', type: 'Type', date: 'Date', venue: 'Venue', code: 'Code', amount: 'Amount',
      waOrder: function (o) { return 'Hello BiZ Insider, I just ordered ' + o + '. Please check my payment.'; },
      /* Registrations by application (e.g. volunteers) */
      onApplication: 'By application', sendApply: 'Send my application',
      applyNote: 'Your application will be reviewed by the team. You will get the answer on WhatsApp.',
      applyPending: 'Application received — under review',
      applyPendingText: 'The team is reviewing your application. If it is accepted, your badge will appear on this page and be sent to you on WhatsApp. Keep this link.',
      applyAccepted: 'Application accepted — here is your badge', applyRejected: 'Application not selected',
      waApply: function (o) { return 'Hello BiZ Insider, I just sent my application: ' + o + '.'; },
      pickEvent: 'First choose an event in the registration section.',
      closedNow: 'Not open to the public yet',
      keepHint: 'Keep this link or take a screenshot of the QR code: you will be asked for it at the entrance.',
      laterLine: function (p, n) { return 'Participation fee: ' + p + (n ? ', to be settled within ' + n + '\u00a0h of booking' : '') + '.'; },
      congrats: function (n) { return 'Congratulations ' + n + '!'; }, booked: function (e) { return 'Your place at ' + e + ' is booked.'; },
      toConfirm: 'Last step: confirm your participation', confirmText: function (amt, m, num, by) { return 'Participation fee: ' + amt + ', by ' + m + ' to ' + num + '. Then enter the transaction reference on this page' + (by ? '; your place is held until ' + by : '') + '.'; },
      paidNow: 'Finalise my registration', close: 'Close',
      payWithin: function (n) { return 'You have ' + n + ' hours to pay; after that, the booking is cancelled.'; }, payBy: 'Place held until ',
      draftAlmost: 'Booking almost done', draftOngoing: 'Booking in progress',
      draftTitle: function (n) { return n ? n + ', finish your booking in 1 minute' : 'Finish your booking in 1 minute'; },
      draftText: function (t, n) { return 'Your details for “' + t + '” are kept on this device. ' + (n <= 1 ? 'Only the confirmation is left.' : n + ' steps left.'); },
      draftResume: 'Resume my booking', draftRestart: 'Start over',
      next: 'Continue', back2: '← Back', edit: 'Edit my details', recapTitle: 'Check before sending',
      stepOf: function (i, n) { return 'Step ' + i + ' of ' + n; }, steps: { you: 'Your details', profile: 'Your profile', sessions: 'Your workshops', confirm: 'Confirmation' },
      pickUpTo: function (m) { return 'Choose up to ' + m + ' answers'; }, chosen: function (n, m) { return n + ' of ' + m + ' chosen'; },
      pickAtLeast: 'Choose at least one answer.',
      missingOne: 'One piece of information is missing:', missingMany: 'Some information is missing:', whyEmail: 'invalid email address', whyPhone: 'invalid number', whyShort: 'too short', whyInvalid: 'invalid answer',
      dmy: ['Day', 'Month', 'Year'], months: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'], badDate: 'this date does not exist', already: 'You have already applied with this number. No need to send a new application: the team is reviewing it and will reply on WhatsApp.', checking: 'Checking…', sameChoice: 'choose a different role from your 1st choice', diffHelp: 'Choose a role different from your 1st choice.', diffTaken: ' (already your 1st choice)', diffReset: function (v) { return '“' + v + '” is already your 1st choice: pick another role here.'; },
      ticketing: 'Ticketing', pitchTitle: 'Organising an event?', pitchText: 'Ticketing, registration and ticket scanning with BiZ Insider.', pitchLink: 'Discover →', poweredShort: 'Powered by',
      download: 'Download my ticket', downloading: 'Preparing the image…', ticketOf: 'Ticket', poweredBy: 'Ticketing by BiZ Insider',
      reserve: 'Book my place', laterNote: 'Book now, pay later: your place and workshops are held. Your booking is confirmed as soon as your payment is verified.',
      reservedTitle: 'Your place is booked — last step: confirm your participation',
      reservedTextOpts: function (amt) { return 'Your place and workshops are booked in your name. To finalise your registration, settle the participation fee of ' + amt + ' in one of the ways below, then enter the payment reference. Your badge will appear on this page once validated.'; },
      confirmTextOpts: function (amt, by) { return 'Participation fee: ' + amt + ', to be paid in one of the ways shown. Then enter the payment reference on this page' + (by ? '; your place is held until ' + by : '') + '.'; },
      payWays: function (n) { return n === 2 ? 'Two ways to pay' : n === 3 ? 'Three ways to pay' : 'How to pay'; }, mBank: 'Bank transfer', mOffice: 'Payment at a partner’s office', refAny: 'Reference (transaction or receipt number)',
      reservedText: function (amt, m, num) { return 'Your place and workshops are booked in your name. To finalise your registration, settle the participation fee (' + amt + ') by ' + m + ' to ' + num + ', then enter the transaction reference below. Your badge will appear on this page once validated.'; },
      paySend: 'Send the reference', payHere: 'Finalise my registration', keepLink: 'Keep this link: it lets you finalise your registration and find your badge.', keepResa: 'Keep my booking in WhatsApp',
      noSession: 'No workshop in this session', session: 'Session', pickSessions: function (n) { return 'Choose ' + n + ' workshops, in ' + n + ' different sessions.'; },
      badCombo: 'This combination of sessions is not possible. Choose another session.', yourGroup: 'Your schedule', interviews: 'Your company time slots', workshops: 'Your workshops', bonus: 'Also',
      keepWa: 'Keep my ticket in WhatsApp', waKeep: function (t) { return 'My ticket — ' + t + ':'; },
      htg: ' HTG'
    }
  }[EN ? 'en' : 'fr'];

  /* ---------- utilitaires ---------- */
  function $(sel, el) { return (el || document).querySelector(sel); }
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
  /* Date de naissance : trois listes (jour, mois, année) → AAAA-MM-JJ, ou '' si incomplète ou impossible (31 février) */
  function isoDate(y, m, d) {
    y = Number(y); m = Number(m); d = Number(d); if (!y || !m || !d) return '';
    var t = new Date(y, m - 1, d);
    return t.getFullYear() === y && t.getMonth() === m - 1 && t.getDate() === d ? y + '-' + ('0' + m).slice(-2) + '-' + ('0' + d).slice(-2) : '';
  }
  function showDate(v) { var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v || ''); return m ? Number(m[3]) + ' ' + L.months[Number(m[2]) - 1] + ' ' + m[1] : (v || ''); }
  function usd(n) { return EN ? 'US$' + n : new Intl.NumberFormat('fr-FR').format(n) + '\u00a0$ US'; }
  /* Prix affiché : en dollars américains quand le type en a un (le montant en gourdes reste visible, en petit) */
  function priceNode(usdAmt, htg) {
    return usdAmt ? h('span', { class: 'px' }, [usd(usdAmt), h('small', { class: 'px-htg', text: money(htg) })]) : document.createTextNode(money(htg));
  }
  function priceText(usdAmt, htg) { return usdAmt ? usd(usdAmt) + ' (' + money(htg) + ')' : money(htg); }
  function money(n) { return n === 0 ? L.free : new Intl.NumberFormat(EN ? 'en-US' : 'fr-FR').format(n) + L.htg; }
  function when(d) {
    return new Intl.DateTimeFormat(EN ? 'en-US' : 'fr-FR', { dateStyle: 'full', timeStyle: 'short', timeZone: 'America/Port-au-Prince' }).format(new Date(d));
  }
  /* Date d'un événement : sur plusieurs jours, on donne les dates (sans heure) ; sinon la date et l'heure */
  function whenEvent(ev) {
    var tz = 'America/Port-au-Prince';
    var a = new Date(ev.starts_at), b = ev.ends_at ? new Date(ev.ends_at) : null;
    var day = new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit' });
    if (!b || day.format(a) === day.format(b)) return when(ev.starts_at);
    var f = new Intl.DateTimeFormat(EN ? 'en-US' : 'fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: tz });
    try { if (f.formatRange) return f.formatRange(a, b); } catch (_) { /* navigateur ancien : on écrit les deux dates */ }
    return f.format(a) + ' – ' + f.format(b);
  }
  function isOpen(t) { return t.is_open !== false; }
  /* Réduit une photo (n'importe quelle taille) à 1200 px de côté au plus, en JPEG : envoi léger, même sur mobile */
  function shrinkPhoto(file) {
    return new Promise(function (resolve, reject) {
      var img = new Image(), src = URL.createObjectURL(file);
      img.onload = function () {
        var max = 1200, w = img.naturalWidth, hh = img.naturalHeight, k = Math.min(1, max / Math.max(w, hh));
        var c = document.createElement('canvas'); c.width = Math.round(w * k); c.height = Math.round(hh * k);
        var x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(src);
        c.toBlob(function (b) { b ? resolve(b) : reject(new Error('photo')); }, 'image/jpeg', 0.82);
      };
      img.onerror = function () { URL.revokeObjectURL(src); reject(new Error('photo')); };
      img.src = src;
    });
  }   // inscriptions ouvertes au public pour ce type
  function param(n) { return new URLSearchParams(location.search).get(n); }
  function url(path) { return new URL(ROOT + path, location.href).href; }
  function waLink(phone, text) { return 'https://wa.me/' + phone + '?text=' + encodeURIComponent(text); }
  function normPhone(p) { var d = String(p || '').replace(/\D/g, ''); if (d.length === 8) d = '509' + d; return d; }
  function qr(text, size) {
    var q = window.qrcode(0, 'M'); q.addData(text); q.make();
    var wrap = h('div', { class: 'qr', role: 'img', 'aria-label': 'QR code' });
    wrap.innerHTML = q.createSvgTag({ cellSize: Math.max(2, Math.floor(size / (q.getModuleCount() + 8))), margin: 4, scalable: true });
    return wrap;
  }
  function hm(d) { return new Intl.DateTimeFormat(EN ? 'en-US' : 'fr-FR', { hour: '2-digit', minute: '2-digit', timeZone: 'America/Port-au-Prince' }).format(new Date(d)).replace(':', 'h'); }
  /* Ateliers choisis et parcours (groupe, entrevues) d'une inscription : bloc affiché sur la commande et le billet */
  function sessionsBlock(sessions, group) {
    if (!sessions || !sessions.length) return null;
    return h('div', { class: 'tk-sessions' }, [
      h('h2', { text: L.workshops }),
      h('ul', null, sessions.map(function (x) { return h('li', null, [h('b', { text: hm(x.starts_at) + ' – ' + hm(x.ends_at) }), h('span', { text: x.title + (x.room ? ' · ' + x.room : '') })]); })),
      group ? h('h2', { text: L.interviews + (group.label ? ' · ' + group.label : '') }) : null,
      group ? h('ul', null, (group.interviews || []).map(function (x) { return h('li', null, [h('span', { text: x })]); })) : null,
      group && group.bonus ? h('p', { class: 'note', text: L.bonus + ' : ' + group.bonus }) : null
    ].filter(Boolean));
  }
  function msg(el, text, kind) { el.replaceChildren(h('p', { class: 'note ' + (kind || ''), text: text })); }
  function errText(e) { var m = (e && (e.message || e.error_description)) || ''; if (/DEJA_POSTULE/.test(m)) return L.already; return /places|Quantité|introuvable|invalide|Consentement|seats/i.test(m) ? m : L.errGeneric; }

  /* ---------- Liste + achat ---------- */
  var shopSeq = 0;   // numéro du formulaire dans la page (une page client peut en contenir plusieurs)

  async function pageShop() {
    /* Page client en marque blanche : chaque bloc [data-reg="clé,clé"] reçoit le formulaire de ses types d'inscription.
       Le premier bloc porte aussi la liste des événements, le bandeau d'aperçu et la présentation de l'événement. */
    var mounts = INLINE ? Array.prototype.slice.call(document.querySelectorAll('[data-reg]')) : [];
    var app = mounts[0] || $('#app');
    var all = mounts.length ? mounts : [app];
    function say(text, kind, soon) {
      all.forEach(function (m) { msg(m, (soon && m.getAttribute('data-soon')) || text, kind); });
    }
    say(L.loading);
    var slug = param('e') || body.getAttribute('data-event');   // page d'un organisateur : l'événement choisi par la page
    var q = sb.from('events').select('id, slug, title, description, venue, starts_at, ends_at, payment_number, payment_methods, questions, organizations(slug, name, logo_url, brand_color, accent_color), ticket_types(id, key, name, description, price_htg, sort, questions, requires_approval, is_open, session_pick, session_rules, pay_later, price_usd, pay_hours, access_starts_at, access_ends_at, email_required)').eq('is_published', true).order('starts_at');
    var orgSlug = body.getAttribute('data-org');
    var preview = param('preview');
    /* Liste publique de la billetterie BiZ : seulement les événements qui acceptent d'y figurer */
    if (!slug && !orgSlug) q = q.eq('is_listed', true);
    var res;
    if (slug && preview) {
      var pr = await sb.rpc('event_preview', { p_slug: slug, p_token: preview });
      res = { error: pr.error, data: pr.data ? [pr.data] : [] };
    } else res = slug ? await q.eq('slug', slug) : await q;
    if (res.error) return say(L.errGeneric, 'err');
    var listed = !slug;
    if (listed) {
      if (orgSlug) res.data = res.data.filter(function (ev) { return ev.organizations && ev.organizations.slug === orgSlug; });
      /* Un événement dont aucune inscription n'est ouverte n'est pas encore proposé */
      res.data = res.data.filter(function (ev) { return ev.ticket_types.some(isOpen); });
      if (!res.data.length) return say(orgSlug ? L.noEventsOrg : L.noEvents, '', true);
      /* Page d'un client avec un seul événement ouvert : les formulaires s'affichent directement */
      if (!(INLINE && res.data.length === 1)) {
        app.replaceChildren(h('div', { class: 'ev-list' }, res.data.map(function (ev) {
          var min = Math.min.apply(null, ev.ticket_types.filter(isOpen).map(function (t) { return t.price_htg; }));
          var qs = '?e=' + encodeURIComponent(ev.slug);
          return h('article', { class: 'ev-card' }, [
            h('span', { class: 'eyebrow', text: whenEvent(ev) }),
            h('h2', { text: ev.title }), h('p', { class: 'lead', text: ev.venue || '' }),
            h('p', { class: 'ev-price', text: min === 0 ? L.free : (EN ? 'From ' : 'À partir de ') + money(min) }),
            h('a', { class: 'btn btn-gold', href: INLINE ? location.pathname + qs + '#inscription' : url((EN ? 'en/tickets/' : 'billetterie/') + qs), text: min === 0 ? L.register : L.buy })
          ]);
        })));
        all.slice(1).forEach(function (m) { msg(m, L.pickEvent); });
        return;
      }
    }
    var ev = res.data[0];
    /* Sur la page d'un client, on n'affiche que ses propres événements */
    if (ev && orgSlug && !(ev.organizations && ev.organizations.slug === orgSlug)) ev = null;
    if (!ev) return say(L.notFound, 'err');
    if (!INLINE) document.title = ev.title + ' — BiZ Insider';
    var left = {};
    if (preview) ev.ticket_types.forEach(function (t) { left[t.id] = t.seats_left; });
    else { var av = await sb.rpc('event_availability', { p_slug: ev.slug }); (av.data || []).forEach(function (r) { left[r.ticket_type_id] = r.seats_left; }); }
    /* L'aperçu privé montre tous les types ; le public ne voit que ceux dont les inscriptions sont ouvertes */
    var types = ev.ticket_types.filter(function (t) { return preview || isOpen(t); }).sort(function (a, b) { return a.sort - b.sort; });
    var ctx = { ev: ev, left: left, preview: preview, listed: listed };
    if (!mounts.length) return types.length ? renderShop(app, types, ctx, true) : msg(app, L.noEventsOrg);
    mounts.forEach(function (m, i) {
      var keys = m.getAttribute('data-reg').split(',').map(function (k) { return k.trim(); });
      var sub = types.filter(function (t) { return keys.indexOf(t.key) >= 0; });
      if (!sub.length) return msg(m, m.getAttribute('data-soon') || L.noEventsOrg);
      renderShop(m, sub, ctx, i === 0);
    });
    setTimeout(draftPrompt, 1500);
  }

  /* Affiche dans `app` le formulaire d'inscription pour les types donnés d'un événement.
     `header` : montre aussi le bandeau d'aperçu (ou le lien de retour) et la présentation de l'événement. */
  /* Réservations commencées sur cet appareil : une petite fenêtre propose de reprendre (une fois par visite) */
  var DRAFTS = [];
  function draftPrompt() {
    if (!DRAFTS.length) return;
    try { if (sessionStorage.getItem('biz-draft-shown')) return; sessionStorage.setItem('biz-draft-shown', '1'); } catch (e) {}
    var d = DRAFTS.sort(function (a, b) { return a.left - b.left; })[0];
    var first = String(d.draft.name || '').split(/\s+/)[0];
    var done = Math.round(100 * Math.min(d.draft.step || 0, (d.draft.steps || 4) - 1) / (d.draft.steps || 4));
    var box = h('aside', { class: 'draft-pop', role: 'dialog', 'aria-labelledby': 'dp-h' });
    function close() { box.classList.remove('in'); setTimeout(function () { box.remove(); }, 300); }
    box.append(
      h('button', { class: 'dp-x', type: 'button', 'aria-label': L.close, text: '×', onclick: close }),
      h('p', { class: 'dp-ey', text: d.left <= 1 ? L.draftAlmost : L.draftOngoing }),
      h('h2', { id: 'dp-h', text: L.draftTitle(first) }),
      h('p', { class: 'dp-t', text: L.draftText(d.title, d.left) }),
      h('div', { class: 'dp-bar', 'aria-hidden': 'true' }, [h('i', { style: 'width:' + Math.max(done, 12) + '%' })]),
      h('div', { class: 'dp-actions' }, [
        h('button', { class: 'btn btn-gold', type: 'button', text: L.draftResume, onclick: function () { close(); d.resume(); } }),
        h('button', { class: 'linkbtn dark', type: 'button', text: L.draftRestart, onclick: function () { close(); d.clear(); } })
      ])
    );
    document.body.append(box);
    requestAnimationFrame(function () { box.classList.add('in'); });
  }

  function renderShop(app, types, ctx, header) {
    var ev = ctx.ev, left = ctx.left, preview = ctx.preview;
    var rname = 'tt' + (++shopSeq);                 // un groupe de boutons radio par formulaire
    var one = INLINE && types.length === 1;         // une seule possibilité : pas de choix à afficher
    var methods = ev.payment_methods.split(/\s*,\s*/);
    var org = (ev.organizations && ev.organizations.name) || 'BiZ Insider';
    var byId = {}; types.forEach(function (t) { byId[t.id] = t; });

    var totalEl = h('b', { class: 'total' });
    var step1 = h('li');
    var qty = h('select', { name: 'qty' }, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(function (n) { return h('option', { value: n, text: String(n) }); }));
    var chooseLabel = CHOOSE || L.chooseType;
    var typeBox = h('div', { class: 'tt-list' + (one ? ' tt-one' : ''), role: one ? null : 'radiogroup', 'aria-label': one ? null : chooseLabel }, types.map(function (t, i) {
      var n = left[t.id] || 0;
      var review = !!t.requires_approval;
      return h('label', { class: 'tt' + (n <= 0 ? ' tt-out' : '') }, [
        h('input', { type: 'radio', name: rname, value: t.id, 'data-key': t.key || null, checked: i === 0 && n > 0, disabled: n <= 0, hidden: one }),
        h('span', { class: 'tt-main' }, [h('b', { text: t.name }), h('small', { text: t.description || '' })]),
        h('span', { class: 'tt-side' }, [
          review && t.price_htg === 0 ? h('b', { text: L.onApplication }) : t.pay_later ? null : h('b', null, [priceNode(t.price_usd, t.price_htg)]),
          h('small', { text: [review && n > 0 ? '' : L.seatsLeft(n), preview && !isOpen(t) ? L.closedNow : ''].filter(Boolean).join(' · ') })
        ])
      ]);
    }));
    if (!$('input:checked', typeBox)) { var first = $('input:not([disabled])', typeBox); if (first) first.checked = true; }
    function current() { var sel = $('input:checked', typeBox); return sel ? byId[sel.value] : null; }
    function isFree() { var t = current(); return !!t && t.price_htg === 0; }
    function needsReview() { var t = current(); return !!t && !!t.requires_approval; }
    function payLater() { var t = current(); return !!t && !!t.pay_later && t.price_htg > 0 && !t.requires_approval; }
    function submitLabel() { return needsReview() ? L.sendApply : (isFree() ? L.sendFree : (payLater() ? L.reserve : L.submit)); }

    var status = h('div', { 'aria-live': 'polite' });
    var qBox = h('div', { class: 'q-grid' }), qShown = null, photos = {};
    var SOCIALS = [['Instagram', 'ig', '@votre.nom'], ['Facebook', 'fb', 'Nom du profil ou lien'], ['TikTok', 'tt', '@votre.nom'], ['LinkedIn', 'li', 'Nom du profil ou lien']];
    function currentQuestions() { var t = current(); return (t && t.questions) || ev.questions || []; }
    function renderQuestions() {
      var list = currentQuestions();
      if (list === qShown) return;
      qShown = list;
      qBox.replaceChildren.apply(qBox, list.map(function (qq) {
        /* form_required : obligatoire dans le formulaire, sans que le serveur refuse l'envoi d'une page ouverte avant l'ajout de la question */
        var name = 'q_' + qq.id, req = !!(qq.required || qq.form_required), input, lbl = qq.label + (req ? '' : (EN ? ' (optional)' : ' (facultatif)'));
        var opts = qq.options || [];
        if (qq.type === 'multi') {
          var max = qq.max || 3, counter = h('small', { class: 'q-count', text: L.pickUpTo(max) });
          var box = h('div', { class: 'chips' }, opts.map(function (o) { return h('label', { class: 'chip' }, [h('input', { type: 'checkbox', name: name, value: o }), h('span', { text: o })]); }));
          box.addEventListener('change', function () {
            var all = box.querySelectorAll('input'), n = box.querySelectorAll('input:checked').length;
            Array.prototype.forEach.call(all, function (i) { i.disabled = !i.checked && n >= max; });
            counter.textContent = n ? L.chosen(n, max) : L.pickUpTo(max);
            fs.classList.remove('q-bad');
          });
          var fs = h('fieldset', { class: 'q-field q-wide', 'data-multi': qq.id, 'data-req': req ? '1' : null }, [h('legend', { text: lbl }), counter, box]);
          return fs;
        }
        if (qq.type === 'select' && opts.length <= 6) {
          return h('fieldset', { class: 'q-field q-wide' }, [h('legend', { text: lbl }), h('div', { class: 'chips' }, opts.map(function (o) {
            return h('label', { class: 'chip' }, [h('input', { type: 'radio', name: name, value: o, required: req }), h('span', { text: o })]);
          }))]);
        }
        if (qq.type === 'photo') {
          /* Photo : toute taille acceptée, réduite dans le navigateur (1200 px, JPEG) avant l'envoi */
          var pv = h('img', { class: 'q-photo-pv', alt: '', hidden: true }), pst = h('small', { class: 'q-photo-st' });
          var fin = h('input', { type: 'file', name: name, accept: 'image/*', required: req, onchange: async function () {
            var file = fin.files[0]; photos[qq.id] = null; pv.hidden = true; pst.textContent = '';
            if (!file) return;
            pst.textContent = L.photoWorking;
            try {
              var blob = await shrinkPhoto(file);
              photos[qq.id] = blob; pv.src = URL.createObjectURL(blob); pv.hidden = false;
              pst.textContent = L.photoReady(Math.max(1, Math.round(blob.size / 1024)));
            } catch (e) { fin.value = ''; pst.textContent = L.photoBad; }
          } });
          return h('div', { class: 'q-field q-wide q-photo', 'data-q': qq.id }, [h('span', { class: 'q-lbl', text: lbl }), qq.help ? h('small', { class: 'q-help', text: qq.help }) : null,
            h('div', { class: 'q-photo-row' }, [pv, h('label', { class: 'q-photo-btn' }, [h('span', { text: L.photoPick }), fin])]), pst]);
        }
        if (qq.type === 'socials') {
          return h('fieldset', { class: 'q-field q-wide q-socials', 'data-q': qq.id }, [h('legend', { text: lbl })].concat(SOCIALS.map(function (sn) {
            return h('label', null, [sn[0], h('input', { name: name + '_' + sn[1], maxlength: 120, placeholder: sn[2], autocomplete: 'off' })]);
          })));
        }
        if (qq.type === 'birth') {
          /* Date de naissance : jour, mois, année dans trois listes (plus simple qu'un calendrier sur téléphone) */
          var yNow = new Date().getFullYear(), bOpts = [[], L.months.map(function (mn, j) { return [j + 1, mn]; }), []], bi;
          for (bi = 1; bi <= 31; bi++) bOpts[0].push([bi, String(bi)]);
          for (bi = yNow - 10; bi >= yNow - 85; bi--) bOpts[2].push([bi, String(bi)]);
          var bSel = ['d', 'm', 'y'].map(function (k, n) {
            return h('select', { name: name + '_' + k, required: req, 'aria-label': qq.label + ' : ' + L.dmy[n].toLowerCase() },
              [h('option', { value: '', text: L.dmy[n] })].concat(bOpts[n].map(function (o) { return h('option', { value: String(o[0]), text: o[1] }); })));
          });
          var bBox = h('fieldset', { class: 'q-field q-wide q-birth', 'data-q': qq.id }, [h('legend', { text: lbl }), h('div', { class: 'q-birth-row' }, bSel)]);
          bBox.addEventListener('change', function () {
            var full = bSel.every(function (x) { return x.value; });
            bSel[0].setCustomValidity(full && !isoDate(bSel[2].value, bSel[1].value, bSel[0].value) ? L.badDate : '');
          });
          return bBox;
        }
        if (qq.type === 'select') input = h('select', { name: name, required: req }, [h('option', { value: '', text: L.choose })].concat((qq.options || []).map(function (o) { return h('option', { value: o, text: o }); })));
        else if (qq.type === 'textarea') input = h('textarea', { name: name, required: req, maxlength: 600, rows: 4 });
        else input = h('input', { name: name, required: req, maxlength: 200 });
        /* Liste dont un choix est long : toute la largeur, pour que le choix retenu se lise en entier */
        var wideSel = qq.type === 'select' && opts.some(function (o) { return String(o).length > 24; });
        return h('label', { class: qq.type === 'textarea' || wideSel ? 'q-wide' : null, 'data-q': qq.id }, [lbl, qq.differs_from ? h('small', { class: 'q-help q-diff', text: L.diffHelp }) : null, input]);
      }));
      qBox.hidden = !list.length;
      applyShowIf();
    }
    /* Question affichée seulement selon une autre réponse (ex. « Sur quel événement ? » si « Oui ») */
    function applyShowIf() {
      currentQuestions().forEach(function (qq) {
        if (!qq.show_if) return;
        var box = qBox.querySelector('[data-q="' + qq.id + '"]'); if (!box) return;
        var src = form.querySelector('[name="q_' + qq.show_if.id + '"]:checked') || form.elements['q_' + qq.show_if.id];
        var on = !!src && String(src.value || '') === qq.show_if.eq;
        box.hidden = !on;
        Array.prototype.forEach.call(box.querySelectorAll('input, select, textarea'), function (el) { el.required = on && !!qq.show_if_required; });
      });
    }
    qBox.addEventListener('change', applyShowIf);
    /* 2e choix (ex. poste) : doit être différent du 1er, sauf « Peu importe » */
    function checkDiffers() {
      currentQuestions().forEach(function (qq) {
        if (!qq.differs_from) return;
        var a = form.elements['q_' + qq.id], b = form.elements['q_' + qq.differs_from]; if (!a || !b || !a.options) return;
        var note = a.parentNode.querySelector('.q-diff');
        /* le 1er choix est grisé dans la 2e liste */
        Array.prototype.forEach.call(a.options, function (o) {
          if (!o.value) return;
          var taken = o.value === b.value; o.disabled = taken; o.textContent = o.value + (taken ? L.diffTaken : '');
        });
        if (a.value && a.value === b.value) {
          a.value = '';
          if (note) { note.textContent = L.diffReset(b.value); note.classList.add('warn'); }
        } else if (note && a.value) { note.textContent = L.diffHelp; note.classList.remove('warn'); }
        a.setCustomValidity(a.value && a.value === b.value ? L.sameChoice : '');
      });
    }
    qBox.addEventListener('change', checkDiffers);
    /* Dès qu'un champ signalé est rempli, il redevient normal */
    function clearBad(e) { var b = e.target.closest && e.target.closest('.q-bad'); if (b && (!e.target.checkValidity || e.target.checkValidity())) b.classList.remove('q-bad'); }
    /* Ateliers à choisir (ex. 2 ateliers dans 2 sessions différentes) : une liste par session, avec les places restantes */
    var sBox = h('div', { class: 'sess', hidden: true }), sShown = null, sessCache = null, sInfo = h('div', { class: 'sess-info', 'aria-live': 'polite' });
    async function loadSessions() {
      if (sessCache) return sessCache;
      var rs = await sb.from('event_sessions').select('id, slot, title, subtitle, room, starts_at, ends_at, capacity, sort').eq('event_id', ev.id).order('sort');
      var list = rs.data || [], lf = {};
      if (!preview) { var av = await sb.rpc('event_session_availability', { p_slug: ev.slug }); (av.data || []).forEach(function (x) { lf[x.session_id] = x.seats_left; }); }
      list.forEach(function (x) { x.left = preview ? x.capacity : (lf[x.id] || 0); });
      return (sessCache = list);
    }
    function chosenSessions() { return Array.prototype.map.call(sBox.querySelectorAll('input[type=radio]:checked'), function (i) { return i.value; }).filter(Boolean); }
    function groupFor(t) {
      var slots = Array.prototype.map.call(sBox.querySelectorAll('input[type=radio]:checked'), function (i) { return i.value ? Number(i.getAttribute('data-slot')) : null; })
        .filter(function (x) { return x !== null; }).sort(function (a, b) { return a - b; });
      var groups = (t.session_rules && t.session_rules.groups) || [];
      return { slots: slots, group: groups.filter(function (g) { return g.slots.slice().sort(function (a, b) { return a - b; }).join() === slots.join(); })[0] || null, hasRules: groups.length > 0 };
    }
    function updateSessInfo() {
      var t = current(); if (!t || !t.session_pick) return;
      var g = groupFor(t), n = t.session_pick, kids;
      if (g.slots.length !== n) kids = [h('p', { class: 'note', text: L.pickSessions(n) })];
      else if (g.hasRules && !g.group) kids = [h('p', { class: 'note err', text: L.badCombo })];
      else kids = g.group ? [h('b', { text: L.yourGroup + (g.group.label ? ' · ' + g.group.label : '') }),
        h('ul', null, (g.group.interviews || []).map(function (x) { return h('li', { text: x }); })),
        g.group.bonus ? h('p', { text: g.group.bonus }) : null].filter(Boolean) : [];
      sInfo.replaceChildren.apply(sInfo, kids);
    }
    async function renderSessions() {
      var t = current(), n = t ? t.session_pick || 0 : 0;
      if (t === sShown) return; sShown = t;
      if (!n) { sBox.hidden = true; sBox.replaceChildren(); return; }
      var list = await loadSessions(), slots = {};
      list.forEach(function (x) { (slots[x.slot] = slots[x.slot] || []).push(x); });
      var rules = t.session_rules || {};
      sBox.replaceChildren.apply(sBox, [
        h('h4', { class: 'sess-h', text: rules.title || L.workshops }),
        rules.help ? h('p', { class: 'sess-help', text: rules.help }) : null
      ].filter(Boolean).concat(Object.keys(slots).sort(function (a, b) { return a - b; }).map(function (k) {
        var xs = slots[k], name = rname + '_s' + k;
        return h('fieldset', { class: 'sess-slot' }, [
          h('legend', { text: L.session + ' ' + k + ' · ' + hm(xs[0].starts_at) + ' – ' + hm(xs[0].ends_at) }),
          h('label', { class: 'sess-opt sess-none' }, [h('input', { type: 'radio', name: name, value: '', 'data-slot': k, checked: true }), h('span', { text: L.noSession })])
        ].concat(xs.map(function (x) {
          return h('label', { class: 'sess-opt' + (x.left <= 0 ? ' tt-out' : '') }, [
            h('input', { type: 'radio', name: name, value: x.id, 'data-slot': k, disabled: x.left <= 0 }),
            h('span', null, [h('b', { text: x.title }), x.subtitle ? h('em', { class: 'sess-sub', text: x.subtitle }) : null, h('small', { text: (x.room ? x.room + ' · ' : '') + L.seatsLeft(x.left) })].filter(Boolean))
          ]);
        })));
      })).concat([sInfo]));
      sBox.hidden = false;
      applyDraftSessions();
      updateSessInfo();
    }
    sBox.addEventListener('change', updateSessInfo);
    function answers() {
      var a = {};
      currentQuestions().forEach(function (qq) {
        var box = qBox.querySelector('[data-q="' + qq.id + '"]');
        if (box && box.hidden) return;
        if (qq.type === 'photo') { if (photos[qq.id]) a[qq.id] = 'photo'; return; }
        if (qq.type === 'birth') {
          var bd = isoDate((form.elements['q_' + qq.id + '_y'] || {}).value, (form.elements['q_' + qq.id + '_m'] || {}).value, (form.elements['q_' + qq.id + '_d'] || {}).value);
          if (bd) a[qq.id] = bd; return;
        }
        var v = qq.type === 'multi'
          ? Array.prototype.map.call(form.querySelectorAll('input[name="q_' + qq.id + '"]:checked'), function (i) { return i.value; }).join(' · ')
          : qq.type === 'socials'
            ? SOCIALS.map(function (sn) { var x = String((form.elements['q_' + qq.id + '_' + sn[1]] || {}).value || '').trim(); return x ? sn[0] + ' : ' + x : ''; }).filter(Boolean).join(' · ')
            : String((form.elements['q_' + qq.id] || {}).value || '').trim();
        if (v) a[qq.id] = v;
      });
      return a;
    }

    var payRow = h('div', { class: 'row' }, [
      h('label', null, [L.method, h('select', { name: 'method' }, methods.map(function (m) { return h('option', { value: m, text: m }); }))]),
      h('label', null, [L.ref, h('input', { name: 'ref', required: true, maxlength: 80 })])
    ]);
    var proofRow = h('label', null, [L.proof, h('input', { name: 'proof', type: 'file', accept: 'image/*' })]);
    var submitBtn = h('button', { class: 'btn btn-gold', type: 'submit', text: L.submit });
    var laterNote = h('p', { class: 'later-line', hidden: true });
    /* Formulaire en étapes (pages clients) : Vous → Profil → Ateliers → Confirmation, avec barre de progression */
    var recap = h('div', { class: 'wz-recap', hidden: true });
    var emailLbl = document.createTextNode(L.email);
    var steps = [
      h('div', { class: 'wz-step', 'data-k': 'you' }, [
        h('div', { class: 'row' }, [
          h('label', null, [L.name, h('input', { name: 'name', required: true, autocomplete: 'name', minlength: 2, maxlength: 120 })]),
          h('label', null, [L.phone, h('input', { name: 'phone', type: 'tel', inputmode: 'tel', required: true, autocomplete: 'tel', placeholder: '+509 ____ ____', minlength: 8, maxlength: 20 })])
        ]),
        h('label', null, [emailLbl, h('input', { name: 'email', type: 'email', inputmode: 'email', autocomplete: 'email', maxlength: 160 })])
      ]),
      h('div', { class: 'wz-step', 'data-k': 'profile' }, [qBox]),
      h('div', { class: 'wz-step', 'data-k': 'sessions' }, [sBox]),
      h('div', { class: 'wz-step', 'data-k': 'confirm' }, [recap, payRow, proofRow,
        /* Un seul consentement : l'événement et les nouvelles de BiZ Insider (retirable ensuite depuis l'espace réservation) */
        h('label', { class: 'consent' }, [h('input', { type: 'checkbox', name: 'cEvent', required: true }), h('span', { text: L.cEvent(org) })]),
        laterNote, submitBtn, status])
    ];
    var wzBar = h('i'), wzLabel = h('p', { class: 'wz-label', 'aria-live': 'polite' });
    var wzHead = h('div', { class: 'wz-head', hidden: true }, [h('div', { class: 'wz-bar', 'aria-hidden': 'true' }, [wzBar]), wzLabel]);
    var wzErr = h('div', { class: 'wz-err', 'aria-live': 'assertive' });
    var backBtn = h('button', { class: 'btn btn-ghost-dark wz-back', type: 'button', text: L.back2 });
    var nextBtn = h('button', { class: 'btn btn-gold wz-next', type: 'button', text: L.next });
    var wzNav = h('div', { class: 'wz-nav', hidden: true }, [backBtn, nextBtn]);
    var form = h('form', { class: 'buy-form', novalidate: true }, [wzHead].concat(steps).concat([wzErr, wzNav]));
    form.addEventListener('input', clearBad); form.addEventListener('change', clearBad);
    var wz = { on: false, i: 0, list: steps };
    function activeSteps() {
      var t = current(), qs = currentQuestions();
      return steps.filter(function (st) {
        var k = st.getAttribute('data-k');
        return k === 'you' || k === 'confirm' || (k === 'profile' && qs.length) || (k === 'sessions' && t && t.session_pick);
      });
    }
    function wzRefresh() {
      wz.list = activeSteps();
      wz.on = INLINE && wz.list.length > 2;
      if (wz.i >= wz.list.length) wz.i = 0;
      wzShow(wz.i, false);
    }
    function wzShow(i, scroll) {
      wz.i = i; wzErr.replaceChildren();
      if (scroll) queueSave();
      steps.forEach(function (st) { st.hidden = wz.on ? st !== wz.list[i] : wz.list.indexOf(st) < 0; });
      wzHead.hidden = !wz.on; wzNav.hidden = !wz.on;
      if (!wz.on) { recap.hidden = true; return; }
      var last = i === wz.list.length - 1;
      backBtn.hidden = i === 0; nextBtn.hidden = last;
      wzNav.classList.toggle('last', last);
      wzBar.style.width = Math.round(100 * (i + 1) / wz.list.length) + '%';
      wzLabel.textContent = L.stepOf(i + 1, wz.list.length) + ' · ' + L.steps[wz.list[i].getAttribute('data-k')];
      if (last) fillRecap();
      recap.hidden = !last;
      if (scroll) {
        var top = form.getBoundingClientRect().top + scrollY - 96;
        if (top < scrollY) scrollTo({ top: top, behavior: 'smooth' });
        var f = wz.list[i].querySelector('input:not([type=hidden]):not([disabled]), select, textarea');
        if (f && i > 0 && matchMedia('(min-width: 700px)').matches) f.focus({ preventScroll: true });
      }
    }
    /* Nom lisible d'un champ, pour dire précisément ce qui manque */
    function fieldBox(el) {
      var lab = el.closest('label');
      if (lab && !lab.classList.contains('chip') && !lab.classList.contains('q-photo-btn')) return lab;
      return el.closest('[data-q], .q-field, fieldset') || lab || el;
    }
    function fieldName(el) {
      var box = fieldBox(el);
      var t = box.querySelector(':scope > legend, :scope > .q-lbl');
      var txt = t ? t.textContent : (box.tagName === 'LABEL' && box.firstChild && box.firstChild.nodeType === 3 ? box.firstChild.textContent : (el.name || ''));
      return txt.replace(/\s*\([^)]*\)\s*$/, '').replace(/\s*[?:]\s*$/, '').trim();
    }
    function stepValid(st) {
      Array.prototype.forEach.call(st.querySelectorAll('.q-bad'), function (x) { x.classList.remove('q-bad'); });
      var issues = [], seen = {}, firstBox = null;
      function add(box, name, why) {
        if (!name || seen[name]) return; seen[name] = 1;
        box.classList.add('q-bad'); if (!firstBox) firstBox = box;
        issues.push(why ? name + ' (' + why + ')' : name);
      }
      Array.prototype.forEach.call(st.querySelectorAll('input, select, textarea'), function (el) {
        if (el.disabled || el.closest('[hidden]') || el.checkValidity()) return;
        var v = el.validity, why = '';
        if (!v.valueMissing) why = v.customError ? el.validationMessage : el.type === 'email' ? L.whyEmail : el.type === 'tel' || el.name === 'phone' ? L.whyPhone : v.tooShort ? L.whyShort : L.whyInvalid;
        add(fieldBox(el), fieldName(el), why);
      });
      Array.prototype.forEach.call(st.querySelectorAll('[data-multi][data-req]'), function (fs) { if (!fs.querySelector('input:checked')) add(fs, fieldName(fs.querySelector('input'))); });
      if (issues.length) {
        msg(wzErr, (issues.length > 1 ? L.missingMany : L.missingOne) + ' ' + issues.join(' · '), 'err');
        firstBox.scrollIntoView({ block: 'center', behavior: 'smooth' });
        var f1 = firstBox.querySelector('input:not([type=hidden]), select, textarea'); if (f1 && f1.type !== 'radio' && f1.type !== 'checkbox' && f1.type !== 'file') setTimeout(function () { f1.focus({ preventScroll: true }); }, 350);
        return false;
      }
      wzErr.replaceChildren();
      if (st.getAttribute('data-k') === 'sessions') {
        var t = current(), g = groupFor(t);
        if (g.slots.length !== t.session_pick) { msg(wzErr, L.pickSessions(t.session_pick), 'err'); return false; }
        if (g.hasRules && !g.group) { msg(wzErr, L.badCombo, 'err'); return false; }
      }
      return true;
    }
    function fillRecap() {
      var t = current(), a = answers(), rows = [[L.name, form.name.value], [L.phone, form.phone.value]];
      if (form.email.value) rows.push([L.email.replace(/\s*\(.*\)$/, ''), form.email.value]);
      currentQuestions().forEach(function (qq) { if (a[qq.id]) rows.push([qq.label.replace(/\s*\?$/, ''), qq.type === 'photo' ? L.photoAdded : qq.type === 'birth' ? showDate(a[qq.id]) : a[qq.id], qq.type === 'multi']); });
      var kids = [h('h4', { text: L.recapTitle }), h('dl', null, rows.map(function (r) {
        var multi = r[2], vals = multi ? r[1].split(' · ') : null;
        return h('div', { class: multi || r[1].length > 34 || r[0].length > 38 ? 'wide' : null }, [h('dt', { text: r[0] }),
          multi ? h('dd', { class: 'tags' }, vals.map(function (v) { return h('span', { text: v }); })) : h('dd', { text: r[1] })]);
      }))];
      if (t && t.session_pick) {
        var chosen = Array.prototype.map.call(sBox.querySelectorAll('input[type=radio]:checked'), function (i) {
          var x = i.value && (sessCache || []).filter(function (y) { return y.id === i.value; })[0];
          return x ? h('li', null, [h('b', { text: hm(x.starts_at) }), x.title + (x.room ? ' · ' + x.room : '')]) : null;
        }).filter(Boolean);
        var g = groupFor(t);
        kids.push(h('div', { class: 'rc-sess' }, [h('p', { class: 'rc-h', text: L.workshops }), h('ul', null, chosen)]));
        if (g.group) kids.push(h('div', { class: 'rc-sess' }, [h('p', { class: 'rc-h', text: L.interviews + (g.group.label ? ' · ' + g.group.label : '') }),
          h('ul', null, (g.group.interviews || []).map(function (x) { return h('li', { text: x }); }))]));
      }
      kids.push(h('button', { class: 'linkbtn dark', type: 'button', text: L.edit, onclick: function () { wzShow(0, true); } }));
      recap.replaceChildren.apply(recap, kids);
    }
    /* ---- Brouillon : ce qui est saisi est gardé dans ce navigateur (14 jours) pour reprendre plus tard ---- */
    var draftKey = 'biz-draft:' + ev.id + ':' + types.map(function (x) { return x.key || x.id; }).join(','), draft = null, draftSessions = null;
    function readDraft() {
      try { var d = JSON.parse(localStorage.getItem(draftKey) || 'null'); return d && Date.now() - d.at < 14 * 864e5 ? d : null; } catch (e) { return null; }
    }
    function saveDraft() {
      if (preview) return;
      var a = answers(), data = { at: Date.now(), type: (current() || {}).id, step: wz.i, steps: wz.list.length, name: form.name.value.trim(), phone: form.phone.value.trim(),
        email: form.email.value.trim(), answers: a, sessions: chosenSessions() };
      if (!data.name && !data.phone && !Object.keys(a).length) return clearDraft();
      try { localStorage.setItem(draftKey, JSON.stringify(data)); } catch (e) {}
    }
    function clearDraft() { try { localStorage.removeItem(draftKey); } catch (e) {} }
    var saveTimer = null;
    function queueSave() { clearTimeout(saveTimer); saveTimer = setTimeout(saveDraft, 400); }
    function applyDraftSessions() {
      if (!draftSessions) return;
      draftSessions.forEach(function (id) { var i = sBox.querySelector('input[value="' + id + '"]'); if (i && !i.disabled) i.checked = true; });
      draftSessions = null;
    }
    function fillFromDraft(d) {
      if (d.type) { var r = typeBox.querySelector('input[value="' + d.type + '"]'); if (r && !r.disabled) { r.checked = true; update(); } }
      form.name.value = d.name || ''; form.phone.value = d.phone || ''; form.email.value = d.email || '';
      currentQuestions().forEach(function (qq) {
        var v = (d.answers || {})[qq.id]; if (!v || qq.type === 'photo') return;
        if (qq.type === 'socials') { SOCIALS.forEach(function (sn) { var m = v.split(' · ').filter(function (x) { return x.indexOf(sn[0] + ' : ') === 0; })[0]; var el = form.elements['q_' + qq.id + '_' + sn[1]]; if (el && m) el.value = m.slice(sn[0].length + 3); }); return; }
        if (qq.type === 'birth') {
          var bp = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v); if (!bp) return;
          [['y', bp[1]], ['m', String(Number(bp[2]))], ['d', String(Number(bp[3]))]].forEach(function (x) { var el = form.elements['q_' + qq.id + '_' + x[0]]; if (el) el.value = x[1]; });
          return;
        }
        var els = form.querySelectorAll('[name="q_' + qq.id + '"]');
        if (qq.type === 'multi') {
          var vals = v.split(' · ');
          Array.prototype.forEach.call(els, function (i) { i.checked = vals.indexOf(i.value) >= 0; });
          var box = els[0] && els[0].closest('.chips'); if (box) box.dispatchEvent(new Event('change'));
        } else if (els.length && els[0].type === 'radio') Array.prototype.forEach.call(els, function (i) { i.checked = i.value === v; });
        else if (els[0]) els[0].value = v;
      });
      draftSessions = d.sessions || [];
      if (sBox.querySelector('.sess-slot')) { applyDraftSessions(); updateSessInfo(); }
    }
    function initDraft() {
      draft = readDraft();
      form.addEventListener('input', queueSave); form.addEventListener('change', queueSave);
      if (!draft) return;
      fillFromDraft(draft); applyShowIf(); checkDiffers();
      var left = Math.max(1, (draft.steps || wz.list.length) - (draft.step || 0));
      DRAFTS.push({ draft: draft, left: left, title: ev.title.split(/\s+[—–-]\s+/)[0], resume: function () {
        app.scrollIntoView({ block: 'start', behavior: 'smooth' });
        setTimeout(function () { scrollBy(0, -90); wzShow(Math.min(draft.step || 0, wz.list.length - 1), false); }, 450);
      }, clear: function () {
        clearDraft(); form.reset(); draftSessions = null;
        Array.prototype.forEach.call(form.querySelectorAll('.chips input'), function (i) { i.disabled = false; });
        Array.prototype.forEach.call(sBox.querySelectorAll('.sess-none input'), function (i) { i.checked = true; });
        updateSessInfo(); wzShow(0, false);
      } });
    }
    /* Étape 1 : si ce numéro a déjà postulé (types « une candidature par personne »), on le dit tout de suite */
    async function alreadyApplied() {
      var t = current(); if (!t || preview || wz.list[wz.i].getAttribute('data-k') !== 'you') return false;
      var r = await sb.rpc('already_applied', { p_ticket_type: t.id, p_phone: form.phone.value });
      if (r.error || !r.data) return false;
      msg(wzErr, L.already, 'warn'); fieldBox(form.phone).classList.add('q-bad'); wzErr.scrollIntoView({ block: 'center', behavior: 'smooth' }); return true;
    }
    nextBtn.addEventListener('click', async function () {
      if (!stepValid(wz.list[wz.i])) return;
      nextBtn.disabled = true; var old = nextBtn.textContent; nextBtn.textContent = L.checking;
      var dup = await alreadyApplied().catch(function () { return false; });
      nextBtn.disabled = false; nextBtn.textContent = old;
      if (!dup) wzShow(wz.i + 1, true);
    });
    backBtn.addEventListener('click', function () { wzShow(wz.i - 1, true); });
    form.addEventListener('submit', async function (e) {
      e.preventDefault();
      /* Touche Entrée au milieu des étapes : on passe à l'étape suivante */
      if (wz.on && wz.i < wz.list.length - 1) { nextBtn.click(); return; }
      if (!wz.on) { var bad = Array.prototype.filter.call(form.querySelectorAll('input, select, textarea'), function (el) { return !el.disabled && !el.closest('[hidden]') && !el.checkValidity(); })[0]; if (bad) { bad.reportValidity(); return; } }
      if (!stepValid(wz.list[wz.i])) return;
      if (preview) { msg(status, L.previewSubmit, 'warn'); status.scrollIntoView({ block: 'center' }); return; }
      submitBtn.disabled = true; submitBtn.textContent = L.sending;
      try {
        var t = current(); if (!t) throw new Error(L.soldOut);
        var sessions = [];
        if (t.session_pick) {
          var g = groupFor(t);
          if (g.slots.length !== t.session_pick) throw new Error(L.pickSessions(t.session_pick));
          if (g.hasRules && !g.group) throw new Error(L.badCombo);
          sessions = chosenSessions();
        }
        var free = isFree(), later = payLater();
        var proofPath = null, file = free || later ? null : form.proof.files[0];
        if (file) {
          if (file.size > 5 * 1024 * 1024) throw new Error('Image > 5 Mo');
          var ext = (file.name.split('.').pop() || 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 5) || 'jpg';
          proofPath = crypto.randomUUID() + '/preuve.' + ext;
          var up = await sb.storage.from('proofs').upload(proofPath, file, { contentType: file.type || 'image/jpeg' });
          if (up.error) throw up.error;
        }
        var ans = answers();
        for (var pk in photos) {
          if (!photos[pk] || !ans[pk]) continue;
          var ppath = ev.id + '/' + crypto.randomUUID() + '.jpg';
          var pu = await sb.storage.from('photos').upload(ppath, photos[pk], { contentType: 'image/jpeg' });
          if (pu.error) throw new Error(L.photoUpload);
          ans[pk] = ppath;
        }
        var r = await sb.rpc('create_order', {
          p_ticket_type: t.id, p_quantity: Number(qty.value), p_name: form.name.value, p_phone: form.phone.value,
          p_method: free || later ? null : form.method.value, p_ref: free || later ? null : form.ref.value, p_proof_path: free || later ? null : proofPath,
          p_email: form.email.value || null, p_consent_event: form.cEvent.checked, p_consent_biz: form.cEvent.checked, p_answers: ans, p_sessions: sessions
        });
        if (r.error) throw r.error;
        clearDraft();
        location.href = url((EN ? 'en/tickets/order/' : 'billetterie/commande/') + '?t=' + r.data + (later ? '&new=1' : ''));
      } catch (err) {
        msg(status, errText(err), 'err'); submitBtn.disabled = false; submitBtn.textContent = submitLabel();
      }
    });

    var payBox = h('div', { class: 'pay' }, [h(INLINE ? 'h4' : 'h3', { text: L.payTitle }), h('ol', null, [step1, h('li', { text: L.payStep2 }), h('li', { text: L.payStep3 })])]);
    var freeNote = h('p', { class: 'pay free', text: L.freeNote, hidden: true });
    var applyNote = h('p', { class: 'pay apply', text: L.applyNote, hidden: true });
    var totalLine = h('p', { class: 'total-line' }, [L.total + ' : ', totalEl]);
    var qtyLabel = h('label', { class: 'qty' }, [L.qty, qty]);
    function update() {
      renderQuestions(); renderSessions(); wzRefresh();
      var free = isFree(), review = needsReview(), t = current();
      if (SINGLE || review) qty.value = '1';              // une inscription = une personne, un stand ou une candidature
      qtyLabel.hidden = SINGLE || review;
      var later = payLater();
      /* E-mail obligatoire si le type le demande (la confirmation part par e-mail) */
      var eReq = !!(current() || {}).email_required; form.email.required = eReq; emailLbl.nodeValue = eReq ? L.emailReq : L.email;
      payBox.hidden = free || later; payRow.hidden = free || later; proofRow.hidden = free || later; form.ref.required = !free && !later;
      laterNote.hidden = !later;
      freeNote.hidden = !(free && !review); applyNote.hidden = !review;
      totalLine.hidden = (free && (SINGLE || review)) || later;
      submitBtn.textContent = submitLabel();
      var amt = t ? t.price_htg * Number(qty.value) : 0, amtUsd = t && t.price_usd ? t.price_usd * Number(qty.value) : 0;
      totalEl.replaceChildren(priceNode(amtUsd, amt));
      step1.textContent = L.payStep1(priceText(amtUsd, amt), methods.join(' / '), ev.payment_number);
      laterNote.textContent = L.laterLine(priceText(amtUsd, amt), t && t.pay_hours);
    }
    typeBox.addEventListener('change', update); qty.addEventListener('change', update);

    var lg = ev.organizations && ev.organizations.logo_url;
    var top = null, info;
    /* Un seul type de billet valable pour une seule journée : on montre cette journée plutôt que toutes les dates de l'événement */
    var dayType = one && types[0].access_starts_at ? types[0] : null;
    var evWhen = dayType ? { starts_at: dayType.access_starts_at, ends_at: dayType.access_ends_at || dayType.access_starts_at } : ev;
    if (header && !COMPACT) {
      /* En haut : bandeau d'aperçu, ou lien de retour vers la liste (inutile quand le formulaire est intégré à la page) */
      top = preview
        ? h('div', { class: 'preview-bar', role: 'status' }, [h('b', { text: L.previewTitle }), h('span', { text: L.previewText })])
        : (INLINE && ctx.listed ? null : h('a', { class: 'dark-link back', href: INLINE ? location.pathname + '#inscription' : './', text: L.back }));
      info = h('div', { class: 'shop-info' }, [
        h('span', { class: 'eyebrow', text: whenEvent(evWhen) }),
        h(INLINE ? 'h3' : 'h1', { class: 'ev-title', text: ev.title }),
        h('p', { class: 'lead', text: ev.venue || '' }),
        h('p', { class: 'organizer' }, [lg ? h('img', { src: url(lg), alt: '', width: 40, height: 40 }) : null, L.organizer + org]),
        ev.description && !dayType ? h('p', { text: ev.description }) : null
      ]);
    } else {
      /* Autres sections de la page (ou page d'organisateur) : un simple rappel de la date et du lieu */
      if (header && preview) top = h('div', { class: 'preview-bar', role: 'status' }, [h('b', { text: L.previewTitle }), h('span', { text: L.previewText })]);
      info = h('p', { class: 'shop-when', text: whenEvent(evWhen) + (ev.venue ? ' · ' + ev.venue : '') });
    }
    var shop = h('div', { class: 'shop' }, [
      info,
      h('div', { class: 'shop-buy' }, [
        one ? null : h(INLINE ? 'h3' : 'h2', { class: 'shop-h', text: chooseLabel }),
        typeBox, qtyLabel, totalLine, payBox, freeNote, applyNote, form
      ])
    ]);
    /* replaceChildren écrirait « null » pour un élément absent : on ne lui passe que des éléments */
    app.replaceChildren.apply(app, [top, shop].filter(Boolean));
    update();
    initDraft();
  }

  /* ---------- Suivi de commande ---------- */
  async function pageOrder() {
    try { await pageOrderInner(); } finally { document.documentElement.classList.remove('esp-wait'); }
  }
  async function pageOrderInner() {
    var app = $('#app'); msg(app, L.loading);
    var t = param('t');
    if (!t && SPACE) return accessView(app);
    var r = t ? await sb.rpc('get_order', { p_token: t }) : { data: null };
    var o = r.data;
    if (!o) return msg(app, L.orderNotFound, 'err');
    if (SPACE && o.org && o.org.main && o.org.slug) return reservationSpace(app, o, t);
    var label = o.quantity + ' × ' + o.ticket_type + ' — ' + o.event.title;
    var review = !!o.requires_approval;   // inscription sur candidature (ex. bénévole) : pas de paiement, une réponse de l'équipe
    var wa = review ? L.waApply(o.ticket_type + ' — ' + o.event.title) : L.waOrder(label);
    var unpaid = o.status === 'pending' && !review && o.amount_htg > 0 && !o.payment_sent;   // réservation : paiement pas encore envoyé
    var heading = o.status === 'paid' ? (review ? L.applyAccepted : (o.amount_htg === 0 ? L.orderFree : L.orderPaid))
      : o.status === 'rejected' ? (review ? L.applyRejected : L.orderRejected)
      : unpaid ? L.reservedTitle : (review ? L.applyPending : L.orderPending);
    var kids = [
      h('span', { class: 'eyebrow', text: o.event.title }),
      h('h1', { class: 'ev-title', text: heading }),
      h('dl', { class: 'meta' }, [
        h('div', null, [h('dt', { text: L.holder }), h('dd', { text: o.buyer_name })]),
        h('div', null, [h('dt', { text: L.type }), h('dd', { text: o.quantity + ' × ' + o.ticket_type })]),
        review && o.amount_htg === 0 ? null : h('div', null, [h('dt', { text: L.amount }), h('dd', null, [priceNode(o.amount_usd, o.amount_htg)])]),
        h('div', null, [h('dt', { text: L.date }), h('dd', { text: whenEvent(o.event) })])
      ])
    ];
    if (o.status !== 'rejected') { var sbk = sessionsBlock(o.sessions, o.group); if (sbk) kids.push(sbk); }
    if (unpaid) {
      var methods = String((o.pay && o.pay.methods) || 'MonCash, NatCash').split(/\s*,\s*/);
      var opts = (o.pay && o.pay.options) || null;
      /* Choix du moyen de paiement selon les options de l'événement (mobile, virement, bureau) */
      var choices = opts ? [].concat.apply([], opts.map(function (op) {
        return op.kind === 'bank' ? [['Virement', L.mBank]] : op.kind === 'office' ? [['Bureau', L.mOffice]] : methods.map(function (m) { return [m, m]; });
      })) : methods.map(function (m) { return [m, m]; });
      var optBox = opts ? h('div', { class: 'pay-opts' }, [h('p', { class: 'pay-opts-h', text: L.payWays(opts.length) })].concat(opts.map(function (op, i) {
        return h('div', { class: 'pay-opt' }, [h('span', { class: 'n', text: String(i + 1) }), h('div', null, [h('b', { text: op.title })].concat((op.lines || []).map(function (l) { return h('span', { text: l }); })))]);
      }))) : null;
      var pst = h('div', { 'aria-live': 'polite' });
      var pbtn = h('button', { class: 'btn btn-gold', type: 'submit', text: L.paySend });
      var pf = h('form', { class: 'buy-form pay-later' }, [
        h('h2', { class: 'shop-h', text: L.payHere }),
        h('div', { class: 'row' }, [
          h('label', null, [L.method, h('select', { name: 'method' }, choices.map(function (m) { return h('option', { value: m[0], text: m[1] }); }))]),
          h('label', null, [opts ? L.refAny : L.ref, h('input', { name: 'ref', required: true, maxlength: 80 })])
        ]),
        h('label', null, [L.proof, h('input', { name: 'proof', type: 'file', accept: 'image/*' })]),
        pbtn, pst
      ]);
      pf.addEventListener('submit', async function (e) {
        e.preventDefault(); pbtn.disabled = true; pbtn.textContent = L.sending;
        try {
          var path = null, file = pf.proof.files[0];
          if (file) {
            if (file.size > 5 * 1024 * 1024) throw new Error('Image > 5 Mo');
            var ext = (file.name.split('.').pop() || 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 5) || 'jpg';
            path = crypto.randomUUID() + '/preuve.' + ext;
            var up = await sb.storage.from('proofs').upload(path, file, { contentType: file.type || 'image/jpeg' });
            if (up.error) throw up.error;
          }
          var x = await sb.rpc('submit_payment', { p_token: t, p_method: pf.method.value, p_ref: pf.ref.value, p_proof_path: path });
          if (x.error) throw x.error;
          location.reload();
        } catch (err) { msg(pst, errText(err), 'err'); pbtn.disabled = false; pbtn.textContent = L.paySend; }
      });
      kids.push(h('p', { class: 'lead', text: opts ? L.reservedTextOpts(priceText(o.amount_usd, o.amount_htg)) : L.reservedText(priceText(o.amount_usd, o.amount_htg), methods.join(' / '), (o.pay && o.pay.number) || '') }));
      if (optBox) kids.push(optBox);
      /* Juste après la réservation : une fenêtre de félicitations qui rappelle comment confirmer */
      if (param('new') && window.HTMLDialogElement) {
        history.replaceState(null, '', location.pathname + '?t=' + encodeURIComponent(t));
        var dlg = h('dialog', { class: 'congrats', 'aria-labelledby': 'cg-h' });
        var closeDlg = function () { dlg.close(); dlg.remove(); };
        dlg.append.apply(dlg, [
          h('p', { class: 'cg-icon', 'aria-hidden': 'true', text: '🎉' }),
          h('h2', { id: 'cg-h', tabindex: '-1', text: L.congrats(String(o.buyer_name || '').trim().split(/\s+/)[0]) }),
          h('p', { class: 'lead', text: L.booked(o.event.title) }),
          sessionsBlock(o.sessions, o.group),
          h('div', { class: 'cg-pay' }, [h('b', { text: L.toConfirm }),
            h('p', { text: opts ? L.confirmTextOpts(priceText(o.amount_usd, o.amount_htg), o.pay_by ? when(o.pay_by) : '') : L.confirmText(priceText(o.amount_usd, o.amount_htg), methods.join(' / '), (o.pay && o.pay.number) || '', o.pay_by ? when(o.pay_by) : '') })]),
          h('div', { class: 'actions' }, [
            h('button', { class: 'btn btn-gold', type: 'button', text: L.paidNow, onclick: function () { closeDlg(); pf.scrollIntoView({ block: 'center' }); pf.ref.focus(); } }),
            h('a', { class: 'btn btn-wa', href: 'https://wa.me/?text=' + encodeURIComponent(L.waKeep(o.event.title) + '\n' + location.href + BIZ_SIGN), target: '_blank', rel: 'noopener', text: L.keepResa }),
            h('button', { class: 'linkbtn dark', type: 'button', text: L.close, onclick: closeDlg })
          ]),
          h('p', { class: 'cg-biz' }, [h('img', { src: url('assets/favicon.svg'), alt: '', width: 16, height: 16 }), L.poweredShort + ' ', h('b', { text: 'BiZ Insider' })])
        ].filter(Boolean));
        dlg.addEventListener('cancel', function () { dlg.remove(); });
        setTimeout(function () { document.body.append(dlg); dlg.showModal(); $('#cg-h', dlg).focus(); dlg.scrollTop = 0; }, 0);
      }
      if (o.pay_by) kids.push(h('p', { class: 'pay-by', text: L.payBy + when(o.pay_by) }));
      kids.push(pf);
      kids.push(h('p', { class: 'note', text: L.keepLink }));
      kids.push(h('div', { class: 'actions' }, [
        h('a', { class: 'btn btn-wa', href: 'https://wa.me/?text=' + encodeURIComponent(L.waKeep(o.event.title) + '\n' + location.href + BIZ_SIGN), target: '_blank', rel: 'noopener', text: L.keepResa }),
        h('a', { class: 'btn btn-navy', href: waLink(BIZ_WHATSAPP, wa + '\n' + location.href), target: '_blank', rel: 'noopener', text: L.contact })
      ]));
    } else if (o.status === 'pending') {
      kids.push(h('p', { class: 'lead', text: review ? L.applyPendingText : L.orderPendingText }));
      kids.push(h('div', { class: 'actions' }, [
        h('a', { class: 'btn btn-gold', href: waLink(BIZ_WHATSAPP, wa + '\n' + location.href), target: '_blank', rel: 'noopener', text: L.contact }),
        h('button', { class: 'btn btn-navy', type: 'button', onclick: function () { location.reload(); }, text: L.refresh })
      ]));
    } else if (o.status === 'rejected') {
      if (o.reject_reason) kids.push(h('p', { class: 'lead', text: L.reason + o.reject_reason }));
      kids.push(h('a', { class: 'btn btn-gold', href: waLink(BIZ_WHATSAPP, wa), target: '_blank', rel: 'noopener', text: L.contact }));
    } else {
      kids.push(h('div', { class: 'tk-grid' }, o.tickets.map(function (code) {
        var link = url((EN ? 'en/ticket/' : 'billet/') + '?c=' + code);
        return h('a', { class: 'tk-mini', href: link }, [qr(link, 160), h('b', { text: code }), h('span', { text: L.openTicket + ' →' })]);
      })));
      /* Le billet doit rester retrouvable jusqu'au jour J : un bouton l'envoie dans une conversation WhatsApp au choix (soi-même, par exemple) */
      kids.push(h('p', { class: 'lead', text: L.keepHint }));
      kids.push(h('div', { class: 'actions' }, [
        h('a', { class: 'btn btn-wa', href: 'https://wa.me/?text=' + encodeURIComponent(L.waKeep(o.event.title) + '\n' + location.href + BIZ_SIGN), target: '_blank', rel: 'noopener', text: L.keepWa })
      ]));
    }
    if (o.consent_biz) {
      var wd = h('button', { class: 'linkbtn dark', type: 'button', text: L.withdraw, onclick: async function () {
        var r2 = await sb.rpc('withdraw_consent', { p_token: t });
        if (!r2.error) wd.replaceWith(h('p', { class: 'note', text: L.withdrawn }));
      } });
      kids.push(wd);
    }
    app.replaceChildren(h('div', { class: 'panel' }, kids));
  }

  /* ---------- Espace réservation (aux couleurs de l'organisateur) ---------- */
  var SPACE = {
    fr: {
      accessTitle: 'Mon espace réservation', accessLead: 'Entrez le numéro WhatsApp utilisé pour réserver et votre code d’accès à 6 chiffres. Vous le trouverez dans le courriel de réservation et sur votre espace.',
      pin: 'Code d’accès (6 chiffres)', open: 'Ouvrir mon espace', several: 'Plusieurs réservations correspondent : choisissez-en une.',
      lostPin: 'Code oublié ? Contactez l’organisateur : il peut vous le redonner après vérification.',
      hello: function (n) { return 'Bonjour ' + n; }, spaceOf: 'Votre espace réservation',
      steps: ['Place réservée', 'Paiement en vérification', 'Participation confirmée'], stepsApply: ['Candidature envoyée', 'En cours d’examen', 'Badge prêt'],
      s1Title: 'Votre place est réservée', s1Lead: 'Il ne reste qu’une étape : confirmer votre participation. Votre place et vos ateliers sont gardés à votre nom jusqu’à la date limite.',
      heldUntil: 'Place réservée jusqu’au ', left: 'Temps restant', units: ['j', 'h', 'min', 's'], expired: 'Le délai de confirmation est passé.',
      includes: 'Votre participation comprend', fee: 'Frais de participation', ways: function (n) { return n === 2 ? 'Deux façons de régler' : n === 3 ? 'Trois façons de régler' : 'Comment régler'; },
      formTitle: 'Confirmer mon paiement', formLead: 'Après avoir réglé, indiquez ici la référence de votre paiement. L’équipe la vérifie et valide votre participation.',
      how: 'Comment avez-vous réglé ?', send: 'Envoyer ma confirmation de paiement',
      refLabel: { MonCash: 'ID de la transaction (reçu par SMS)', NatCash: 'ID de la transaction (reçu par SMS)', Virement: 'Référence du virement ou n° de la fiche de dépôt', Bureau: 'Code du reçu remis au point de paiement' },
      proofLabel: { MonCash: 'Capture d’écran du paiement (facultatif)', NatCash: 'Capture d’écran du paiement (facultatif)', Virement: 'Photo de la fiche de dépôt (recommandée)', Bureau: 'Photo du reçu (facultatif)' },
      s2Title: 'Paiement envoyé — en attente de confirmation', s2Lead: 'Merci ! L’équipe vérifie votre paiement et y travaille. Dès la validation, votre badge apparaîtra ici et vous sera envoyé par courriel.',
      sentRef: 'Paiement indiqué', sentOn: 'envoyé le ', wrongRef: 'Une erreur dans la référence ? Écrivez à l’organisateur.',
      s3Title: 'Votre participation est confirmée', s3Lead: 'Bienvenue ! Votre badge nominatif est prêt. Présentez son QR code à l’accueil.',
      openBadge: 'Ouvrir et télécharger mon badge',
      warnTitle: 'Gardez votre badge pour vous', warnText: 'Ne le partagez pas et ne publiez pas de photo du QR code sur les réseaux sociaux. Chaque code ne peut être scanné qu’une seule fois : si quelqu’un l’utilise avant vous, votre entrée sera refusée.',
      appTitle: 'Candidature envoyée', appLead: 'L’équipe examine votre candidature et vous répondra très bientôt, par courriel et sur cette page.',
      rejTitle: 'Réservation non valide', expTitle: 'Votre réservation a expiré', rejAgain: 'Réserver à nouveau',
      program: 'Votre programme', code: 'Votre code d’accès', codeLead: function (p) { return 'Avec votre numéro WhatsApp (' + p + '), ce code vous permet de revenir dans votre espace à tout moment.'; },
      ptTitle: 'Payer en espèces à un point de paiement', ptLead: 'Choisissez le point où vous allez payer. Sur place, l’agent vous retrouve dans sa liste et valide votre paiement : votre badge apparaît ici aussitôt.',
      ptChoose: 'Je vais payer ici', ptHours: 'Horaires : ', ptChosen: 'Votre paiement au guichet',
      ptGo: function (l, m) { return 'Rendez-vous à ' + l + ' avec ' + m + '. Au guichet, donnez votre nom et montrez ce code :'; },
      ptCode: 'Code à montrer au guichet', ptAfter: 'Dès que l’agent valide, votre participation est confirmée : votre badge apparaît sur cette page et vous recevez un numéro de reçu. Ne donnez votre argent qu’au guichet du point choisi.',
      ptWatch: 'Cette page se met à jour toute seule.', ptChange: 'Choisir un autre point', ptCancel: 'Je paierai autrement',
      ptLocked: 'Trop de codes erronés au guichet : contactez l’organisateur.', ptPaidAt: 'Payé au guichet · reçu ',
      keep: 'Garder le lien dans WhatsApp', help: 'Besoin d’aide ?', helpText: function (o) { return 'Contactez ' + o + ' :'; }, poweredBy: 'Billetterie BiZ Insider'
    },
    en: {
      accessTitle: 'My booking space', accessLead: 'Enter the WhatsApp number used to book and your 6-digit access code. You will find it in the booking email and in your space.',
      pin: 'Access code (6 digits)', open: 'Open my space', several: 'Several bookings match: choose one.',
      lostPin: 'Forgot your code? Contact the organiser: they can give it back to you after checking.',
      hello: function (n) { return 'Hello ' + n; }, spaceOf: 'Your booking space',
      steps: ['Place booked', 'Payment being checked', 'Participation confirmed'], stepsApply: ['Application sent', 'Under review', 'Badge ready'],
      s1Title: 'Your place is booked', s1Lead: 'Only one step left: confirm your participation. Your place and workshops are held in your name until the deadline.',
      heldUntil: 'Place held until ', left: 'Time left', units: ['d', 'h', 'min', 's'], expired: 'The confirmation deadline has passed.',
      includes: 'Your participation includes', fee: 'Participation fee', ways: function (n) { return n === 2 ? 'Two ways to pay' : n === 3 ? 'Three ways to pay' : 'How to pay'; },
      formTitle: 'Confirm my payment', formLead: 'Once you have paid, enter your payment reference here. The team checks it and validates your participation.',
      how: 'How did you pay?', send: 'Send my payment confirmation',
      refLabel: { MonCash: 'Transaction ID (received by SMS)', NatCash: 'Transaction ID (received by SMS)', Virement: 'Transfer reference or deposit slip number', Bureau: 'Receipt code given at the payment point' },
      proofLabel: { MonCash: 'Payment screenshot (optional)', NatCash: 'Payment screenshot (optional)', Virement: 'Photo of the deposit slip (recommended)', Bureau: 'Photo of the receipt (optional)' },
      s2Title: 'Payment sent — awaiting confirmation', s2Lead: 'Thank you! The team is checking your payment. Once validated, your badge will appear here and be sent to you by email.',
      sentRef: 'Payment entered', sentOn: 'sent on ', wrongRef: 'A mistake in the reference? Write to the organiser.',
      s3Title: 'Your participation is confirmed', s3Lead: 'Welcome! Your personal badge is ready. Show its QR code at the entrance.',
      openBadge: 'Open and download my badge',
      warnTitle: 'Keep your badge to yourself', warnText: 'Do not share it or post a photo of the QR code on social media. Each code can only be scanned once: if someone uses it before you, your entry will be refused.',
      appTitle: 'Application sent', appLead: 'The team is reviewing your application and will answer soon, by email and on this page.',
      rejTitle: 'Booking not valid', expTitle: 'Your booking has expired', rejAgain: 'Book again',
      program: 'Your schedule', code: 'Your access code', codeLead: function (p) { return 'With your WhatsApp number (' + p + '), this code lets you come back to your space at any time.'; },
      ptTitle: 'Pay in cash at a payment point', ptLead: 'Choose where you will pay. On site, the agent finds you in their list and validates your payment: your badge appears here right away.',
      ptChoose: 'I will pay here', ptHours: 'Opening hours: ', ptChosen: 'Your payment at the counter',
      ptGo: function (l, m) { return 'Go to ' + l + ' with ' + m + '. At the counter, give your name and show this code:'; },
      ptCode: 'Code to show at the counter', ptAfter: 'As soon as the agent validates, your participation is confirmed: your badge appears on this page and you get a receipt number. Only hand your money to the counter of the chosen point.',
      ptWatch: 'This page updates by itself.', ptChange: 'Choose another point', ptCancel: 'I will pay another way',
      ptLocked: 'Too many wrong codes at the counter: contact the organiser.', ptPaidAt: 'Paid at the counter · receipt ',
      keep: 'Keep the link in WhatsApp', help: 'Need help?', helpText: function (o) { return 'Contact ' + o + ':'; }, poweredBy: 'Ticketing by BiZ Insider'
    }
  }[LANG] || null;
  var S = SPACE || {};
  function maskPhone(p) { p = String(p || ''); return p.length > 4 ? p.slice(0, p.length - 4).replace(/\d/g, '•') + p.slice(-4) : p; }
  function brandVars(o) {
    var main = o.main || '#0f172a', acc = o.accent || main, sec = o.second || acc;
    return '--bg-m:' + main + ';--bg-a:' + acc + ';--bg-s:' + sec + ';--bg-on-a:' + onColor(acc, main);
  }
  function spaceHeader(o, title, sub) {
    var org = o.org || o, logo = org.logo_white || org.logo_url;
    return h('header', { class: 'esp-hd' }, [
      logo ? h('img', { class: 'esp-logo' + (org.logo_white ? '' : ' esp-logo-chip'), src: url(logo), alt: org.name }) : h('b', { class: 'esp-org', text: org.name }),
      sub ? h('p', { class: 'esp-sub', text: sub }) : null,
      h('h1', { class: 'esp-title', text: title })
    ].filter(Boolean));
  }

  /* Page d'accès : numéro WhatsApp + code à 6 chiffres */
  async function accessView(app) {
    var slug = param('o'), brand = null;
    if (slug) { var b = await sb.rpc('org_brand', { p_slug: slug }); brand = b.data; }
    await loadBrandFonts();
    var st = h('div', { 'aria-live': 'polite' }), res = h('div');
    var btn = h('button', { class: 'btn btn-gold esp-btn', type: 'submit', text: S.open });
    var f = h('form', { class: 'buy-form esp-access' }, [
      h('label', null, [L.phone, h('input', { name: 'phone', type: 'tel', inputmode: 'tel', required: true, autocomplete: 'tel', placeholder: '+509 ____ ____', maxlength: 20 })]),
      h('label', null, [S.pin, h('input', { name: 'pin', inputmode: 'numeric', autocomplete: 'one-time-code', required: true, pattern: '[0-9]{6}', maxlength: 6, placeholder: '••••••', class: 'esp-pin-in' })]),
      btn, st, res,
      h('p', { class: 'note', text: S.lostPin })
    ]);
    f.addEventListener('submit', async function (e) {
      e.preventDefault(); btn.disabled = true; res.replaceChildren();
      var r = await sb.rpc('find_reservations', { p_phone: f.phone.value, p_pin: f.pin.value.trim() });
      btn.disabled = false;
      if (r.error) return msg(st, L.errGeneric, 'err');
      if (r.data && r.data.error) return msg(st, r.data.error, 'err');
      var list = (r.data && r.data.items) || [];
      if (list.length === 1) { location.href = location.pathname + '?t=' + list[0].token; return; }
      msg(st, S.several);
      res.replaceChildren(h('ul', { class: 'esp-list' }, list.map(function (x) {
        return h('li', null, [h('a', { href: location.pathname + '?t=' + x.token }, [h('b', { text: x.event }), h('span', { text: x.type + ' · ' + whenEvent({ starts_at: x.starts_at }) })])]);
      })));
    });
    if (brand) document.body.classList.add('branded');
    app.replaceChildren(h('div', { class: 'esp', style: brand ? brandVars(brand) : null }, [
      brand ? spaceHeader({ org: brand }, S.accessTitle, null) : h('h1', { class: 'ev-title', text: S.accessTitle }),
      h('section', { class: 'esp-card' }, [h('p', { class: 'lead', text: S.accessLead }), f]),
      brand ? h('p', { class: 'esp-foot', text: S.poweredBy }) : null
    ].filter(Boolean)));
  }

  async function reservationSpace(app, o, t) {
    await loadBrandFonts();
    document.body.classList.add('branded');
    var review = !!o.requires_approval, late = /délai/i.test(o.reviewed_by || '');
    var stage = o.status === 'rejected' ? 'rej' : o.status === 'paid' ? 3 : review ? 2 : o.payment_sent ? 2 : 1;
    var first = String(o.buyer_name || '').trim().split(/\s+/)[0];
    var org = o.org, money2 = priceText(o.amount_usd, o.amount_htg);
    var accessUrl = url((EN ? 'en/tickets/order/' : 'billetterie/commande/') + '?o=' + encodeURIComponent(org.slug));
    var kids = [spaceHeader(o, o.event.title, S.spaceOf + ' · ' + first), h('p', { class: 'esp-when', text: whenEvent(o.event) + (o.event.venue ? ' · ' + o.event.venue : '') })];
    if (stage !== 'rej') {
      var names = review ? S.stepsApply : S.steps;
      kids.push(h('ol', { class: 'esp-steps', 'aria-label': 'Étapes' }, names.map(function (n, i) {
        var s = i + 1, cls = s < stage ? 'done' : s === stage ? 'now' : '';
        return h('li', { class: cls, 'aria-current': s === stage ? 'step' : null }, [h('span', { class: 'dot', text: s < stage ? '✓' : String(s) }), h('b', { text: n })]);
      })));
    }
    var main = [];
    if (stage === 'rej') {
      main.push(h('section', { class: 'esp-card esp-rej' }, [h('h2', { text: late ? S.expTitle : S.rejTitle }),
        o.reject_reason ? h('p', { text: o.reject_reason }) : null,
        h('a', { class: 'btn btn-gold esp-btn', href: url(org.slug === 'cap-talent-lab' ? 'cap-talent-lab/#participer' : 'p/?o=' + org.slug), text: S.rejAgain })].filter(Boolean)));
    } else if (stage === 1) {
      var cd = h('div', { class: 'esp-cd', role: 'timer', 'aria-label': S.left });
      var expired = false;
      function tick() {
        var ms = new Date(o.pay_by) - Date.now();
        if (ms <= 0) { expired = true; cd.replaceChildren(h('p', { class: 'esp-exp', text: S.expired })); clearInterval(timer); return; }
        var d = Math.floor(ms / 864e5), hh = Math.floor(ms / 36e5) % 24, m = Math.floor(ms / 6e4) % 60, sec = Math.floor(ms / 1e3) % 60;
        cd.replaceChildren.apply(cd, [d, hh, m, sec].map(function (v, i) { return h('div', null, [h('b', { text: String(v).padStart(2, '0') }), h('span', { text: S.units[i] })]); }));
      }
      var timer = o.pay_by ? setInterval(tick, 1000) : null; if (o.pay_by) tick();
      main.push(h('section', { class: 'esp-card esp-hero' }, [h('h2', { text: S.s1Title }), h('p', { text: S.s1Lead }),
        o.pay_by ? h('div', { class: 'esp-dead' }, [h('p', { class: 'esp-until', text: S.heldUntil + when(o.pay_by) }), cd]) : null].filter(Boolean)));
      main.push(h('section', { class: 'esp-card esp-value' }, [
        (o.includes || []).length ? h('h2', { text: S.includes }) : null,
        (o.includes || []).length ? h('ul', { class: 'esp-inc' }, o.includes.map(function (x) { return h('li', { text: x }); })) : null,
        h('div', { class: 'esp-fee' }, [h('span', { text: S.fee }), h('b', null, [priceNode(o.amount_usd, o.amount_htg)])])
      ].filter(Boolean)));
      var opts = (o.pay && o.pay.options) || null;
      var points = o.points || [], pst0 = h('div', { 'aria-live': 'polite' });
      async function pick(id) {
        var x = await sb.rpc('choose_pay_point', { p_token: t, p_point: id });
        if (x.error) return msg(pst0, /Délai|indisponible/.test(x.error.message || '') ? x.error.message : L.errGeneric, 'err');
        location.reload();
      }
      function pointList() {
        return h('div', { class: 'pt-list' }, points.map(function (pt) {
          var mine = o.pay_point && o.pay_point.id === pt.id;
          return h('div', { class: 'pt-item' + (mine ? ' on' : '') }, [
            h('div', null, [h('b', { text: pt.label }), pt.address ? h('span', { text: pt.address }) : null, pt.hours ? h('span', { text: S.ptHours + pt.hours }) : null].filter(Boolean)),
            mine ? null : h('button', { class: 'btn btn-gold esp-btn sm', type: 'button', text: S.ptChoose, onclick: function (e) { e.target.disabled = true; pick(pt.id); } })
          ].filter(Boolean));
        }));
      }
      if (o.pay_point) {
        var pp = o.pay_point;
        main.push(h('section', { class: 'esp-card pt-chosen', id: 'guichet' }, [h('h2', { text: S.ptChosen }),
          h('p', { text: S.ptGo(pp.label, money2) }),
          pp.locked ? h('p', { class: 'note err', text: S.ptLocked }) : h('div', { class: 'pt-code' }, [h('span', { text: S.ptCode }), h('b', { text: pp.code || '' })]),
          h('p', { class: 'note', text: [pp.address, pp.hours ? S.ptHours + pp.hours : ''].filter(Boolean).join(' · ') }),
          h('p', { text: S.ptAfter }), h('p', { class: 'note pt-live', text: '● ' + S.ptWatch }),
          h('div', { class: 'actions' }, [
            points.length > 1 ? h('button', { class: 'linkbtn dark', type: 'button', text: S.ptChange, onclick: function (e) { e.target.replaceWith(pointList()); } }) : null,
            h('button', { class: 'linkbtn dark', type: 'button', text: S.ptCancel, onclick: function () { pick(null); } })
          ].filter(Boolean)), pst0]));
        /* Mise à jour automatique : dès que le guichet valide, la page passe à l'étape 3 */
        var poll = setInterval(async function () {
          if (document.hidden) return;
          var y = await sb.rpc('get_order', { p_token: t });
          if (y.data && y.data.status !== 'pending') { clearInterval(poll); location.reload(); }
        }, 12000);
      }
      if (opts) main.push(h('section', { class: 'esp-card' }, [h('h2', { text: S.ways(opts.length) }), h('div', { class: 'pay-opts' }, opts.map(function (op, i) {
        var withPts = op.kind === 'office' && points.length && !o.pay_point;
        return h('div', { class: 'pay-opt' }, [h('span', { class: 'n', text: String(i + 1) }), h('div', null, [h('b', { text: op.title })]
          .concat(withPts ? [h('span', { text: S.ptLead }), pointList(), pst0] : (op.kind === 'office' && points.length ? points.map(function (pt) { return h('span', { text: pt.label + (pt.address ? ' — ' + pt.address : '') }); }) : (op.lines || []).map(function (l) { return h('span', { text: l }); }))))]);
      }))]));
      else if (points.length && !o.pay_point) main.push(h('section', { class: 'esp-card' }, [h('h2', { text: S.ptTitle }), h('p', { class: 'note', text: S.ptLead }), pointList(), pst0]));
      /* Formulaire de confirmation : les libellés changent selon la façon de régler */
      var methods = String((o.pay && o.pay.methods) || 'MonCash, NatCash').split(/\s*,\s*/);
      var choices = opts ? [].concat.apply([], opts.map(function (op) { return op.kind === 'bank' ? [['Virement', L.mBank]] : op.kind === 'office' ? (points.length ? [] : [['Bureau', L.mOffice]]) : methods.map(function (m) { return [m, m]; }); }))
        : methods.map(function (m) { return [m, m]; });
      var pst = h('div', { 'aria-live': 'polite' }), pbtn = h('button', { class: 'btn btn-gold esp-btn', type: 'submit', text: S.send });
      var refLbl = h('span'), proofLbl = h('span');
      var chips = h('div', { class: 'chips', role: 'radiogroup', 'aria-label': S.how }, choices.map(function (c, i) {
        return h('label', { class: 'chip' }, [h('input', { type: 'radio', name: 'method', value: c[0], checked: i === 0 }), h('span', { text: c[1] })]);
      }));
      var pf = h('form', { class: 'buy-form esp-pay', id: 'payer' }, [
        h('fieldset', { class: 'q-field' }, [h('legend', { text: S.how }), chips]),
        h('label', null, [refLbl, h('input', { name: 'ref', required: true, maxlength: 80 })]),
        h('label', null, [proofLbl, h('input', { name: 'proof', type: 'file', accept: 'image/*' })]),
        pbtn, pst
      ]);
      function relabel() { var m = (pf.querySelector('input[name=method]:checked') || {}).value || choices[0][0]; refLbl.textContent = S.refLabel[m] || L.ref; proofLbl.textContent = S.proofLabel[m] || L.proof; }
      chips.addEventListener('change', relabel); relabel();
      pf.addEventListener('submit', async function (e) {
        e.preventDefault();
        if (expired) return msg(pst, S.expired, 'err');
        if (!pf.ref.value.trim()) { pf.ref.reportValidity(); return; }
        pbtn.disabled = true; pbtn.textContent = L.sending;
        try {
          var path = null, file = pf.proof.files[0];
          if (file) {
            if (file.size > 5 * 1024 * 1024) throw new Error('Image > 5 Mo');
            var ext = (file.name.split('.').pop() || 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 5) || 'jpg';
            path = crypto.randomUUID() + '/preuve.' + ext;
            var up = await sb.storage.from('proofs').upload(path, file, { contentType: file.type || 'image/jpeg' });
            if (up.error) throw up.error;
          }
          var x = await sb.rpc('submit_payment', { p_token: t, p_method: pf.querySelector('input[name=method]:checked').value, p_ref: pf.ref.value, p_proof_path: path });
          if (x.error) throw x.error;
          location.reload();
        } catch (err) { msg(pst, /Délai|Référence|Fichier|Image/.test(err.message || '') ? err.message : L.errGeneric, 'err'); pbtn.disabled = false; pbtn.textContent = S.send; }
      });
      main.push(h('section', { class: 'esp-card' }, [h('h2', { text: S.formTitle }), h('p', { class: 'note', text: S.formLead }), pf]));
    } else if (stage === 2) {
      main.push(h('section', { class: 'esp-card esp-hero esp-wait' }, [h('div', { class: 'esp-spin', 'aria-hidden': 'true' }),
        h('h2', { text: review ? S.appTitle : S.s2Title }), h('p', { text: review ? S.appLead : S.s2Lead }),
        !review && o.payment_ref ? h('p', { class: 'esp-sent' }, [h('b', { text: S.sentRef + ' : ' }), (o.payment_method || '') + ' · ' + o.payment_ref + (o.payment_sent_at ? ' — ' + S.sentOn + when(o.payment_sent_at) : '')]) : null,
        !review ? h('p', { class: 'note', text: S.wrongRef }) : null].filter(Boolean)));
    } else {
      main.push(h('section', { class: 'esp-card esp-hero esp-ok' }, [h('h2', { text: S.s3Title }), h('p', { text: S.s3Lead }),
        o.payment_method === 'Bureau' && /^R-/.test(o.payment_ref || '') ? h('p', { class: 'esp-sent' }, [h('b', { text: S.ptPaidAt }), o.payment_ref]) : null,
        h('div', { class: 'esp-badges' }, (o.tickets || []).map(function (code) {
          var link = url((EN ? 'en/ticket/' : 'billet/') + '?c=' + code);
          return h('a', { class: 'esp-badge', href: link }, [qr(link, 150), h('span', null, [h('b', { text: code }), h('span', { text: S.openBadge + ' →' })])]);
        })),
        h('div', { class: 'esp-warn', role: 'note' }, [h('b', { text: '⚠ ' + S.warnTitle }), h('p', { text: S.warnText })])]));
    }
    var sb2 = sessionsBlock(o.sessions, o.group);
    if (sb2 && stage !== 'rej') main.push(h('section', { class: 'esp-card' }, [h('h2', { text: S.program }), sb2]));
    if (o.pin) main.push(h('section', { class: 'esp-card esp-code' }, [h('h2', { text: S.code }), h('p', { class: 'esp-pin', text: o.pin.replace(/(\d{3})(\d{3})/, '$1 $2') }),
      h('p', { class: 'note', text: S.codeLead(maskPhone(o.buyer_phone)) }), h('p', { class: 'note' }, [h('a', { href: accessUrl, text: accessUrl.replace(/^https?:\/\//, '') })]),
      h('a', { class: 'btn btn-wa esp-btn', href: 'https://wa.me/?text=' + encodeURIComponent(L.waKeep(o.event.title) + '\n' + location.href + '\n' + S.code + ' : ' + o.pin + BIZ_SIGN), target: '_blank', rel: 'noopener', text: S.keep })]));
    var helpLinks = [org.email ? h('a', { href: 'mailto:' + org.email, text: org.email }) : null, org.whatsapp ? h('a', { href: waLink(String(org.whatsapp).replace(/\D/g, ''), L.waOrder(o.event.title)), target: '_blank', rel: 'noopener', text: 'WhatsApp' }) : null].filter(Boolean);
    if (helpLinks.length) main.push(h('section', { class: 'esp-card esp-help' }, [h('h2', { text: S.help }), h('p', null, [S.helpText(org.name) + ' '].concat(helpLinks.reduce(function (a, x, i) { return a.concat(i ? [' · ', x] : [x]); }, [])))]));
    kids.push(h('div', { class: 'esp-grid' }, main));
    kids.push(h('a', { class: 'esp-foot', href: url(EN ? 'en/' : ''), text: S.poweredBy }));
    app.replaceChildren(h('div', { class: 'esp', style: brandVars(org) }, kids));
    /* Juste après la réservation : fenêtre de félicitations */
    if (param('new') && window.HTMLDialogElement && stage === 1) {
      history.replaceState(null, '', location.pathname + '?t=' + encodeURIComponent(t));
      var dlg = h('dialog', { class: 'congrats', 'aria-labelledby': 'cg-h' });
      var closeDlg = function () { dlg.close(); dlg.remove(); };
      dlg.append.apply(dlg, [
        h('p', { class: 'cg-icon', 'aria-hidden': 'true', text: '🎉' }),
        h('h2', { id: 'cg-h', tabindex: '-1', text: L.congrats(first) }),
        h('p', { class: 'lead', text: L.booked(o.event.title) }),
        o.pin ? h('div', { class: 'cg-pin' }, [h('span', { text: S.code }), h('b', { text: o.pin.replace(/(\d{3})(\d{3})/, '$1 $2') }), h('small', { text: S.codeLead(maskPhone(o.buyer_phone)) })]) : null,
        h('div', { class: 'cg-pay' }, [h('b', { text: L.toConfirm }), h('p', { text: L.confirmTextOpts(money2, o.pay_by ? when(o.pay_by) : '') })]),
        h('div', { class: 'actions' }, [
          h('button', { class: 'btn btn-gold', type: 'button', text: L.paidNow, onclick: function () { closeDlg(); var f = $('#payer'); if (f) { f.scrollIntoView({ block: 'center' }); } } }),
          h('button', { class: 'linkbtn dark', type: 'button', text: L.close, onclick: closeDlg })
        ]),
        h('p', { class: 'cg-biz' }, [h('img', { src: url('assets/favicon.svg'), alt: '', width: 16, height: 16 }), L.poweredShort + ' ', h('b', { text: 'BiZ Insider' })])
      ].filter(Boolean));
      dlg.addEventListener('cancel', function () { dlg.remove(); });
      setTimeout(function () { document.body.append(dlg); dlg.showModal(); $('#cg-h', dlg).focus(); dlg.scrollTop = 0; }, 0);
    }
  }

  /* ---------- Billet ---------- */
  async function pageTicket() {
    var app = $('#app'); msg(app, L.loading);
    var c = (param('c') || '').toUpperCase();
    var r = c ? await sb.rpc('get_ticket', { p_code: c }) : { data: null };
    var t = r.data;
    if (!t) return msg(app, L.ticketNotFound, 'err');
    if (t.revoked) return msg(app, L.ticketRevoked, 'err');
    if (t.org && t.org.main) return brandedTicket(app, t);
    app.replaceChildren(h('article', { class: 'ticket' }, [
      h('div', { class: 'tk-head' }, [
        h('span', { class: 'biz sm', 'aria-hidden': 'true' }, [h('span', { text: 'B' }), h('span', { class: 'i' }, [h('span', { class: 'dot' }), h('span', { class: 'stem' })]), h('span', { text: 'Z' })]),
        h('span', { class: 'tk-type', text: t.ticket_type })
      ]),
      h('h1', { text: t.event.title }),
      h('dl', { class: 'meta' }, [
        h('div', null, [h('dt', { text: L.date }), h('dd', { text: whenEvent(t.event) })]),
        h('div', null, [h('dt', { text: L.venue }), h('dd', { text: t.event.venue || '' })]),
        h('div', null, [h('dt', { text: L.holder }), h('dd', { text: t.holder })])
      ]),
      qr(location.href, 260),
      h('p', { class: 'tk-code' }, [L.code + ' : ', h('b', { text: t.code })]),
      h('p', { class: 'tk-state ' + (t.checked_in_at ? 'used' : 'ok'), text: t.checked_in_at ? L.ticketUsed + when(t.checked_in_at) : L.ticketValid }),
      sessionsBlock(t.sessions, t.group)
    ].filter(Boolean)));
  }

  /* ---------- Billet aux couleurs de l'organisateur, téléchargeable en image ---------- */
  function lum(hex) {
    var m = /^#?([0-9a-f]{6})$/i.exec(hex || ''); if (!m) return 0;
    var n = parseInt(m[1], 16), c = [n >> 16 & 255, n >> 8 & 255, n & 255].map(function (v) { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); });
    return .2126 * c[0] + .7152 * c[1] + .0722 * c[2];
  }
  function onColor(bg, dark) { return lum(bg) > .35 ? (dark || '#0f172a') : '#ffffff'; }
  var BRAND_FONTS = [['Poppins', '800', 'assets/fonts/poppins-latin-800-normal.woff2'], ['Space Grotesk', '300 700', 'assets/fonts/space-grotesk-latin-wght-normal.woff2'],
    ['DM Sans', '100 1000', 'assets/fonts/dm-sans-latin-wght-normal.woff2']];
  function loadBrandFonts() {
    if (!window.FontFace) return Promise.resolve();
    return Promise.all(BRAND_FONTS.map(function (f) {
      var ff = new FontFace(f[0], 'url(' + url(f[2]) + ')', { weight: f[1] }); document.fonts.add(ff); return ff.load().catch(function () {});
    }));
  }
  function dateRange(ev) { return whenEvent(ev).replace(/^./, function (c) { return c.toUpperCase(); }); }

  /* Billet « badge » aux couleurs de l'organisateur. BiZ Insider signe discrètement le bas du billet. */
  async function brandedTicket(app, t) {
    var o = t.org, main = o.main, acc = o.accent || main, sec = o.second || acc;
    var onAcc = onColor(acc, main), logo = o.logo_white || o.logo_url, logoOnDark = !!o.logo_white;
    await loadBrandFonts();
    var used = !!t.checked_in_at;
    var parts = String(t.holder || '').trim().split(/\s+/), first = parts.shift() || '', rest = parts.join(' ');
    var home = url(EN ? 'en/' : '');
    var card = h('article', { class: 'bg' + (used ? ' bg-used' : ''), style: '--bg-m:' + main + ';--bg-a:' + acc + ';--bg-s:' + sec + ';--bg-on-a:' + onAcc }, [
      h('div', { class: 'bg-slot', 'aria-hidden': 'true' }),
      h('div', { class: 'bg-in' }, [
        logo ? h('img', { class: 'bg-logo' + (logoOnDark ? '' : ' bg-logo-chip'), src: url(logo), alt: o.name }) : h('b', { class: 'bg-org', text: o.name }),
        h('p', { class: 'bg-date', text: dateRange(t.event) }),
        h('p', { class: 'bg-ev', text: t.event.title }),
        h('h1', { class: 'bg-name' }, [first, rest ? h('em', { text: rest }) : null]),
        t.event.venue ? h('p', { class: 'bg-venue', text: t.event.venue }) : null,
        h('div', { class: 'bg-qr' }, [qr(location.href, 260)]),
        h('p', { class: 'bg-code', 'aria-label': L.code + ' ' + t.code, text: t.code }),
        h('p', { class: 'bg-state ' + (used ? 'used' : 'ok'), text: used ? L.ticketUsed + when(t.checked_in_at) : L.ticketValid }),
        bgSessions(t)
      ].filter(Boolean)),
      h('p', { class: 'bg-type', text: t.ticket_type }),
      h('a', { class: 'bg-biz', href: home }, [h('img', { src: url('assets/logo-blan.svg'), alt: 'BiZ Insider' }), h('span', null, [L.ticketing + ' · ', h('b', { text: 'bizinsiderht.com' })])])
    ]);
    var st = h('div', { 'aria-live': 'polite' });
    var dl = h('button', { class: 'btn btn-gold bt-dl', type: 'button', text: L.download, onclick: async function () {
      dl.disabled = true; dl.textContent = L.downloading;
      try { await downloadTicket(t, { main: main, acc: acc, sec: sec, onAcc: onAcc, logo: logo, logoOnDark: logoOnDark }); }
      catch (e) { msg(st, L.errGeneric, 'err'); }
      dl.disabled = false; dl.textContent = L.download;
    } });
    var pitch = h('a', { class: 'bg-pitch', href: home }, [
      h('img', { src: url('assets/favicon.svg'), alt: '', width: 42, height: 42 }),
      h('span', null, [h('b', { text: L.pitchTitle }), ' ' + L.pitchText + ' ', h('u', { text: L.pitchLink })])
    ]);
    var warn = SPACE ? h('div', { class: 'esp-warn bt-warn', role: 'note' }, [h('b', { text: '⚠ ' + S.warnTitle }), h('p', { text: S.warnText })]) : null;
    app.replaceChildren(h('div', { class: 'bt-wrap' }, [card, h('div', { class: 'actions bt-actions' }, [dl]), st, warn, pitch].filter(Boolean)));
  }
  function bgSessions(t) {
    if (!t.sessions || !t.sessions.length) return null;
    var g = t.group;
    return h('div', { class: 'bg-sess' }, t.sessions.map(function (x) {
      return h('div', null, [h('b', { text: hm(x.starts_at) }), x.title + (x.room ? ' · ' + x.room : '')]);
    }).concat(g ? [h('div', { class: 'wide' }, [h('b', { text: L.interviews + (g.label ? ' · ' + g.label : '') }), (g.interviews || []).join(' · ')])] : []));
  }

  /* Dessine le badge dans une image PNG nette (même mise en page) et la télécharge */
  async function downloadTicket(t, c) {
    var W = 1080, P = 70, sc = 2;
    var cv = document.createElement('canvas'), x = cv.getContext('2d');
    var F = { h: "800 {s}px Poppins, 'Space Grotesk', sans-serif", d: "700 {s}px 'Space Grotesk', sans-serif", b: "{w} {s}px 'DM Sans', sans-serif" };
    function font(k, s, w) { return F[k].replace('{s}', s).replace('{w}', w || 500); }
    function wrap(text, maxW, f) {
      x.font = f; var words = String(text || '').split(/\s+/), lines = [], line = '';
      words.forEach(function (w) { var tst = line ? line + ' ' + w : w; if (x.measureText(tst).width > maxW && line) { lines.push(line); line = w; } else line = tst; });
      if (line) lines.push(line); return lines;
    }
    function img(src) { return new Promise(function (res) { if (!src) return res(null); var im = new Image(); im.onload = function () { res(im); }; im.onerror = function () { res(null); }; im.src = src; }); }
    function ratio(im, d) { return im && im.naturalWidth && im.naturalHeight ? im.naturalWidth / im.naturalHeight : d; }
    var logoImg = await img(c.logo ? url(c.logo) : null), bizImg = await img(url('assets/logo-blan.svg'));
    var q = window.qrcode(0, 'M'); q.addData(location.href); q.make();
    var parts = String(t.holder || '').trim().split(/\s+/), first = (parts.shift() || '').toUpperCase(), rest = parts.join(' ').toUpperCase();
    var nameF = font('h', 92), firstL = wrap(first, W - 2 * P, nameF), restL = rest ? wrap(rest, W - 2 * P, nameF) : [];
    var evL = wrap(t.event.title.toUpperCase(), W - 2 * P, font('h', 34));
    var sess = t.sessions || [], g = t.group;
    function rr(a, b, w, hh, r) { x.beginPath(); x.moveTo(a + r, b); x.arcTo(a + w, b, a + w, b + hh, r); x.arcTo(a + w, b + hh, a, b + hh, r); x.arcTo(a, b + hh, a, b, r); x.arcTo(a, b, a + w, b, r); x.closePath(); }
    function glow(cx, cy, r, col) { var gr = x.createRadialGradient(cx, cy, 0, cx, cy, r); gr.addColorStop(0, col); gr.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = gr; x.fillRect(cx - r, cy - r, 2 * r, 2 * r); }
    function alpha(hex, a) { var n = parseInt(hex.slice(1), 16); return 'rgba(' + (n >> 16 & 255) + ',' + (n >> 8 & 255) + ',' + (n & 255) + ',' + a + ')'; }
    function layout(draw) {
      var y = 40;
      if (draw) { x.fillStyle = 'rgba(255,255,255,.85)'; rr(W / 2 - 90, y, 180, 30, 15); x.fill(); }
      y += 30 + 56;
      var lh = 120, lw = lh * ratio(logoImg, 2.5);
      if (draw && logoImg) { if (!c.logoOnDark) { x.fillStyle = '#fff'; rr((W - lw) / 2 - 16, y - 16, lw + 32, lh + 32, 18); x.fill(); } x.drawImage(logoImg, (W - lw) / 2, y, lw, lh); }
      y += lh + 60;
      x.textAlign = 'center';
      if (draw) { x.fillStyle = c.sec; x.font = font('d', 32); x.fillText(dateRange(t.event).toUpperCase(), W / 2, y); }
      evL.forEach(function (l) { y += 48; if (draw) { x.fillStyle = 'rgba(255,255,255,.92)'; x.font = font('h', 34); x.fillText(l, W / 2, y); } });
      y += 40;
      firstL.forEach(function (l) { y += 96; if (draw) { x.fillStyle = '#fff'; x.font = nameF; x.fillText(l, W / 2, y); } });
      restL.forEach(function (l) { y += 96; if (draw) { x.fillStyle = c.acc; x.font = nameF; x.fillText(l, W / 2, y); } });
      if (t.event.venue) { y += 56; if (draw) { x.fillStyle = 'rgba(255,255,255,.78)'; x.font = font('b', 32, 500); x.fillText(t.event.venue, W / 2, y); } }
      // QR dans un carré blanc
      var box = 520, n = q.getModuleCount(), cell = (box - 60) / n;
      y += 50;
      if (draw) {
        x.fillStyle = 'rgba(255,255,255,.08)'; rr((W - box) / 2 - 16, y - 16, box + 32, box + 32, 56); x.fill();
        x.fillStyle = '#fff'; rr((W - box) / 2, y, box, box, 44); x.fill(); x.fillStyle = '#000';
        for (var r = 0; r < n; r++) for (var cc = 0; cc < n; cc++) if (q.isDark(r, cc)) x.fillRect((W - box) / 2 + 30 + cc * cell, y + 30 + r * cell, Math.ceil(cell), Math.ceil(cell));
      }
      y += box + 70;
      if (draw) { x.fillStyle = '#fff'; x.font = font('d', 44); x.fillText(t.code.split('').join(' '), W / 2, y); }
      x.textAlign = 'left';
      // ateliers et entrevues : petites cartes
      if (sess.length) {
        y += 46;
        var cw = (W - 2 * P - 20) / 2, ch = 120;
        for (var i = 0; i < sess.length; i += 2) {
          [sess[i], sess[i + 1]].forEach(function (s, k) {
            if (!s || !draw) return;
            var bx = P + k * (cw + 20);
            x.fillStyle = 'rgba(255,255,255,.08)'; rr(bx, y, cw, ch, 22); x.fill(); x.strokeStyle = 'rgba(255,255,255,.16)'; x.lineWidth = 2; x.stroke();
            x.fillStyle = c.acc; x.font = font('d', 32); x.fillText(hm(s.starts_at), bx + 24, y + 48);
            x.fillStyle = '#fff'; x.font = font('b', 27, 500); var tl = wrap(s.title, cw - 48, font('b', 27, 500))[0]; x.fillText(tl, bx + 24, y + 90);
          });
          y += ch + 20;
        }
        if (g) {
          var gl = wrap((g.interviews || []).join(' · '), W - 2 * P - 48, font('b', 27, 500)), gh = 64 + gl.length * 38;
          if (draw) {
            x.fillStyle = 'rgba(255,255,255,.08)'; rr(P, y, W - 2 * P, gh, 22); x.fill(); x.strokeStyle = 'rgba(255,255,255,.16)'; x.stroke();
            x.fillStyle = c.acc; x.font = font('d', 30); x.fillText(L.interviews + (g.label ? ' · ' + g.label : ''), P + 24, y + 46);
            x.fillStyle = '#fff'; x.font = font('b', 27, 500); gl.forEach(function (l, j) { x.fillText(l, P + 24, y + 88 + j * 38); });
          }
          y += gh;
        }
      }
      y += 60;
      // bandeau du type de billet
      if (draw) { x.fillStyle = c.acc; x.fillRect(0, y, W, 130); x.fillStyle = c.onAcc; x.font = font('h', 56); x.textAlign = 'center';
        x.fillText(t.ticket_type.toUpperCase().split('').join(String.fromCharCode(8202)), W / 2, y + 86); x.textAlign = 'left'; }
      y += 130;
      // signature BiZ Insider
      if (draw) {
        x.fillStyle = '#0B1120'; x.fillRect(0, y, W, 110);
        if (bizImg) { var bh = 40; x.drawImage(bizImg, P, y + 35, bh * ratio(bizImg, 3.4), bh); }
        x.textAlign = 'right'; x.font = font('b', 28, 600); x.fillStyle = '#F5B841'; x.fillText('bizinsiderht.com', W - P, y + 66);
        var tw = x.measureText('bizinsiderht.com').width; x.fillStyle = '#CBD5E1'; x.fillText(L.ticketing + ' · ', W - P - tw, y + 66); x.textAlign = 'left';
      }
      return y + 110;
    }
    var H = layout(false);
    cv.width = W * sc; cv.height = H * sc; x.scale(sc, sc);
    var bgr = x.createLinearGradient(0, 0, 0, H); bgr.addColorStop(0, c.main); bgr.addColorStop(1, c.main);
    x.fillStyle = bgr; x.fillRect(0, 0, W, H);
    glow(W - 60, 120, 420, alpha(c.acc, .38)); glow(40, 760, 460, alpha(c.sec, .26));
    layout(true);
    var blob = await new Promise(function (res) { cv.toBlob(res, 'image/png'); });
    var a = document.createElement('a'); a.href = URL.createObjectURL(blob);
    a.download = (L.ticketOf + '-' + (t.event.title || '').split(/[—-]/)[0].trim() + '-' + t.code).replace(/[^\wÀ-ſ-]+/g, '-') + '.png';
    document.body.append(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
  }

  var page = body.getAttribute('data-page');
  var run = { shop: pageShop, order: pageOrder, ticket: pageTicket }[page] || function () {};
  /* Page d'un organisateur (p/) : elle construit d'abord ses sections, puis donne le signal */
  if (body.hasAttribute('data-defer')) document.addEventListener('biz:ready', run, { once: true });
  else run();
})();
