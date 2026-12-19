#!/usr/bin/env python3
"""Génère toutes les pages du site (FR + EN) à partir des textes ci-dessous.
Modifier les textes, les prix ou les coordonnées ici, puis lancer :  python3 build.py
"""
from html import escape
from pathlib import Path
import json
from urllib.parse import quote
from proof_data import proof_html

# Adresse publique du site (domaine connecté à GitHub Pages par le fichier CNAME).
SITE_URL = "https://bizinsiderht.com"
DOMAIN = "bizinsiderht.com"   # affiché dans le pied de page
CONTACT = {
    "email": "office@bizinsiderht.com",
    "whatsapp": "50948722671",         # numéro WhatsApp au format international, sans +
    "phone_display": "+509 4872-2671",
}

# Chemin de chaque page, par langue
PAGES = {
    "home":     {"fr": "",              "en": "en/"},
    "packages": {"fr": "forfaits/",     "en": "en/packages/"},
    "work":     {"fr": "realisations/", "en": "en/work/"},
    "about":    {"fr": "a-propos/",     "en": "en/about/"},
    "tickets":  {"fr": "billetterie/",  "en": "en/tickets/"},
    "order":    {"fr": "billetterie/commande/", "en": "en/tickets/order/"},
    "ticket":   {"fr": "billet/",       "en": "en/ticket/"},
    "client-cap-talent-lab": {"fr": "cap-talent-lab/", "en": "en/cap-talent-lab/"},
    "partners-cap-talent-lab": {"fr": "cap-talent-lab/entreprises/", "en": "en/cap-talent-lab/companies/"},
    "book-cap-talent-lab": {"fr": "cap-talent-lab/reserver/", "en": "en/cap-talent-lab/book/"},
    "volunteers-cap-talent-lab": {"fr": "cap-talent-lab/benevoles/", "en": "en/cap-talent-lab/volunteers/"},
}

ICONS = {
    "media": '<path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/>',
    "prod": '<polygon points="23 7 16 12 23 17 23 7"/><rect x="1" y="5" width="15" height="14" rx="2"/>',
    "digital": '<rect x="2" y="3" width="20" height="14" rx="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/><polyline points="7 10 10 12 14 8 17 10"/>',
    "corp": '<rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/>',
    "check": '<polyline points="20 6 9 17 4 12"/>',
}
NUMS = ["374", "188", "675", "2 684"]

T = {
"fr": dict(
    htmllang="fr", skip="Aller au contenu", navLabel="Navigation principale", langLabel="Langue",
    nav=dict(services="Services", packages="Forfaits", work="Réalisations", about="À propos", tickets="Billetterie", quote="Demander un devis"),
    footerLinks="Pages", illus="Photos et vidéo : images d’illustration.",
    # ---------- Accueil ----------
    homeTitle="BiZ Insider — Photo, vidéo, production & solutions digitales en Haïti",
    homeDesc="BiZ Insider : photographie, vidéo, production, CRM et automatisation pour les entreprises et les événements en Haïti.",
    heroText="Photo, vidéo, production et systèmes digitaux — CRM, inscriptions, automatisation — réunis sous un même toit pour les entreprises et les événements en Haïti.",
    heroCta1="Parlons de votre projet", heroCta2="Voir les forfaits",
    heroPhoto="[ Photo ou vidéo d’un événement couvert par BiZ ]",
    dashTitle="Tableau de bord — Événement", dashLive="En direct", dashReg="Inscrits", dashPresent="Présents",
    svcEyebrow="Nos services", svcTitle="Quatre expertises, une seule équipe.",
    svcText="Vous n’avez plus besoin de coordonner un photographe, une agence vidéo et un développeur. BiZ s’occupe de tout.",
    services=[
        ("media", "BiZ Media", "Photographie, vidéographie et couverture d’événements.", ["Reportage photo", "Captation vidéo", "Highlights pour réseaux sociaux"]),
        ("prod", "BiZ Productions", "Interviews, documentaires et publicités.", ["Interviews & portraits", "Mini-documentaires", "Spots publicitaires"]),
        ("digital", "BiZ Digital", "CRM, automatisation et solutions digitales.", ["Inscriptions en ligne", "CRM & relances WhatsApp", "Tableaux de bord"]),
        ("corp", "BiZ Corporate", "Communication d’entreprise et services aux entreprises.", ["Identité & image de marque", "Communication interne", "Contenu institutionnel"]),
    ],
    packEyebrow="Offre phare", packTitle="Le Pack Événement Complet",
    packText="De la première inscription jusqu’au rapport final : on gère le système et on raconte l’histoire.", packCta="Voir les forfaits",
    steps=[
        ("Inscriptions en ligne", "Page et formulaire à vos couleurs, avec gestion des places."),
        ("Confirmations auto", "Messages de confirmation, relances et liste d’attente."),
        ("Pointage le jour J", "Accueil rapide et liste des présents en temps réel."),
        ("Couverture photo & vidéo", "Notre équipe capture les moments forts."),
        ("Certificats & rapport", "Certificats envoyés et bilan complet de l’événement."),
    ],
    caseEyebrow="Étude de cas",
    caseText="Formulaire d’inscription, confirmations et relances automatiques, liste d’attente, pointage à l’entrée, certificats et suivi CRM de chaque participant — un seul système, conçu et opéré par notre équipe.",
    caseCta="Voir l’étude de cas complète →",
    stats=["inscriptions", "présences pointées", "messages envoyés", "visites du site"],
    contactTitle="Racontons votre prochaine histoire.",
    contactText="Dites-nous ce que vous préparez. Nous revenons vers vous avec une proposition.",
    phoneFallback="[Téléphone / WhatsApp]", city="Haïti",
    fName="Nom complet", fCompany="Entreprise", fPhone="Téléphone", fService="Service souhaité", fProject="Votre projet", fSend="Envoyer la demande",
    options=["Pack Événement Complet", "Pack Événement Essentiel", "Couverture Média", "Contenu mensuel", "BiZ Digital — CRM / Automatisation", "Autre / sur mesure"],
    msgIntro="Bonjour BiZ Insider, je souhaite un devis.", msgSubject="Demande de devis — site web",
    # ---------- Forfaits ----------
    pkTitle="Forfaits — BiZ Insider", pkDesc="Les forfaits BiZ Insider : événements, couverture photo & vidéo, contenu mensuel et solutions digitales.",
    pkEyebrow="Forfaits", pkH1="Des offres claires pour chaque projet.",
    pkLead="Choisissez une base, nous l’adaptons à votre événement ou à votre entreprise. Chaque projet commence par un appel gratuit.",
    pkPopular="Le plus demandé", pkFrom="À partir de", pkQuote="Sur devis", pkCta="Choisir ce forfait",
    packages=[
        dict(name="Pack Événement Essentiel", price=None, per="Devis gratuit", popular=False,
             desc="Le système digital, sans la couverture média.",
             items=["Page & formulaire d’inscription", "Confirmations et relances automatiques", "Liste d’attente et gestion des places", "Billetterie MonCash / NatCash avec QR code", "Pointage à l’entrée", "Rapport de participation"]),
        dict(name="Pack Événement Complet", price=None, per="Devis gratuit", popular=True,
             desc="Le système digital + la couverture photo & vidéo.",
             items=["Tout le Pack Essentiel", "Photographe & vidéaste le jour J", "Vidéo highlights pour réseaux sociaux", "Certificats de participation", "Suivi CRM après l’événement"]),
        dict(name="Couverture Média", price=None, per="Devis gratuit", popular=False,
             desc="Photo et vidéo professionnelles pour un événement.",
             items=["Photographe professionnel", "Captation vidéo", "Photos retouchées et livrées rapidement", "Vidéo récapitulative", "Livraison en ligne"]),
        dict(name="Contenu mensuel", price=None, per="Devis gratuit", popular=False,
             desc="Pour les entreprises qui communiquent chaque mois.",
             items=["Séances photo / vidéo chaque mois", "Contenus pour réseaux sociaux", "Interviews & portraits d’équipe", "Calendrier de publication", "Bilan mensuel"]),
    ],
    customTitle="Besoin d’autre chose ?",
    customText="Documentaire, spot publicitaire, CRM pour votre entreprise, automatisation WhatsApp… Nous construisons une offre sur mesure.",
    customCta="Demander un devis sur mesure",
    faqTitle="Questions fréquentes",
    faq=[
        ("Comment se passe le paiement ?", "[À compléter : acompte à la réservation, solde à la livraison, modes de paiement acceptés.]"),
        ("Combien de temps à l’avance faut-il réserver ?", "[À compléter : délai recommandé avant l’événement.]"),
        ("Travaillez-vous en dehors de Port-au-Prince ?", "[À compléter : zones couvertes et frais de déplacement.]"),
        ("Le système d’inscription fonctionne-t-il avec WhatsApp ?", "Oui. Les confirmations et les relances peuvent être envoyées par WhatsApp, et chaque participant est suivi dans le CRM."),
    ],
    # ---------- Réalisations ----------
    wkTitle="Réalisations — BiZ Insider", wkDesc="Projets réalisés par BiZ Insider : étude de cas Bwat Sekrèm Talks et galerie.",
    wkEyebrow="Réalisations", wkH1="Des projets qui parlent pour nous.",
    wkLead="Chaque projet combine ce que nous faisons de mieux : raconter l’histoire et faire fonctionner le système.",
    csEyebrow="Étude de cas", csClient="Client", csClientV="Bwat Sekrèm", csType="Type", csTypeV="Conférence / événement public",
    csServices="Services", csServicesV="Système digital · Couverture média",
    csChallengeT="Le défi", csChallenge="Gérer des centaines d’inscriptions, confirmer chaque participant, gérer une liste d’attente et savoir exactement qui est venu le jour de l’événement.",
    csSolutionT="La solution",
    csSolution=["Formulaire d’inscription public", "Confirmations, relances et messages d’attente automatiques", "CRM avec un responsable et des notes pour chaque personne", "Pointage des présences à l’entrée", "Envoi des certificats après l’événement"],
    csResultsT="Les résultats",
    galleryTitle="Galerie", galleryPh="[ Photo ]",
    moreTitle="Votre projet pourrait être le prochain.", moreCta="Parlons-en",
    # ---------- À propos ----------
    abTitle="À propos — BiZ Insider", abDesc="BiZ Insider réunit média, technologie et business pour les entreprises et les événements en Haïti.",
    abEyebrow="À propos", abH1="Média, technologie et business, sous un même toit.",
    abLead="BiZ Insider est né d’un constat simple : un événement réussi a besoin d’une belle histoire et d’un système qui fonctionne. Rarement les deux chez le même prestataire.",
    storyTitle="Notre histoire",
    story=["Avant BiZ Insider, nous avons conçu et opéré le système complet de Bwat Sekrèm Talks : inscriptions, confirmations automatiques, CRM, pointage et certificats.",
           "Après cet événement, plusieurs entreprises nous ont demandé la même chose. BiZ Insider est la réponse : une équipe qui couvre votre événement en photo et en vidéo, et qui construit les outils digitaux qui vont avec."],
    valuesTitle="Ce qui nous guide",
    values=[("Fiabilité", "Un système qui marche le jour J, sans surprise."), ("Clarté", "Des offres et des prix compréhensibles."),
            ("Qualité", "Des images et des outils dont vous serez fiers."), ("Proximité", "Une équipe locale qui connaît le terrain.")],
    howTitle="Comment nous travaillons",
    how=[("Appel découverte", "On écoute votre projet et vos objectifs."), ("Proposition", "Un devis clair, avec le forfait adapté."),
         ("Réalisation", "Mise en place du système et couverture média."), ("Bilan", "Livraison des contenus et rapport final.")],
    teamTitle="L’équipe", teamPh="[Nom]", teamRole="[Rôle]",
),
"en": dict(
    htmllang="en", skip="Skip to content", navLabel="Main navigation", langLabel="Language",
    nav=dict(services="Services", packages="Packages", work="Our Work", about="About", tickets="Tickets", quote="Get a quote"),
    footerLinks="Pages", illus="Photos and video: illustrative images.",
    homeTitle="BiZ Insider — Photo, video, production & digital solutions in Haiti",
    homeDesc="BiZ Insider: photography, video, production, CRM and automation for businesses and events in Haiti.",
    heroText="Photo, video, production and digital systems — CRM, registrations, automation — all under one roof for businesses and events in Haiti.",
    heroCta1="Let’s talk about your project", heroCta2="See our packages",
    heroPhoto="[ Photo or video of an event covered by BiZ ]",
    dashTitle="Event dashboard", dashLive="Live", dashReg="Registered", dashPresent="Checked in",
    svcEyebrow="Our services", svcTitle="Four areas of expertise, one team.",
    svcText="No more juggling a photographer, a video agency and a developer. BiZ handles it all.",
    services=[
        ("media", "BiZ Media", "Photography, videography and event coverage.", ["Photo reporting", "Video capture", "Social media highlights"]),
        ("prod", "BiZ Productions", "Interviews, documentaries and commercials.", ["Interviews & portraits", "Mini-documentaries", "Commercials"]),
        ("digital", "BiZ Digital", "CRM, automation and digital solutions.", ["Online registrations", "CRM & WhatsApp follow-ups", "Dashboards"]),
        ("corp", "BiZ Corporate", "Corporate communications and business services.", ["Brand identity", "Internal communications", "Institutional content"]),
    ],
    packEyebrow="Signature offer", packTitle="The Complete Event Package",
    packText="From the first registration to the final report: we run the system and tell the story.", packCta="See our packages",
    steps=[
        ("Online registration", "A branded page and form, with seat management."),
        ("Automatic confirmations", "Confirmation messages, reminders and waitlist."),
        ("Event-day check-in", "Fast welcome desk and a live attendance list."),
        ("Photo & video coverage", "Our team captures the key moments."),
        ("Certificates & report", "Certificates sent and a full event report."),
    ],
    caseEyebrow="Case study",
    caseText="Registration form, automatic confirmations and reminders, waitlist, check-in at the door, certificates and CRM follow-up for every attendee — one system, built and run by our team.",
    caseCta="Read the full case study →",
    stats=["registrations", "check-ins recorded", "messages sent", "website visits"],
    contactTitle="Let’s tell your next story.",
    contactText="Tell us what you’re planning. We’ll get back to you with a proposal.",
    phoneFallback="[Phone / WhatsApp]", city="Haiti",
    fName="Full name", fCompany="Company", fPhone="Phone", fService="Service needed", fProject="Your project", fSend="Send request",
    options=["Complete Event Package", "Essential Event Package", "Media Coverage", "Monthly Content", "BiZ Digital — CRM / Automation", "Other / custom"],
    msgIntro="Hello BiZ Insider, I would like a quote.", msgSubject="Quote request — website",
    pkTitle="Packages — BiZ Insider", pkDesc="BiZ Insider packages: events, photo & video coverage, monthly content and digital solutions.",
    pkEyebrow="Packages", pkH1="Clear offers for every project.",
    pkLead="Pick a starting point and we tailor it to your event or business. Every project starts with a free call.",
    pkPopular="Most requested", pkFrom="From", pkQuote="On request", pkCta="Choose this package",
    packages=[
        dict(name="Essential Event Package", price=None, per="Free quote", popular=False,
             desc="The digital system, without media coverage.",
             items=["Registration page & form", "Automatic confirmations and reminders", "Waitlist and seat management", "MonCash / NatCash ticketing with QR codes", "Check-in at the door", "Attendance report"]),
        dict(name="Complete Event Package", price=None, per="Free quote", popular=True,
             desc="The digital system + photo & video coverage.",
             items=["Everything in Essential", "Photographer & videographer on the day", "Highlight video for social media", "Attendance certificates", "Post-event CRM follow-up"]),
        dict(name="Media Coverage", price=None, per="Free quote", popular=False,
             desc="Professional photo and video for an event.",
             items=["Professional photographer", "Video capture", "Edited photos, delivered fast", "Recap video", "Online delivery"]),
        dict(name="Monthly Content", price=None, per="Free quote", popular=False,
             desc="For businesses that communicate every month.",
             items=["Monthly photo / video sessions", "Social media content", "Interviews & team portraits", "Publishing calendar", "Monthly report"]),
    ],
    customTitle="Need something else?",
    customText="Documentary, commercial, a CRM for your business, WhatsApp automation… We build a custom offer.",
    customCta="Request a custom quote",
    faqTitle="Frequently asked questions",
    faq=[
        ("How does payment work?", "[To complete: deposit at booking, balance on delivery, accepted payment methods.]"),
        ("How far in advance should we book?", "[To complete: recommended lead time before the event.]"),
        ("Do you work outside Port-au-Prince?", "[To complete: areas covered and travel fees.]"),
        ("Does the registration system work with WhatsApp?", "Yes. Confirmations and reminders can be sent via WhatsApp, and every attendee is tracked in the CRM."),
    ],
    wkTitle="Our Work — BiZ Insider", wkDesc="Projects by BiZ Insider: Bwat Sekrèm Talks case study and gallery.",
    wkEyebrow="Our work", wkH1="Projects that speak for us.",
    wkLead="Every project combines what we do best: telling the story and making the system work.",
    csEyebrow="Case study", csClient="Client", csClientV="Bwat Sekrèm", csType="Type", csTypeV="Conference / public event",
    csServices="Services", csServicesV="Digital system · Media coverage",
    csChallengeT="The challenge", csChallenge="Handle hundreds of registrations, confirm every attendee, manage a waitlist and know exactly who showed up on the day.",
    csSolutionT="The solution",
    csSolution=["Public registration form", "Automatic confirmations, reminders and waitlist messages", "CRM with an owner and notes for every person", "Attendance check-in at the door", "Certificates sent after the event"],
    csResultsT="The results",
    galleryTitle="Gallery", galleryPh="[ Photo ]",
    moreTitle="Your project could be next.", moreCta="Let’s talk",
    abTitle="About — BiZ Insider", abDesc="BiZ Insider brings media, technology and business together for companies and events in Haiti.",
    abEyebrow="About", abH1="Media, technology and business, under one roof.",
    abLead="BiZ Insider started from a simple observation: a successful event needs a great story and a system that works. Rarely from the same provider.",
    storyTitle="Our story",
    story=["Before BiZ Insider, we designed and ran the full system behind Bwat Sekrèm Talks: registrations, automatic confirmations, CRM, check-in and certificates.",
           "After that event, several companies asked us for the same thing. BiZ Insider is the answer: one team that covers your event in photo and video, and builds the digital tools that go with it."],
    valuesTitle="What guides us",
    values=[("Reliability", "A system that works on the day, no surprises."), ("Clarity", "Offers and prices that are easy to understand."),
            ("Quality", "Images and tools you’ll be proud of."), ("Proximity", "A local team that knows the ground.")],
    howTitle="How we work",
    how=[("Discovery call", "We listen to your project and goals."), ("Proposal", "A clear quote with the right package."),
         ("Delivery", "System setup and media coverage."), ("Wrap-up", "Content delivery and final report.")],
    teamTitle="The team", teamPh="[Name]", teamRole="[Role]",
),
}

def e(s): return escape(s, quote=True)

import hashlib
def v(path):
    """Version d'un fichier (empreinte de son contenu) pour forcer le rechargement après une mise à jour."""
    p = Path(__file__).parent / path
    return path + "?v=" + hashlib.sha1(p.read_bytes()).hexdigest()[:8] if p.exists() else path

# Photos réelles — Bwat Sekrèm Talks
PHOTOS = {
    "fr": [("bst-certificats", "Remise des certificats aux intervenants, avec l’équipe Bwat Sekrèm sur scène"),
           ("bst-intervenants", "Les intervenants reçoivent un panier de produits locaux"),
           ("bst-scene", "Échanges chaleureux sur scène entre les intervenants et l’équipe"),
           ("bst-echange", "Le présentateur échange avec un intervenant au micro"),
           ("bst-remise", "Remise des cadeaux aux intervenants sur scène")],
    "en": [("bst-certificats", "Speakers receive their certificates, with the Bwat Sekrèm team on stage"),
           ("bst-intervenants", "Speakers receive a basket of local products"),
           ("bst-scene", "Warm moments on stage between speakers and the team"),
           ("bst-echange", "The host talks with a speaker at the microphone"),
           ("bst-remise", "Gifts handed to the speakers on stage")],
}

def root_of(path):
    return "../" * path.count("/")

def rel(frm, to, anchor=""):
    """Lien relatif de la page `frm` vers la page `to` (chemins de PAGES)."""
    up = "../" * frm.count("/")
    target = up + to
    return (target or "./") + anchor

def svg(name, color="#F5B841", size=26):
    return f'<svg aria-hidden="true" width="{size}" height="{size}" viewBox="0 0 24 24" fill="none" stroke="{color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">{ICONS[name]}</svg>'

# Espace réservation : rien de la page BiZ ne s'affiche tant qu'on ne sait pas s'il faut l'habiller aux couleurs de l'organisateur
ESP_WAIT = ('<style>html.esp-wait body>header,html.esp-wait body>footer,html.esp-wait #app{visibility:hidden}html.esp-wait body{background:#eef2f7}</style>'
            '<script>if(/[?&](o|t)=/.test(location.search)){document.documentElement.classList.add("esp-wait");'
            'setTimeout(function(){document.documentElement.classList.remove("esp-wait")},6000)}</script>')

def layout(lang, key, title, desc, body, page=None, scripts=(), noindex=False, attrs=""):
    t = T[lang]; me = PAGES[key][lang]; root = "../" * me.count("/")
    other = "en" if lang == "fr" else "fr"
    n = t["nav"]
    def nl(k, label, anchor=""):
        cur = ' aria-current="page"' if k == key and not anchor else ''
        return f'<a class="l" href="{rel(me, PAGES[k][lang], anchor)}"{cur}>{e(label)}</a>'
    fr_href = rel(me, PAGES[key]["fr"]); en_href = rel(me, PAGES[key]["en"])
    footer_links = " · ".join(f'<a href="{rel(me, PAGES[k][lang])}">{e(n[k])}</a>' for k in ("packages", "work", "about", "tickets"))
    return f'''<!doctype html>
<html lang="{t["htmllang"]}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{e(title)}</title>
<meta name="description" content="{e(desc)}">
<link rel="canonical" href="{SITE_URL}/{me}">
<link rel="alternate" hreflang="fr" href="{SITE_URL}/{PAGES[key]["fr"]}">
<link rel="alternate" hreflang="en" href="{SITE_URL}/{PAGES[key]["en"]}">
<link rel="alternate" hreflang="x-default" href="{SITE_URL}/{PAGES[key]["fr"]}">
<meta property="og:title" content="{e(title)}">
<meta property="og:description" content="{e(desc)}">
<meta property="og:image" content="{SITE_URL}/assets/og-image.png">
<meta property="og:url" content="{SITE_URL}/{me}">
<meta name="theme-color" content="#0F172A">
<link rel="icon" href="{root}assets/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="{root}assets/apple-touch-icon.png">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Manrope:wght@400;500;600;700;800&display=swap">
<link rel="stylesheet" href="{root}{v("assets/style.css")}">{'<meta name="robots" content="noindex">' if noindex else ""}{ESP_WAIT if page == "order" else ""}
</head>
<body{f' data-page="{page}" data-root="{root}"' if page else ""}{attrs}>
<a class="skip" href="#main">{e(t["skip"])}</a>
<header>
<div class="wrap nav">
<a class="brand" href="{rel(me, PAGES["home"][lang])}" aria-label="BiZ Insider">
<span class="biz" aria-hidden="true"><span>B</span><span class="i"><span class="dot"></span><span class="stem"></span></span><span>Z</span></span>
<span class="sep" aria-hidden="true"></span><span class="media" aria-hidden="true">INSIDER</span>
</a>
<nav aria-label="{e(t["navLabel"])}">
{nl("home", n["services"], "#services")}
{nl("packages", n["packages"])}
{nl("work", n["work"])}
{nl("about", n["about"])}
{nl("tickets", n["tickets"])}
<div class="lang" role="group" aria-label="{e(t["langLabel"])}">
<a href="{fr_href}" lang="fr" hreflang="fr"{' aria-current="true"' if lang == "fr" else ''}>FR</a>
<a href="{en_href}" lang="en" hreflang="en"{' aria-current="true"' if lang == "en" else ''}>EN</a>
</div>
<a class="btn btn-gold" href="{rel(me, PAGES["home"][lang], "#contact")}">{e(n["quote"])}</a>
</nav>
</div>
</header>
<main id="main">
{body}
</main>
{"".join(f'<script src="{src if src.startswith("http") else root + v(src)}"></script>' for src in scripts)}
<footer><div class="wrap"><span class="t">BiZ Insider · Stories That Connect. Solutions That Work.</span><span class="c fl">{footer_links}</span><span class="c">© <span id="y">2026</span> BiZ Insider — {DOMAIN}</span></div></footer>
<script>
document.getElementById('y').textContent=new Date().getFullYear();
if(matchMedia('(prefers-reduced-motion: reduce)').matches)document.querySelectorAll('video[autoplay]').forEach(function(v){{v.pause();v.removeAttribute('autoplay')}});
(function(){{var it=document.querySelectorAll('.rot-i');if(it.length<2||matchMedia('(prefers-reduced-motion: reduce)').matches)return;var i=0;setInterval(function(){{it[i].classList.remove('on');i=(i+1)%it.length;it[i].classList.add('on');}},3200);}})();
document.querySelectorAll('.proof-data').forEach(function(box){{var tip=box.querySelector('.chart-tip');function show(ev){{var el=ev.target.closest('[data-tip]');if(!el||!box.contains(el)){{tip.hidden=true;return;}}tip.textContent=el.getAttribute('data-tip');tip.hidden=false;var r=el.getBoundingClientRect(),b=box.getBoundingClientRect();tip.style.left=Math.max(8,Math.min(b.width-tip.offsetWidth-8,r.left-b.left+r.width/2-tip.offsetWidth/2))+'px';tip.style.top=(r.top-b.top-tip.offsetHeight-8)+'px';}}box.addEventListener('mouseover',show);box.addEventListener('focusin',show);box.addEventListener('mouseleave',function(){{tip.hidden=true}});box.addEventListener('focusout',function(){{tip.hidden=true}});}});
var q=document.getElementById('quote');
if(q)q.addEventListener('submit',function(ev){{
  ev.preventDefault();var f=ev.target,d=f.dataset,v=function(n){{return f.elements[n].value.trim()}};
  var lines=[d.intro,'',v('name')+(v('company')?' — '+v('company'):''),v('phone'),v('service'),'',v('project')].filter(function(x,i){{return x||i===1||i===5}});
  var msg=lines.join('\\n');
  if(d.wa){{window.open('https://wa.me/'+d.wa+'?text='+encodeURIComponent(msg),'_blank','noopener');}}
  else{{location.href='mailto:'+d.email+'?subject='+encodeURIComponent(d.subject)+'&body='+encodeURIComponent(msg);}}
}});
var sel=document.querySelector('#quote select');var m=location.hash.match(/^#contact-(\\d+)$/);
if(sel&&m){{if(sel.options[+m[1]])sel.selectedIndex=+m[1];document.getElementById('contact').scrollIntoView();}}
</script>
</body>
</html>
'''

def page_hero(eyebrow, h1, lead):
    return f'''<section class="hero page-hero"><div class="wrap"><div class="col">
<div class="eyebrow">{e(eyebrow)}</div><h1>{e(h1)}</h1><p class="lead">{e(lead)}</p>
</div></div></section>'''

def stats_html(t):
    return "\n".join(f'<div><b>{n}</b><span>{e(l)}</span></div>' for n, l in zip(NUMS, t["stats"]))

# ---------------- Pages ----------------
# Textes de la page d'accueil (structure orientée client)
HOME = {
"fr": dict(
    eyebrow="Stories That Connect. Solutions That Work.",
    h1a="Votre événement :",
    rot=["une salle pleine, avec le bon public.", "des billets vendus par MonCash, sans stress.", "zéro désordre à l’entrée.",
         "zéro participant oublié.", "des images dont vous serez fiers."],
    lead="Inscriptions en ligne, billetterie MonCash / NatCash, confirmations WhatsApp, pointage à l’entrée, couverture photo & vidéo et rapport final. Une seule équipe s’occupe de tout, avant, pendant et après.",
    ctaWa="Écrivez-nous sur WhatsApp", ctaForm="Demander un devis", ctaHow="Voir comment ça marche",
    reel="[ Showreel vidéo 30–60 s ]", reelLabel="Showreel BiZ Insider", fWa="Inscription confirmée", fWaSub="Envoyé sur WhatsApp", fLive="présents", fLiveSub="en direct", fTk="Billet validé", fTkSub="VIP · Entrée 1",
    trust="Système déjà utilisé pour Bwat Sekrèm Talks",
    trustStats=[("374", "inscrits"), ("188", "présents pointés"), ("675", "messages envoyés")],
    howEyebrow="Comment ça marche", howTitle="Vous organisez. Nous gérons le reste.",
    howLead="Trois étapes, un seul interlocuteur. Voici ce que vivent vos participants, et ce que vous voyez de votre côté.",
    how=[
        dict(tag="Avant l’événement", title="Les inscriptions se gèrent toutes seules",
             text="Une page d’inscription à vos couleurs. Chaque inscrit reçoit sa confirmation sur WhatsApp. Quand c’est complet, la liste d’attente prend le relais.",
             points=["Formulaire en ligne", "Confirmation WhatsApp automatique", "Relances & liste d’attente"]),
        dict(tag="Le jour J", title="Un accueil rapide, une équipe qui filme",
             text="À l’entrée, on pointe chaque participant en quelques secondes. Pendant ce temps, nos photographes et vidéastes capturent les moments forts.",
             points=["Pointage à l’entrée", "Présences en temps réel", "Photo & vidéo professionnelles"]),
        dict(tag="Après", title="Des résultats concrets, des images à partager",
             text="Les participants reçoivent leur certificat. Vous recevez les photos, la vidéo highlights et un rapport complet de votre événement.",
             points=["Certificats envoyés", "Photos & vidéo livrées", "Rapport de participation"]),
    ],
    mForm=dict(title="Inscription — Forum Business 2026", name="Nom complet", phone="WhatsApp", btn="Je m’inscris"),
    mWa=dict(head="BiZ Événements", msg="Bonjour Nadia Votre inscription au Forum Business 2026 est confirmée. Rendez-vous samedi à 9 h. Présentez ce message à l’entrée.", time="09:41", reply="Merci !"),
    mDash=dict(title="Tableau de bord", live="En direct", reg="Inscrits", here="Présents", rate="Taux de présence", recent="Derniers arrivés"),
    proofEyebrow="La preuve", proofTitle="Bwat Sekrèm Talks : un système, des centaines de participants.",
    proofText="Inscriptions, confirmations, liste d’attente, pointage, certificats et suivi de chaque participant : tout a été conçu et opéré par notre équipe.",
    proofCta="Voir l’étude de cas →",
    quote="[ Témoignage du responsable de Bwat Sekrèm : une ou deux phrases sur le résultat obtenu. ]", quoteWho="[Nom]", quoteRole="[Fonction], Bwat Sekrèm",
    photosPh="[ Photo ]",
    pkEyebrow="Nos forfaits", pkTitle="Choisissez votre point de départ.", pkLead="Chaque forfait s’adapte à votre événement. Le premier appel est gratuit.",
    pkAll="Voir tous les forfaits et la FAQ →",
    svcEyebrow="Et aussi", svcTitle="Pour les entreprises, toute l’année.",
    svc=[("media", "Photo & vidéo", "Reportages, portraits et couverture d’événements."),
         ("prod", "Productions", "Interviews, mini-documentaires et spots publicitaires."),
         ("digital", "CRM & automatisation", "Suivi clients, relances WhatsApp et tableaux de bord."),
         ("corp", "Communication", "Image de marque, contenu institutionnel et interne.")],
    faqTitle="Vos questions",
    faq=[("Mes participants doivent-ils installer une application ?", "Non. Ils s’inscrivent depuis un simple lien et reçoivent leurs messages sur WhatsApp."),
         ("Puis-je prendre seulement le système, sans photo ni vidéo ?", "Oui, c’est le Pack Événement Essentiel. Vous pouvez aussi réserver uniquement la couverture média."),
         ("Combien de temps faut-il pour tout mettre en place ?", "[À compléter : délai de mise en place recommandé.]"),
         ("Comment se passe le paiement ?", "[À compléter : acompte, solde, modes de paiement.]")],
    finalTitle="Parlons de votre prochain événement.", finalText="Dites-nous la date, le lieu et le nombre de participants attendus. Nous revenons vers vous avec une proposition.",
    floatWa="WhatsApp", floatContact="Nous écrire",
),
"en": dict(
    eyebrow="Stories That Connect. Solutions That Work.",
    h1a="Your event:",
    rot=["a full room, with the right audience.", "tickets sold via MonCash, stress-free.", "zero chaos at the door.",
         "no attendee left behind.", "images you’ll be proud of."],
    lead="Online registration, MonCash / NatCash ticketing, WhatsApp confirmations, check-in at the door, photo & video coverage and a final report. One team handles it all, before, during and after.",
    ctaWa="Message us on WhatsApp", ctaForm="Get a quote", ctaHow="See how it works",
    reel="[ Video showreel 30–60 s ]", reelLabel="BiZ Insider showreel", fWa="Registration confirmed", fWaSub="Sent on WhatsApp", fLive="checked in", fLiveSub="live", fTk="Ticket validated", fTkSub="VIP · Door 1",
    trust="System already used for Bwat Sekrèm Talks",
    trustStats=[("374", "registered"), ("188", "checked in"), ("675", "messages sent")],
    howEyebrow="How it works", howTitle="You host. We handle the rest.",
    howLead="Three steps, one point of contact. Here is what your attendees experience, and what you see on your side.",
    how=[
        dict(tag="Before the event", title="Registrations run themselves",
             text="A branded registration page. Every attendee gets a WhatsApp confirmation. When seats run out, the waitlist takes over.",
             points=["Online form", "Automatic WhatsApp confirmation", "Reminders & waitlist"]),
        dict(tag="On the day", title="A fast welcome, a team that films",
             text="At the door, each attendee is checked in within seconds. Meanwhile, our photographers and videographers capture the key moments.",
             points=["Door check-in", "Live attendance", "Professional photo & video"]),
        dict(tag="After", title="Real results, images to share",
             text="Attendees receive their certificate. You receive the photos, the highlight video and a full report of your event.",
             points=["Certificates sent", "Photos & video delivered", "Attendance report"]),
    ],
    mForm=dict(title="Registration — Business Forum 2026", name="Full name", phone="WhatsApp", btn="Register"),
    mWa=dict(head="BiZ Events", msg="Hi Nadia Your registration for Business Forum 2026 is confirmed. See you Saturday at 9 am. Show this message at the door.", time="09:41", reply="Thanks!"),
    mDash=dict(title="Dashboard", live="Live", reg="Registered", here="Checked in", rate="Attendance rate", recent="Latest arrivals"),
    proofEyebrow="The proof", proofTitle="Bwat Sekrèm Talks: one system, hundreds of attendees.",
    proofText="Registrations, confirmations, waitlist, check-in, certificates and follow-up for every attendee: all designed and run by our team.",
    proofCta="Read the case study →",
    quote="[ Testimonial from the Bwat Sekrèm lead: one or two sentences about the result. ]", quoteWho="[Name]", quoteRole="[Role], Bwat Sekrèm",
    photosPh="[ Photo ]",
    pkEyebrow="Our packages", pkTitle="Pick your starting point.", pkLead="Every package adapts to your event. The first call is free.",
    pkAll="See all packages and FAQ →",
    svcEyebrow="Also", svcTitle="For businesses, all year round.",
    svc=[("media", "Photo & video", "Reports, portraits and event coverage."),
         ("prod", "Productions", "Interviews, mini-documentaries and commercials."),
         ("digital", "CRM & automation", "Customer follow-up, WhatsApp reminders and dashboards."),
         ("corp", "Communications", "Brand image, institutional and internal content.")],
    faqTitle="Your questions",
    faq=[("Do attendees need to install an app?", "No. They register from a simple link and receive their messages on WhatsApp."),
         ("Can I get only the system, without photo or video?", "Yes, that’s the Essential Event Package. You can also book media coverage only."),
         ("How long does setup take?", "[To complete: recommended setup lead time.]"),
         ("How does payment work?", "[To complete: deposit, balance, payment methods.]")],
    finalTitle="Let’s talk about your next event.", finalText="Tell us the date, the venue and how many attendees you expect. We’ll get back to you with a proposal.",
    floatWa="WhatsApp", floatContact="Contact us",
),
}

WA_ICON = '<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.2-.4.3-.4.8-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.3-.2-.5-.3z"/></svg>'

def price_html(t, p):
    if p["price"]:
        return f'<span class="from">{e(t["pkFrom"])}</span><b>{e(p["price"])}</b><span class="per">{e(p["per"])}</span>'
    return f'<b>{e(t["pkQuote"])}</b><span class="per">{e(p["per"])}</span>'

def wa_link(lang):
    if not CONTACT["whatsapp"]:
        return None
    from urllib.parse import quote
    return f'https://wa.me/{CONTACT["whatsapp"]}?text={quote(T[lang]["msgIntro"])}'

def quote_html(h):
    q = h.get("quote") or ""
    if not q or q.startswith("["):
        return ""
    return f'<figure class="quote"><blockquote>{e(q)}</blockquote><figcaption><b>{e(h["quoteWho"])}</b> · {e(h["quoteRole"])}</figcaption></figure>'

def home(lang):
    t = T[lang]; h = HOME[lang]; me = PAGES["home"][lang]
    wa = wa_link(lang)
    cta_main = (f'<a class="btn btn-gold" href="{e(wa)}" target="_blank" rel="noopener">{WA_ICON}<span>{e(h["ctaWa"])}</span></a>' if wa
                else f'<a class="btn btn-gold" href="#contact">{e(h["ctaForm"])}</a>')
    trust = "".join(f'<li><b>{n}</b> {e(l)}</li>' for n, l in h["trustStats"])
    f, w, d = h["mForm"], h["mWa"], h["mDash"]
    mocks = [
        f'''<div class="mock mock-form" aria-hidden="true">
<div class="mf-top"><span class="biz sm"><span>B</span><span class="i"><span class="dot"></span><span class="stem"></span></span><span>Z</span></span></div>
<b class="mf-title">{e(f["title"])}</b>
<span class="mf-l">{e(f["name"])}</span><span class="mf-in">Nadia J.</span>
<span class="mf-l">{e(f["phone"])}</span><span class="mf-in">+509 •••• ••••</span>
<span class="mf-btn">{e(f["btn"])}</span>
</div>''',
        f'''<div class="mock mock-wa" aria-hidden="true">
<div class="wa-head"><span class="wa-av">B</span><b>{e(w["head"])}</b></div>
<div class="wa-body"><p class="bub in">{e(w["msg"])}<span class="tm">{w["time"]}</span></p><p class="bub out">{e(w["reply"])}<span class="tm">{w["time"]} ✓✓</span></p></div>
</div>''',
        f'''<div class="mock mock-dash" aria-hidden="true">
<div class="md-h"><b>{e(d["title"])}</b><span class="live">{e(d["live"])}</span></div>
<div class="md-k"><div><b>374</b><span>{e(d["reg"])}</span></div><div><b>188</b><span>{e(d["here"])}</span></div></div>
<div class="md-bar"><span>{e(d["rate"])}</span><div><i style="width:50%"></i></div></div>
<span class="md-r">{e(d["recent"])}</span>
<ul class="md-list"><li><i></i>Participant #188</li><li><i></i>Participant #187</li><li><i></i>Participant #186</li></ul>
</div>''',
    ]
    how = "\n".join(f'''<li class="how-step">
<div class="how-txt"><span class="how-tag">0{i+1} · {e(s["tag"])}</span><h3>{e(s["title"])}</h3><p>{e(s["text"])}</p>
<ul class="checks">{"".join(f'<li>{svg("check", "#B45309", 18)}<span>{e(p)}</span></li>' for p in s["points"])}</ul></div>
<div class="how-vis">{mocks[i]}</div>
</li>''' for i, s in enumerate(h["how"]))
    photos = "".join(f'<img src="{root_of(me)}assets/img/{n}-sm.jpg" srcset="{root_of(me)}assets/img/{n}-sm.jpg 700w, {root_of(me)}assets/img/{n}.jpg 1600w" sizes="(max-width:720px) 100vw, 33vw" alt="{e(alt)}" loading="lazy" width="700" height="467">' for n, alt in PHOTOS[lang][:3])
    plans = []
    for i, p in enumerate(t["packages"][:3]):
        opt = {0: 1, 1: 0, 2: 2}[i]
        badge = f'<span class="badge">{e(t["pkPopular"])}</span>' if p["popular"] else ""
        items = "".join(f'<li>{svg("check", "#B45309", 18)}<span>{e(x)}</span></li>' for x in p["items"][:4])
        plans.append(f'''<article class="plan{' plan-pop' if p["popular"] else ''}">
{badge}<h3 class="plan-h">{e(p["name"])}</h3><p class="pdesc">{e(p["desc"])}</p>
<div class="price">{price_html(t, p)}</div>
<ul class="checks">{items}</ul>
<a class="btn {'btn-gold' if p["popular"] else 'btn-navy'}" href="#contact-{opt}">{e(t["pkCta"])}</a>
</article>''')
    svc = "".join(f'<div class="mini"><div class="ico sm">{svg(k, size=22)}</div><div><h3>{e(a)}</h3><p>{e(b)}</p></div></div>' for k, a, b in h["svc"])
    faq = "\n".join(f'<details><summary>{e(q)}</summary><p>{e(a)}</p></details>' for q, a in h["faq"] if not a.startswith("["))
    options = "".join(f"<option>{e(o)}</option>" for o in t["options"])
    phone = e(CONTACT["phone_display"] or t["phoneFallback"])
    email_html = f'<a href="mailto:{e(CONTACT["email"])}">{e(CONTACT["email"])}</a>' if CONTACT["email"] else ""
    float_btn = (f'<a class="float-wa" href="{e(wa)}" target="_blank" rel="noopener" aria-label="{e(h["ctaWa"])}">{WA_ICON}<span>{e(h["floatWa"])}</span></a>' if wa
                 else f'<a class="float-wa" href="#contact">{WA_ICON}<span>{e(h["floatContact"])}</span></a>')
    body = f'''<section class="hero" id="top">
<div class="wrap">
<div class="col">
<div class="eyebrow rec" lang="en"><span class="rec-dot" aria-hidden="true"></span>{e(h["eyebrow"])}</div>
<h1>{e(h["h1a"])} <span class="sr-only">{e(" ".join(h["rot"]))}</span><span class="rot" aria-hidden="true">{"".join(f'<span class="rot-i{" on" if i == 0 else ""}"><span>{e(x)}</span></span>' for i, x in enumerate(h["rot"]))}</span></h1>
<p class="lead">{e(h["lead"])}</p>
<div class="actions">{cta_main}<a class="btn btn-ghost" href="#comment">{e(h["ctaHow"])}</a></div>
</div>
<div class="col reel-col">
<div class="stage">
<span class="sun" aria-hidden="true"></span><span class="dots-bg" aria-hidden="true"></span>
<div class="reel"><video autoplay muted loop playsinline preload="metadata" poster="{root_of(me)}assets/img/bst-certificats.jpg" aria-label="{e(h["reelLabel"])}"><source src="{root_of(me)}assets/showreel.mp4" type="video/mp4"></video></div>
<div class="float f-wa" aria-hidden="true"><span class="f-ico wa">{WA_ICON}</span><span><b>{e(h["fWa"])}</b><small>{e(h["fWaSub"])}</small></span></div>
<div class="float f-live" aria-hidden="true"><b>188</b><span><i></i>{e(h["fLive"])} · {e(h["fLiveSub"])}</span></div>
<div class="float f-tk" aria-hidden="true"><span class="f-qr"><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i></span><span><b>{e(h["fTk"])}</b><small>{e(h["fTkSub"])}</small></span><span class="f-ok">✓</span></div>
</div>
</div>
</div>
<div class="wrap trust"><span>{e(h["trust"])}</span><ul>{trust}</ul></div>
</section>
<section id="comment">
<div class="wrap">
<div class="head center"><span class="eyebrow">{e(h["howEyebrow"])}</span><h2>{e(h["howTitle"])}</h2><p class="lead">{e(h["howLead"])}</p></div>
<ol class="how">
{how}
</ol>
</div>
</section>
<section class="case" id="preuve">
{proof_html(lang, f' <a class="more" href="{rel(me, PAGES["work"][lang])}">{e(h["proofCta"])}</a>')}
<div class="wrap">{quote_html(h)}</div>
<div class="wrap photos">{photos}</div>
</section>
<section class="services" id="forfaits">
<div class="wrap">
<div class="head center"><span class="eyebrow">{e(h["pkEyebrow"])}</span><h2>{e(h["pkTitle"])}</h2><p class="lead">{e(h["pkLead"])}</p></div>
<div class="plans plans-3">
{"".join(plans)}
</div>
<p class="center-link"><a class="dark-link" href="{rel(me, PAGES["packages"][lang])}">{e(h["pkAll"])}</a></p>
</div>
</section>
<section id="services">
<div class="wrap">
<div class="head"><span class="eyebrow">{e(h["svcEyebrow"])}</span><h2>{e(h["svcTitle"])}</h2></div>
<div class="minis">{svc}</div>
</div>
</section>
<section class="services">
<div class="wrap narrow">
<h2>{e(h["faqTitle"])}</h2>
<div class="faq">
{faq}
</div>
</div>
</section>
<section class="contact" id="contact">
<div class="wrap">
<div class="col" style="flex-basis:380px"><span class="eyebrow">Contact</span><h2>{e(h["finalTitle"])}</h2><p class="lead">{e(h["finalText"])}</p>
{cta_main if wa else ""}
<div class="info"><a href="tel:+{e(CONTACT["whatsapp"])}">{phone}</a>{email_html}<span>{e(t["city"])}</span></div></div>
<form id="quote" data-email="{e(CONTACT["email"])}" data-wa="{e(CONTACT["whatsapp"])}" data-intro="{e(t["msgIntro"])}" data-subject="{e(t["msgSubject"])}">
<div class="row"><label>{e(t["fName"])}<input name="name" type="text" autocomplete="name" required></label><label>{e(t["fCompany"])}<input name="company" type="text" autocomplete="organization"></label></div>
<div class="row"><label>{e(t["fPhone"])}<input name="phone" type="tel" autocomplete="tel"></label><label>{e(t["fService"])}<select name="service">{options}</select></label></div>
<label>{e(t["fProject"])}<textarea name="project" rows="4"></textarea></label>
<button class="btn btn-navy" type="submit">{e(t["fSend"])}</button>
</form>
</div>
</section>
{float_btn}'''
    return layout(lang, "home", t["homeTitle"], t["homeDesc"], body)


def packages(lang):
    t = T[lang]; me = PAGES["packages"][lang]; home_ = PAGES["home"][lang]
    cards = []
    for i, p in enumerate(t["packages"]):
        badge = f'<span class="badge">{e(t["pkPopular"])}</span>' if p["popular"] else ""
        items = "".join(f'<li>{svg("check", "#B45309", 18)}<span>{e(x)}</span></li>' for x in p["items"])
        # index de l'option correspondante dans le formulaire de contact
        opt = {0: 1, 1: 0, 2: 2, 3: 3}.get(i, 5)
        cards.append(f'''<article class="plan{' plan-pop' if p["popular"] else ''}">
{badge}<h2>{e(p["name"])}</h2><p class="pdesc">{e(p["desc"])}</p>
<div class="price">{price_html(t, p)}</div>
<ul class="checks">{items}</ul>
<a class="btn {'btn-gold' if p["popular"] else 'btn-navy'}" href="{rel(me, home_, f"#contact-{opt}")}">{e(t["pkCta"])}</a>
</article>''')
    faq = "\n".join(f'<details><summary>{e(q)}</summary><p>{e(a)}</p></details>' for q, a in t["faq"] if not a.startswith("["))
    body = f'''{page_hero(t["pkEyebrow"], t["pkH1"], t["pkLead"])}
<section class="services"><div class="wrap">
<div class="plans">
{"".join(cards)}
</div>
<div class="custom"><div><h2>{e(t["customTitle"])}</h2><p class="lead">{e(t["customText"])}</p></div>
<a class="btn btn-gold" href="{rel(me, home_, "#contact-5")}">{e(t["customCta"])}</a></div>
</div></section>
<section><div class="wrap narrow">
<h2>{e(t["faqTitle"])}</h2>
<div class="faq">
{faq}
</div>
</div></section>'''
    return layout(lang, "packages", t["pkTitle"], t["pkDesc"], body)

def work(lang):
    t = T[lang]; me = PAGES["work"][lang]; home_ = PAGES["home"][lang]
    sol = "".join(f'<li>{svg("check", "#B45309", 18)}<span>{e(x)}</span></li>' for x in t["csSolution"])
    gallery = "".join(f'<img src="{root_of(me)}assets/img/{n}-sm.jpg" srcset="{root_of(me)}assets/img/{n}-sm.jpg 700w, {root_of(me)}assets/img/{n}.jpg 1600w" sizes="(max-width:720px) 100vw, 33vw" alt="{e(alt)}" loading="lazy" width="700" height="467">' for n, alt in PHOTOS[lang])
    body = f'''{page_hero(t["wkEyebrow"], t["wkH1"], t["wkLead"])}
<section class="services"><div class="wrap">
<div class="cs">
<div class="cs-main">
<span class="eyebrow">{e(t["csEyebrow"])}</span><h2>Bwat Sekrèm Talks</h2>
<dl class="meta"><div><dt>{e(t["csClient"])}</dt><dd>{e(t["csClientV"])}</dd></div><div><dt>{e(t["csType"])}</dt><dd>{e(t["csTypeV"])}</dd></div><div><dt>{e(t["csServices"])}</dt><dd>{e(t["csServicesV"])}</dd></div></dl>
<h3>{e(t["csChallengeT"])}</h3><p class="lead">{e(t["csChallenge"])}</p>
<h3>{e(t["csSolutionT"])}</h3><ul class="checks">{sol}</ul>
</div>
</div>
</div></section>
<section class="case" id="resultats">
{proof_html(lang)}
</section>
<section><div class="wrap">
<h2>{e(t["galleryTitle"])}</h2>
<div class="gallery">{gallery}</div>
</div></section>
<section class="case cta-band"><div class="wrap"><h2>{e(t["moreTitle"])}</h2><a class="btn btn-gold" href="{rel(me, home_, "#contact")}">{e(t["moreCta"])}</a></div></section>'''
    return layout(lang, "work", t["wkTitle"], t["wkDesc"], body)

def about(lang):
    t = T[lang]; me = PAGES["about"][lang]; home_ = PAGES["home"][lang]
    story = "".join(f'<p class="lead">{e(p)}</p>' for p in t["story"])
    values = "".join(f'<div class="val"><h3>{e(a)}</h3><p>{e(b)}</p></div>' for a, b in t["values"])
    how = "\n".join(f'<li><span class="n">0{i+1}</span><h3>{e(a)}</h3><p>{e(b)}</p></li>' for i, (a, b) in enumerate(t["how"]))
    team = "".join(f'<div class="member"><div class="avatar" aria-hidden="true"></div><b>{e(t["teamPh"])}</b><span>{e(t["teamRole"])}</span></div>' for _ in range(3))
    body = f'''{page_hero(t["abEyebrow"], t["abH1"], t["abLead"])}
<section><div class="wrap narrow">
<h2>{e(t["storyTitle"])}</h2>
<div class="story">{story}</div>
</div></section>
<section class="services"><div class="wrap">
<div class="head"><h2>{e(t["valuesTitle"])}</h2></div>
<div class="values">{values}</div>
</div></section>
<section><div class="wrap">
<div class="head"><h2>{e(t["howTitle"])}</h2></div>
<ol class="steps steps-4">
{how}
</ol>
</div></section>
<section class="case cta-band"><div class="wrap"><h2>{e(t["moreTitle"])}</h2><a class="btn btn-gold" href="{rel(me, home_, "#contact")}">{e(t["moreCta"])}</a></div></section>'''
    return layout(lang, "about", t["abTitle"], t["abDesc"], body)


SB_JS = "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.min.js"
QR_JS = "https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.min.js"
SCAN_JS = "https://cdn.jsdelivr.net/npm/html5-qrcode@2.3.8/html5-qrcode.min.js"

TK = {
    "fr": dict(shopT="Billetterie — BiZ Insider", shopD="Achetez vos billets d’événements avec MonCash ou NatCash. Billet avec QR code envoyé sur WhatsApp.",
               shopEy="Billetterie", shopH1="Vos billets, payés par MonCash ou NatCash.",
               shopLead="Choisissez votre billet, envoyez le paiement, recevez votre QR code sur WhatsApp.",
               orderT="Ma commande — BiZ Insider", ticketT="Mon billet — BiZ Insider", noscript="Activez JavaScript pour utiliser la billetterie."),
    "en": dict(shopT="Tickets — BiZ Insider", shopD="Buy event tickets with MonCash or NatCash. QR-code ticket sent on WhatsApp.",
               shopEy="Tickets", shopH1="Your tickets, paid with MonCash or NatCash.",
               shopLead="Pick your ticket, send the payment, get your QR code on WhatsApp.",
               orderT="My order — BiZ Insider", ticketT="My ticket — BiZ Insider", noscript="Enable JavaScript to use ticketing."),
}

def app_shell(lang, key, title, desc, page, hero=None, scripts=(SB_JS, QR_JS, "assets/billetterie.js"), noindex=False):
    k = TK[lang]
    top = page_hero(*hero) if hero else ""
    body = f'''{top}
<section class="services app-sec"><div class="wrap"><div id="app"><noscript><p class="note">{e(k["noscript"])}</p></noscript></div></div></section>'''
    return layout(lang, key, title, desc, body, page=page, scripts=scripts, noindex=noindex)

def tickets(lang):
    k = TK[lang]
    return app_shell(lang, "tickets", k["shopT"], k["shopD"], "shop", hero=(k["shopEy"], k["shopH1"], k["shopLead"]))

def order(lang):
    k = TK[lang]
    return app_shell(lang, "order", k["orderT"], k["shopD"], "order", noindex=True)

def ticket(lang):
    k = TK[lang]
    return app_shell(lang, "ticket", k["ticketT"], k["shopD"], "ticket", noindex=True)

ADMIN_ICONS = {
    "admin": "M3 9a3 3 0 0 0 0 6v3h18v-3a3 3 0 0 1 0-6V6H3z M14 6v12",
    "espace": "M4 5h16v15H4z M4 10h16 M8 3v4 M16 3v4",
    "page": "M3 4h18v16H3z M3 9h18 M9 9v11",
    "scan": "M4 4h6v6H4z M14 4h6v6h-6z M4 14h6v6H4z M14 14h2v2h-2z M18 18h2v2h-2z M14 18h2 M18 14h2",
    "people": "M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z M2 21a7 7 0 0 1 14 0 M17 11a3 3 0 1 0 0-6 M22 21a6 6 0 0 0-5-5.7",
    "organisateurs": "M4 21V5l8-3 8 3v16 M9 21v-5h6v5 M8 9h2 M14 9h2 M8 13h2 M14 13h2",
    "logout": "M15 4h4v16h-4 M10 8l-4 4 4 4 M6 12h10",
    "equipe-scan": "M4 7V4h3 M17 4h3v3 M20 17v3h-3 M7 20H4v-3 M8 12h8 M12 8v8",
    "crm": "M3 3v18h18 M7 15l4-4 3 3 5-6",
}
# Titre et sous-titre de chaque page de l'administration (la page « espace » change selon l'adresse : #page, #organisateurs)
ADMIN_HEADS = {
    "admin": ("Inscriptions", "Validez les paiements, suivez vos inscrits et envoyez vos messages."),
    "crm": ("CRM", "Tableau de bord, étapes des inscrits, fiches complètes et messages groupés."),
    "espace": ("Mes événements", "Créez vos événements, leurs inscriptions et leurs formulaires."),
    "page": ("Ma page", "La page publique de votre organisation : identité, textes et contacts."),
    "organisateurs": ("Organisateurs", "Les organisations sur BiZ et les personnes qui y ont accès."),
    "scan": ("Scanner", "Vérifiez les billets à l’entrée avec la caméra ou le code."),
    "equipe-scan": ("Scan et guichets", "Codes d’accès pour scanner à l’entrée et pour encaisser aux points de paiement : pas de compte à créer."),
    "people": ("Base nationale", "Toutes les personnes inscrites sur BiZ, tous organisateurs confondus."),
}

def admin_page(depth, page, title):
    root = "../" * depth
    def icon(k):
        return f'<svg class="ico" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="{ADMIN_ICONS[k]}"/></svg>'
    links = [("crm", "admin/crm/", "CRM", ""), ("admin", "admin/", "Inscriptions", ""), ("espace", "admin/evenements/", "Mes événements", ""),
             ("page", "admin/evenements/#page", "Ma page", " only-owner"), ("scan", "admin/scan/", "Scanner", ""), ("equipe-scan", "admin/evenements/#equipe-scan", "Scan et guichets", " only-manager"),
             ("people", "admin/participants/", "Base nationale", " only-super"), ("organisateurs", "admin/evenements/#organisateurs", "Organisateurs", " only-super")]
    nav = "\n".join(f'<a class="side-l{extra}" data-k="{k}" href="{root}{href}">{icon(k)}<span>{e(label)}</span></a>' for k, href, label, extra in links)
    heads = "{" + ",".join(f'"{k}":[{json.dumps(t)},{json.dumps(d)}]' for k, (t, d) in ADMIN_HEADS.items()) + "}"
    return f'''<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>{e(title)} — BiZ Insider</title>
<link rel="icon" href="{root}assets/favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Manrope:wght@400;500;600;700;800&display=swap">
<link rel="stylesheet" href="{root}{v("assets/style.css")}">
</head>
<body data-page="{page}" data-root="{root}" class="adm">
<div class="adm-shell">
<aside class="side" aria-label="Menu de l’administration">
<a class="brand side-brand" href="{root}admin/" aria-label="BiZ Insider — administration">
<span class="biz" aria-hidden="true"><span>B</span><span class="i"><span class="dot"></span><span class="stem"></span></span><span>Z</span></span>
<span class="sep" aria-hidden="true"></span><span class="media" aria-hidden="true">ESPACE</span></a>
<nav class="side-nav">
{nav}
</nav>
<div id="who" class="who side-foot"></div>
</aside>
<div class="adm-main">
<main id="main">
<div class="pg-head"><h1 id="pg-title">{e(ADMIN_HEADS[page][0])}</h1><p id="pg-sub">{e(ADMIN_HEADS[page][1])}</p></div>
<div id="app"><p class="note">Chargement…</p></div>
</main>
</div>
</div>
<script>
(function(){{var H={heads};function mark(){{var k=document.body.getAttribute('data-page'),hs=location.hash.slice(1);
if(k==='espace'&&(hs==='page'||hs==='organisateurs'||hs==='equipe-scan'))k=hs;
document.querySelectorAll('.side-l').forEach(function(a){{if(a.getAttribute('data-k')===k)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');}});
if(H[k]){{document.getElementById('pg-title').textContent=H[k][0];document.getElementById('pg-sub').textContent=H[k][1];document.title=H[k][0]+' — BiZ Insider';}}}}
mark();window.addEventListener('hashchange',mark);}})();
</script>
<script src="{SB_JS}"></script>
{f'<script src="{SCAN_JS}"></script>' if page == "scan" else ""}
<script src="{root}{v("assets/espace.js" if page == "espace" else "assets/crm.js" if page == "crm" else "assets/admin.js")}"></script>
<script src="{root}{v("assets/account.js")}"></script>
</body>
</html>
'''

# ---------------------------------------------------------------------------
# Pages clients en marque blanche
# La page reprend l'identité du client (couleurs, polices, logo, textes) et intègre l'inscription.
# Feuille de style : assets/client.css — formulaire : assets/billetterie.js (mode intégré).
# Ces pages restent en « noindex » et hors du menu tant que le client n'a pas donné son accord.
CLIENTS = {
    "cap-talent-lab": dict(
        name="Cap Talent Lab",
        logo="assets/clients/cap-talent-lab.jpg",              # logo couleur : icône de l'onglet et image de partage
        logo_white="assets/clients/cap-talent-lab-blanc.svg",  # logo blanc : barre de navigation et pied de page
        logo_ratio=505.53 / 203.14,                            # largeur / hauteur du logo blanc
        site=("captalentlab.com", "https://www.captalentlab.com/"),
        parent=("Zero Loss Consulting", "https://zeroloss-ht.com"),
        email="captalentlab@zeroloss-ht.com",
        phone=("+509 3136-9595", "+50931369595"),
        socials=[("Instagram", "https://instagram.com/captalentlab"), ("Facebook", "https://facebook.com/captalentlab"),
                 ("LinkedIn", "https://linkedin.com/company/captalentlab")],
        hero_img="assets/clients/ctl/hero.jpg",   # photo de fond du haut de page (site du client)
        # Galerie « en images » : photos de la 1re édition, reprises du site du client (fichier, texte FR, texte EN)
        gallery=[('entretien', 'Entretien entre un recruteur et un candidat', 'Interview between a recruiter and a candidate'),
                 ('recrute-1', 'Un candidat recruté pendant le salon', 'A candidate hired during the fair'),
                 ('entretien-stand', 'Entretien au stand d’une entreprise', 'Interview at a company booth'),
                 ('cadre-instagram', 'Une candidate pose dans le cadre photo de l’événement', 'A candidate poses in the event photo frame'),
                 ('recruteurs', 'L’équipe de recrutement d’une entreprise', 'A company’s hiring team'),
                 ('inscription', 'Inscription des candidats', 'Candidate registration'),
                 ('arrivee', 'Arrivée des candidats', 'Candidates arriving'),
                 ('public', 'Le public de la journée', 'The audience of the day'),
                 ('panel', 'Panel sur le marché du travail dans le Nord', 'Panel on the job market in the North'),
                 ('participants', 'Participants pendant une conférence', 'Participants during a talk'),
                 ('interview-presse', 'Interview pour la presse', 'Press interview'),
                 ('stand-tech', 'Stand d’une entreprise partenaire', 'A partner company’s booth'),
                 ('recrute-2', 'Une candidate recrutée pendant le salon', 'A candidate hired during the fair'),
                 ('cocktail-echange', 'Échanges pendant le cocktail de lancement', 'Conversations at the launch evening'),
                 ('cocktail', 'Cocktail de lancement', 'Launch evening'),
                 ('musique', 'Performance musicale de la soirée', 'Live music at the launch evening'),
                 ('hotesses', 'Hôtesses de l’événement', 'Event hostesses'),
                 ('equipe', 'L’équipe du Cap Talent Lab', 'The Cap Talent Lab team'),
                 ('echange', 'Échange entre participants', 'Participants talking'),
                 ('conference', 'Conférence dans la grande salle', 'Talk in the main hall')],
        # Partenaires de la 1re édition (logos repris du site du client, convertis en WebP légers)
        partners=[('fedex', 'FedEx'), ('haitibrand', 'HaitiBrand'), ('dodoz', 'Dodoz'), ('sagecapital', 'SageCapital'), ('bmf', 'BMF'), ('fatima-group', 'Fatima Group'), ('msc-grand-nord', 'MSC Grand Nord'), ('do-it-right', 'Do It Right'), ('propublic', 'ProPublic'), ('v-f', 'V&F'), ('fhadirn', 'FHADIRN'), ('bien-nettoyer', 'BIEN Nettoyer'), ('hgs', 'HGS — Haiti Green Solutions'), ('avis', 'AVIS'), ('tst', 'TST — Total Shipping & Transport'), ('tropiclean', 'TropiClean'), ('zeroloss-academy', 'ZeroLoss Academy'), ('maison-novella', 'Maison Novella'), ('agedetour', 'Agedetour'), ('coamco-haiti', 'COAMCO Haiti')],
        join=False,            # section « Talents & entreprises » (candidats et stands) : masquée, page consacrée aux participants et bénévoles
        bg_word=None,          # grand mot en filigrane derrière le titre (seulement sans photo de fond, ex. "TALENT LAB")
        theme={"navy": "#002548", "navy-mid": "#0D3460", "sky": "#30A1FC", "sky-light": "#A2C4DF",
               "accent": "#FF5D21", "accent-dk": "#E04A10", "pale": "#F0F5FC"},
        fonts=[("Poppins", "800", "assets/fonts/poppins-latin-800-normal.woff2"),
               ("Space Grotesk", "300 700", "assets/fonts/space-grotesk-latin-wght-normal.woff2"),
               ("DM Sans", "100 1000", "assets/fonts/dm-sans-latin-wght-normal.woff2")],
        # Textes repris du site du client (captalentlab.com) ; les chiffres sont ceux de sa 1re édition.
        fr=dict(
            title="Cap Talent Lab 2027 — Salon de l’emploi du Cap-Haïtien",
            desc="Cap Talent Lab 2027 : les 29 et 30 janvier à l’Hostellerie du Roi Christophe, Cap-Haïtien. Réservez votre place au salon de l’emploi du Grand Nord d’Haïti.",
            skip="Aller au contenu", nav_label="Navigation principale", lang_label="Langue",
            nav=[("L’histoire", "#apropos"), ("Chiffres", "#impact"), ("En images", "#galerie"), ("Édition 2027", "#edition-2027"),
                 ("Entreprises", "entreprises/"), ("Participer", "reserver/"), ("Bénévoles", "benevoles/")], cta=("Réserver", "reserver/"),
            eyebrow="Édition 2027 · 29–30 janvier 2027",
            h1=[("Là où les ", ""), ("talents", "em"), ("", "br"), ("rencontrent les", ""), ("", "br"), ("opportunités.", "ac")],
            meta=("Hostellerie du Roi Christophe · Cap-Haïtien", "Une initiative de Zero Loss Consulting"),
            hero_desc="Le premier salon de l’emploi structuré du Grand Nord. Une plateforme concrète pour connecter les jeunes professionnels aux entreprises qui recrutent.",
            # Boutons du haut de page : (texte, section, type d'inscription à présélectionner). Le premier est mis en avant.
            # La page est consacrée aux participants et aux bénévoles (pas d'inscription talents / entreprises ici).
            hero_cta=[("Réserver ma place", "reserver/", ""), ("Devenir bénévole", "benevoles/", "")],
            hero_more=[],
            stats_label="Bilan de la première édition",
            stats_cap="Bilan de la 1re édition · 23–24 janvier 2026",
            stats=[("+200", "Candidatures recueillies"), ("+100", "Candidats présélectionnés"),
                   ("+20", "Entreprises partenaires"), ("2", "Jours d’entretiens & d’ateliers")],
            about_ey="Le Cap Talent Lab", about_h2="Un dispositif structuré, pas juste un événement.",
            about=["Le <strong>Cap Talent Lab</strong> est la première plateforme dédiée à la connexion entre talents, entreprises et opportunités économiques dans le Grand Nord d’Haïti.",
                   "Face à l’instabilité qui affecte plusieurs régions du pays, le Grand Nord est devenu un point de convergence pour une jeunesse qualifiée et ambitieuse — un réservoir de compétences trop souvent invisible dans les dynamiques nationales.",
                   "Conçu et porté par <strong>Zero Loss Consulting</strong>, le Cap Talent Lab répond à une double réalité : des diplômés qui peinent à accéder aux entretiens, et des entreprises qui peinent à recruter les bons profils."],
            steps=[("Présélection rigoureuse", "Appel à candidatures, analyse de CV, entretiens et évaluation des compétences techniques et comportementales."),
                   ("Préparation des talents", "Ateliers pratiques, simulations d’entretiens, formation sur les attentes réelles du marché du travail."),
                   ("Rencontres directes", "Entretiens en continu avec les recruteurs et panel public sur le marché du travail dans le Nord.")],
            par_ey="Ils nous ont fait confiance", par_h2="Partenaires & sponsors",
            par_lead="Plus de 20 entreprises partenaires de recrutement ont participé activement aux entretiens lors de la première édition du Cap Talent Lab.",
            par_label="Logos des entreprises partenaires",
            gal_ey="Édition 2026", gal_h2="Une 1re édition réussie.", gal_note="Photos : Cap Talent Lab, 23–24 janvier 2026.",
            impact_ey="Impact", impact_h2="Une preuve que c’est possible.",
            impact_lead="Le Cap Talent Lab a démontré qu’il est possible de structurer la rencontre entre talents et entreprises dans le Grand Nord, de rendre visibles les compétences locales, et de créer un espace utile, concret et reproductible.",
            impact_pts=["Structurer la rencontre entre talents et entreprises", "Rendre visibles les compétences locales du Nord",
                        "Créer un espace utile, concret et reproductible à l’échelle nationale"],
            nums=[("", "60", "%+", "Des présélectionnés ont accédé à des entretiens", "%"),
                  ("", "100", "%", "Des présélectionnés ont bénéficié d’une préparation", "%"),
                  ("", "30", "–45%", "Des candidats ont obtenu une opportunité professionnelle", "+"),
                  ("+", "10", "", "Secteurs d’activité représentés parmi les entreprises", "◆")],
            nums_src="Chiffres de la 1re édition (janvier 2026), publiés par Cap Talent Lab.",
            join_ey="Talents & entreprises", join_h2="Inscrivez-vous.",
            join_lead="Vous cherchez une opportunité ou vous recrutez : votre inscription se fait ici, en quelques minutes. Vous recevez un billet avec QR code à présenter à l’entrée.",
            join_soon="Les inscriptions pour la prochaine édition ouvriront bientôt.",
            choose="Je m’inscris comme", noscript="Activez JavaScript pour vous inscrire.",
            # Sections ajoutées pour le public et les bénévoles (textes proposés par BiZ, à valider avec le client)
            visit_ey="Participer", visit_h2="Réservez votre place.",
            visit_lead="Le samedi 30 janvier, le Cap Talent Lab 2027 ouvre ses portes au grand public, à l’Hostellerie du Roi Christophe : 300 places pour les professionnels. Suivez 2 formations pratiques et passez des entrevues avec de grandes entreprises de différents secteurs. Les places sont limitées.",
            visit_note="La journée du vendredi 29 janvier est réservée aux 100 talents présélectionnés par Zero Loss Consulting.",
            visit_pts=["Réservez votre place et choisissez vos 2 ateliers : une réservation par personne",
                       "Confirmez votre réservation dans les 72 heures en suivant les instructions affichées",
                       "Votre billet avec QR code s’affiche dès la confirmation : présentez-le à l’entrée"],
            visit_soon="Les réservations ouvriront bientôt.",
            access_link="Déjà réservé ? Accéder à mon espace réservation →",
            vol_ey="Bénévoles", vol_h2="Rejoignez l’équipe.",
            vol_lead="Envie de contribuer au Cap Talent Lab ? Rejoignez l’équipe de bénévoles : accueil, orientation des participants, logistique. Proposez votre candidature pour l’édition 2027.",
            vol_pts=["Envoyez votre candidature avec le formulaire", "L’équipe examine chaque candidature et vous répond sur WhatsApp",
                     "Si votre candidature est retenue, vous recevez votre badge avec QR code"],
            vol_soon="Les candidatures de bénévoles ouvriront bientôt.",
            # Chapitre 4 : la 2e édition (textes proposés par BiZ, à valider avec le client)
            ed_ey="La 2e édition", ed_h2=("Édition 2027 :", "changer d’échelle."),
            ed_lead="Les 29 et 30 janvier 2027, le Cap Talent Lab revient à l’Hostellerie du Roi Christophe, à Cap-Haïtien, en plus grand : des keynote speakers, six ateliers pratiques, de nombreuses occasions de networking et davantage d’entretiens avec de grandes entreprises de différents secteurs.",
            ed_hl_label="Au programme de l’édition 2027",
            ed_hl=[("micro", "Keynote speakers", "Des dirigeants et experts reconnus prennent la parole."),
                   ("livre", "6 ateliers pratiques", "Des compétences concrètes, utiles tout de suite."),
                   ("reseau", "Networking", "De nombreuses occasions d’échanger et d’élargir votre réseau."),
                   ("mallette", "Entretiens", "Davantage d’entretiens avec de grandes entreprises de différents secteurs.")],
            ed_date="29 – 30 janvier 2027 · Hostellerie du Roi Christophe, Cap-Haïtien",
            key_h3="Intervenants annoncés prochainement", key_lead="Des dirigeants et experts reconnus prendront la parole lors des keynotes de l’édition 2027.",
            ws_ey="6 ateliers pratiques", ws_h2="Repartez avec des compétences concrètes.",
            ws_lead="Six ateliers pour apprendre ce que les entreprises attendent vraiment — et prendre une longueur d’avance.",
            ws=[("ia", "L’IA : décrocher un emploi et y exceller", "Utiliser l’IA pour trouver un poste, puis pour travailler plus vite et mieux : rédaction, analyse, organisation. Les compétences que les employeurs recherchent."),
                ("bulle", "Réussir son entretien, le jour même", "Les questions que posent les recruteurs présents au salon, et comment y répondre."),
                ("bouclier", "Sécurité et urgences : les métiers qui recrutent", "Secourisme, prévention, sécurité en entreprise : les postes et les formations pour y accéder."),
                ("casque", "Le service client, porte d’entrée vers l’emploi", "Banques, télécoms, aviation, hôtellerie : ce que les employeurs attendent dès le premier jour."),
                ("mallette", "Faire la différence en 30 secondes", "Présentation, posture, LinkedIn et WhatsApp pro : l’image qui ouvre les portes."),
                ("courbe", "Vendre : le métier qui embauche partout", "Commerce, distribution, banques : devenir commercial et faire carrière dans la vente.")],
            ws_cta=("Réserver ma place", "Devenir bénévole"), ws_note="Places limitées, sur réservation.",
            # Section pour les entreprises et sponsors (textes proposés par BiZ, à valider avec le client)
            co_ey="Entreprises & sponsors", co_h2="Recrutez les talents du Grand Nord.",
            co_lead="Rejoignez les entreprises partenaires du Cap Talent Lab 2027 : rencontrez des candidats présélectionnés et préparés, et donnez de la visibilité à votre marque auprès des jeunes professionnels de la région.",
            co_pts=[("Des candidats présélectionnés", "Profils analysés et évalués en amont : vous gagnez du temps sur vos recrutements."),
                    ("Des candidats préparés", "100 % des présélectionnés de la 1re édition ont bénéficié d’une préparation."),
                    ("Des entretiens sur place", "Rencontrez directement les talents pendant deux jours."),
                    ("La visibilité de votre marque", "Auprès des jeunes professionnels et des partenaires de l’événement.")],
            co_cta=("Devenir entreprise partenaire", "Écrire sur WhatsApp"),
            co_subject="Cap Talent Lab 2027 — entreprise partenaire",
            co_wa="Bonjour, notre entreprise souhaite participer au Cap Talent Lab 2027.",
            co_inst=("Stand, atelier, masterclass, parrainage : toutes les façons de participer.", "Voir l’offre entreprises →", "entreprises/"),
            f_tag="Salon de l’emploi · Grand Nord d’Haïti",
            f_desc="La première plateforme de connexion entre talents et entreprises dans le Grand Nord d’Haïti.",
            f_init="Une initiative de", f_nav="Navigation", f_contact="Contact",
            f_labels=("E-mail", "Téléphone", "Lieu", "Site officiel"), f_place="Hostellerie du Roi Christophe, Cap-Haïtien",
            f_powered="Inscriptions et billetterie propulsées par"),
        en=dict(
            title="Cap Talent Lab 2027 — Cap-Haïtien Job Fair",
            desc="Cap Talent Lab 2027: January 29–30 at the Hostellerie du Roi Christophe, Cap-Haïtien. Book your place at the job fair of Haiti’s Greater North.",
            skip="Skip to content", nav_label="Main navigation", lang_label="Language",
            nav=[("The story", "#apropos"), ("Figures", "#impact"), ("Gallery", "#galerie"), ("2027 edition", "#edition-2027"),
                 ("Companies", "companies/"), ("Attend", "book/"), ("Volunteers", "volunteers/")], cta=("Book", "book/"),
            eyebrow="2027 edition · January 29–30, 2027",
            h1=[("Where ", ""), ("talent", "em"), ("", "br"), ("meets", ""), ("", "br"), ("opportunity.", "ac")],
            meta=("Hostellerie du Roi Christophe · Cap-Haïtien", "An initiative of Zero Loss Consulting"),
            hero_desc="The first structured job fair in the Greater North. A concrete platform connecting young professionals with the companies that are hiring.",
            hero_cta=[("Book my place", "book/", ""), ("Become a volunteer", "volunteers/", "")],
            hero_more=[],
            stats_label="Results of the first edition",
            stats_cap="Results of the 1st edition · January 23–24, 2026",
            stats=[("+200", "Applications received"), ("+100", "Candidates shortlisted"),
                   ("+20", "Partner companies"), ("2", "Days of interviews & workshops")],
            about_ey="Cap Talent Lab", about_h2="A structured program, not just an event.",
            about=["<strong>Cap Talent Lab</strong> is the first platform dedicated to connecting talent, companies and economic opportunities in Haiti’s Greater North.",
                   "With instability affecting several regions of the country, the Greater North has become a meeting point for a qualified, ambitious young workforce — a pool of skills too often invisible at the national level.",
                   "Designed and led by <strong>Zero Loss Consulting</strong>, Cap Talent Lab responds to a double reality: graduates who struggle to get interviews, and companies that struggle to hire the right profiles."],
            steps=[("Rigorous shortlisting", "Call for applications, CV review, interviews and assessment of technical and behavioural skills."),
                   ("Talent preparation", "Hands-on workshops, mock interviews, training on what the job market really expects."),
                   ("Direct meetings", "Back-to-back interviews with recruiters and a public panel on the job market in the North.")],
            par_ey="They trusted us", par_h2="Partners & sponsors",
            par_lead="More than 20 recruiting partner companies took an active part in the interviews at the first edition of Cap Talent Lab.",
            par_label="Partner company logos",
            gal_ey="2026 edition", gal_h2="A successful 1st edition.", gal_note="Photos: Cap Talent Lab, January 23–24, 2026.",
            impact_ey="Impact", impact_h2="Proof that it can be done.",
            impact_lead="Cap Talent Lab has shown that it is possible to structure the meeting between talent and companies in the Greater North, to make local skills visible, and to create a space that is useful, concrete and replicable.",
            impact_pts=["Structure the meeting between talent and companies", "Make the North’s local skills visible",
                        "Create a useful, concrete space that can be replicated nationwide"],
            nums=[("", "60", "%+", "Of shortlisted candidates got interviews", "%"),
                  ("", "100", "%", "Of shortlisted candidates received preparation", "%"),
                  ("", "30", "–45%", "Of candidates obtained a professional opportunity", "+"),
                  ("+", "10", "", "Business sectors represented among the companies", "◆")],
            nums_src="Figures from the 1st edition (January 2026), published by Cap Talent Lab.",
            join_ey="Talent & companies", join_h2="Register.",
            join_lead="Looking for an opportunity, or hiring? You register here in a few minutes. You receive a QR-code ticket to show at the entrance.",
            join_soon="Registration for the next edition opens soon.",
            choose="I’m registering as", noscript="Enable JavaScript to register.",
            visit_ey="Attend", visit_h2="Book your place.",
            visit_lead="On Saturday, January 30, Cap Talent Lab 2027 opens to the public at the Hostellerie du Roi Christophe: 300 places for professionals. Attend 2 hands-on training workshops and interview with major companies from different sectors. Places are limited.",
            visit_note="Friday, January 29 is reserved for the 100 talents pre-selected by Zero Loss Consulting.",
            visit_pts=["Book your place and choose your 2 workshops: one booking per person",
                       "Confirm your booking within 72 hours by following the instructions shown",
                       "Your QR-code ticket appears once confirmed: show it at the entrance"],
            visit_soon="Bookings open soon.",
            access_link="Already booked? Open my booking space →",
            vol_ey="Volunteers", vol_h2="Join the team.",
            vol_lead="Want to contribute to Cap Talent Lab? Join the volunteer team: welcome desk, guiding attendees, logistics. Apply for the 2027 edition.",
            vol_pts=["Send your application with the form", "The team reviews every application and answers you on WhatsApp",
                     "If your application is accepted, you receive your badge with a QR code"],
            vol_soon="Volunteer applications open soon.",
            ed_ey="The 2nd edition", ed_h2=("2027 edition:", "scaling up."),
            ed_lead="On January 29 and 30, 2027, Cap Talent Lab returns to the Hostellerie du Roi Christophe in Cap-Haïtien, on a larger scale: keynote speakers, six hands-on workshops, numerous networking opportunities and more interviews with major companies from different sectors.",
            ed_hl_label="On the 2027 programme",
            ed_hl=[("micro", "Keynote speakers", "Recognised leaders and experts take the stage."),
                   ("livre", "6 hands-on workshops", "Concrete skills you can use right away."),
                   ("reseau", "Networking", "Numerous opportunities to connect and grow your network."),
                   ("mallette", "Interviews", "More interviews with major companies from different sectors.")],
            ed_date="January 29 – 30, 2027 · Hostellerie du Roi Christophe, Cap-Haïtien",
            key_h3="Speakers to be announced soon", key_lead="Recognised leaders and experts will deliver the keynotes of the 2027 edition.",
            ws_ey="6 hands-on workshops", ws_h2="Leave with concrete skills.",
            ws_lead="Six workshops to learn what companies really expect — and get a head start.",
            ws=[("ia", "AI: land a job and excel at it", "Use AI to find a position, then to work faster and better: writing, analysis, organisation. The skills employers are looking for."),
                ("bulle", "Ace your interview, the same day", "The questions asked by the recruiters at the fair, and how to answer them."),
                ("bouclier", "Safety and emergencies: the jobs that are hiring", "First aid, prevention, workplace safety: the positions and the training to get there."),
                ("casque", "Customer service, a gateway to employment", "Banks, telecoms, aviation, hospitality: what employers expect from day one."),
                ("mallette", "Make a difference in 30 seconds", "Presentation, posture, LinkedIn and professional WhatsApp: the image that opens doors."),
                ("courbe", "Selling: the job that hires everywhere", "Retail, distribution, banks: become a sales rep and build a career in sales.")],
            ws_cta=("Book my place", "Become a volunteer"), ws_note="Limited places, by reservation.",
            co_ey="Companies & sponsors", co_h2="Recruit the talent of the Greater North.",
            co_lead="Join the partner companies of Cap Talent Lab 2027: meet shortlisted, well-prepared candidates and raise your brand’s profile among the region’s young professionals.",
            co_pts=[("Shortlisted candidates", "Profiles reviewed and assessed in advance: you save time on hiring."),
                    ("Prepared candidates", "100% of shortlisted candidates at the 1st edition received preparation."),
                    ("On-site interviews", "Meet the talent in person over two days."),
                    ("Brand visibility", "Among young professionals and the event’s partners.")],
            co_cta=("Become a partner company", "Message us on WhatsApp"),
            co_subject="Cap Talent Lab 2027 — partner company",
            co_wa="Hello, our company would like to take part in Cap Talent Lab 2027.",
            co_inst=("Booth, workshop, masterclass, sponsorship: every way to take part.", "See the company offer →", "companies/"),
            f_tag="Job fair · Haiti’s Greater North",
            f_desc="The first platform connecting talent and companies in Haiti’s Greater North.",
            f_init="An initiative of", f_nav="Navigation", f_contact="Contact",
            f_labels=("Email", "Phone", "Location", "Official site"), f_place="Hostellerie du Roi Christophe, Cap-Haïtien",
            f_powered="Registration and ticketing powered by"),
    ),
}

# Icônes des ateliers (traits, couleur du texte)
CT_ICONS = {
    "ia": '<rect x="6" y="6" width="12" height="12" rx="2"/><path d="M10 10h4v4h-4zM9 2v4M15 2v4M9 18v4M15 18v4M2 9h4M2 15h4M18 9h4M18 15h4"/>',
    "bouclier": '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="M12 8v8M8 12h8"/>',
    "casque": '<path d="M4 15v-3a8 8 0 0 1 16 0v3"/><rect x="3" y="14" width="4" height="6" rx="1.5"/><rect x="17" y="14" width="4" height="6" rx="1.5"/>',
    "courbe": '<path d="M3 17l6-6 4 4 8-8"/><path d="M15 7h6v6"/>',
    "mallette": '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2M3 13h18"/>',
    "bulle": '<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.4A8 8 0 1 1 21 12z"/><path d="M8 11h8M8 14h5"/>',
    "micro": '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3M8 21h8"/>',
    "livre": '<path d="M2 5h6a4 4 0 0 1 4 4v12a3 3 0 0 0-3-3H2zM22 5h-6a4 4 0 0 0-4 4v12a3 3 0 0 1 3-3h7z"/>',
    "reseau": '<circle cx="12" cy="5" r="2.5"/><circle cx="5" cy="18" r="2.5"/><circle cx="19" cy="18" r="2.5"/><path d="M11 7.2l-4.7 8.6M13 7.2l4.7 8.6M7.5 18h9"/>',
    "personne": '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
}
def ct_icon(name, size=28):
    return (f'<svg aria-hidden="true" width="{size}" height="{size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" '
            f'stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">{CT_ICONS[name]}</svg>')

def client_page(slug):
    c = CLIENTS[slug]
    key = "client-" + slug
    def build(lang):
        k = c[lang]; me = PAGES[key][lang]; root = "../" * me.count("/")
        fr_href = rel(me, PAGES[key]["fr"]); en_href = rel(me, PAGES[key]["en"])
        theme = ";".join(f"--{name}:{value}" for name, value in c["theme"].items())
        faces = "".join(
            f"@font-face{{font-family:'{fam}';font-style:normal;font-weight:{weight};font-display:swap;src:url('{root}{path}') format('woff2')}}"
            for fam, weight, path in c["fonts"])
        preload = "".join(f'<link rel="preload" href="{root}{path}" as="font" type="font/woff2" crossorigin>\n' for _, _, path in c["fonts"])
        logo = root + c["logo_white"]
        def logo_img(cls, height):
            return f'<img{cls} src="{logo}" alt="{e(c["name"])}" width="{round(height * c["logo_ratio"])}" height="{height}">'
        parts = {"br": lambda t: "<br>", "em": lambda t: f"<em>{e(t)}</em>", "ac": lambda t: f'<span class="ac">{e(t)}</span>', "": e}
        h1 = "".join(parts[kind](txt) for txt, kind in k["h1"])
        dots = '<span class="ct-dots" aria-hidden="true"><i></i><i></i><i></i></span>'
        nav = "".join(f'<a class="ct-l" href="{href}">{e(label)}</a>' for label, href in k["nav"])
        foot_nav = "".join(f'<li><a href="{href}">{e(label)}</a></li>' for label, href in k["nav"])
        def hero_btn(i, label, href, pick):
            cls = "ct-btn-primary" if i == 0 else "ct-btn-ghost"
            return f'<a class="ct-btn {cls}" href="{href}"' + (f' data-pick="{pick}"' if pick else "") + f">{e(label)}</a>"
        cta = "".join(hero_btn(i, *item) for i, item in enumerate(k["hero_cta"]))
        more = " · ".join(f'{e(question)} <a href="{href}">{e(label)}</a>' for question, label, href in k["hero_more"])
        def steps_list(items):
            return '<ol class="ct-pts ct-pts-n">' + "".join(f"<li>{e(item)}</li>" for item in items) + "</ol>"
        stats = "".join(f'<div class="ct-stat"><b>{e(n)}</b><span>{e(label)}</span></div>' for n, label in k["stats"])
        about = "".join(f"<p>{p}</p>" for p in k["about"])   # textes du fichier, avec <strong>
        steps = "".join(f'<li class="ct-step"><span class="n" aria-hidden="true">{i:02d}</span><div><b>{e(t)}</b><p>{e(d)}</p></div></li>'
                        for i, (t, d) in enumerate(k["steps"], 1))
        pts = "".join(f"<li>{e(p)}</li>" for p in k["impact_pts"])
        def big(before, n, after):
            return (f"<em>{e(before)}</em>" if before else "") + e(n) + (f"<em>{e(after)}</em>" if after else "")
        nums = "".join(f'<div class="ct-num"><b>{big(a, n, b)}</b><span>{e(label)}</span><i aria-hidden="true">{e(ghost)}</i></div>'
                       for a, n, b, label, ghost in k["nums"])
        lab = k["f_labels"]
        contact = (f'<li><small>{e(lab[0])}</small><a href="mailto:{c["email"]}">{e(c["email"])}</a></li>'
                   f'<li><small>{e(lab[1])}</small><a href="tel:{c["phone"][1]}">{e(c["phone"][0])}</a></li>'
                   f'<li><small>{e(lab[2])}</small>{e(k["f_place"])}</li>'
                   f'<li><small>{e(lab[3])}</small><a href="{c["site"][1]}" rel="noopener">{e(c["site"][0])}</a></li>')
        socials = "".join(f'<a href="{href}" rel="noopener">{e(name)}</a>' for name, href in c["socials"])
        gallery = ""
        if c.get("gallery"):
            idx = 0 if lang == "fr" else 1
            # Photos originales du client (480 px) : affichées petites, jamais agrandies, pour rester nettes
            figs = "".join(f'<figure><img src="{root}assets/clients/ctl/{f}.jpg" alt="{e(alts[idx])}" width="480" height="320" loading="lazy" decoding="async"></figure>'
                           for f, *alts in c["gallery"])
            gallery = (f'<section class="ct-sec" id="galerie"><p class="ct-eyebrow">{e(k["gal_ey"])}</p><h2>{e(k["gal_h2"])}</h2>'
                       f'<div class="ct-gallery reveal">{figs}</div><p class="ct-src">{e(k["gal_note"])}</p></section>')
        # Ruban de logos qui défile : la liste est répétée deux fois pour une boucle sans saut (la copie est cachée aux lecteurs d'écran)
        partners = ""
        if c.get("partners"):
            def logos(hidden):
                return "".join(f'<li><img src="{root}assets/clients/ctl/partenaires/{f}.webp" alt="{"" if hidden else e(n)}" decoding="async"></li>'
                               for f, n in c["partners"])
            partners = (f'<section class="ct-sec ct-pale" id="partenaires"><p class="ct-eyebrow">{e(k["par_ey"])}</p><h2>{e(k["par_h2"])}</h2>'
                        f'<p class="ct-lead ct-par-lead">{e(k["par_lead"])}</p>'
                        f'<div class="ct-marquee" role="region" aria-label="{e(k["par_label"])}"><div class="ct-track">'
                        f'<ul>{logos(False)}</ul><ul aria-hidden="true">{logos(True)}</ul></div></div></section>\n')
        join = ""
        if c.get("join"):
            join = (f'<section class="ct-sec ct-pale" id="inscription"><div class="ct-join-hd"><p class="ct-eyebrow">{e(k["join_ey"])}</p>'
                    f'<h2>{e(k["join_h2"])}</h2><p>{e(k["join_lead"])}</p></div>'
                    f'<div id="app" data-reg="candidat,stand" data-soon="{e(k["join_soon"])}"></div></section>\n')
        edition = ""
        if "ws" in k:
            highlights = "".join(f'<li><span class="ct-hl-ico">{ct_icon(ico, 26)}</span><b>{e(t)}</b><span>{e(d)}</span></li>'
                                 for ico, t, d in k["ed_hl"])
            shops = "".join(f'<li class="ct-ws reveal"><span class="ct-ws-n" aria-hidden="true">{i:02d}</span>'
                            f'<span class="ct-ws-ico">{ct_icon(ico)}</span><h3>{e(t)}</h3><p>{e(d)}</p></li>'
                            for i, (ico, t, d) in enumerate(k["ws"], 1))
            edition = (f'<section class="ct-sec ct-turn" id="edition-2027"><span class="ct-turn-year" aria-hidden="true">2027</span>'
                       f'<div class="ct-turn-in reveal"><p class="ct-eyebrow">{e(k["ed_ey"])}</p>'
                       f'<h2>{e(k["ed_h2"][0])} <span class="ac">{e(k["ed_h2"][1])}</span></h2>'
                       f'<p class="ct-turn-date">{e(k["ed_date"])}</p><p class="ct-lead">{e(k["ed_lead"])}</p>'
                       f'<ul class="ct-hl" aria-label="{e(k["ed_hl_label"])}">{highlights}</ul></div>'
                       f'<div class="ct-keys reveal"><span class="ct-keys-ico">{ct_icon("micro", 30)}</span><div><h3>{e(k["key_h3"])}</h3><p>{e(k["key_lead"])}</p></div></div></section>\n'
                       f'<section class="ct-sec ct-wsec" id="ateliers"><div class="ct-ws-hd reveal"><p class="ct-eyebrow">{e(k["ws_ey"])}</p>'
                       f'<h2>{e(k["ws_h2"])}</h2><p class="ct-lead">{e(k["ws_lead"])}</p></div><ol class="ct-ws-grid">{shops}</ol>'
                       f'<div class="ct-ws-cta reveal"><a class="ct-btn ct-btn-primary" href="#participer">{e(k["ws_cta"][0])}</a>'
                       f'<a class="ct-btn ct-btn-line" href="{"benevoles/" if lang == "fr" else "volunteers/"}">{e(k["ws_cta"][1])}</a><span>{e(k["ws_note"])}</span></div></section>\n')
        companies = ""
        if "co_pts" in k:
            cards = "".join(f'<li class="reveal"><span class="ct-co-ico">{ct_icon(ico, 24)}</span><b>{e(t)}</b><span>{e(d)}</span></li>'
                            for ico, (t, d) in zip(("bouclier", "livre", "bulle", "courbe"), k["co_pts"]))
            mail = f'mailto:{c["email"]}?subject={quote(k["co_subject"])}'
            wa = f'https://wa.me/{c["phone"][1].lstrip("+")}?text={quote(k["co_wa"])}'
            companies = (f'<section class="ct-sec ct-pale" id="entreprises"><div class="ct-grid2">'
                         f'<div class="reveal"><p class="ct-eyebrow">{e(k["co_ey"])}</p><h2>{e(k["co_h2"])}</h2><p class="ct-lead">{e(k["co_lead"])}</p>'
                         f'<div class="ct-co-cta"><a class="ct-btn ct-btn-primary" href="{e(mail)}">{e(k["co_cta"][0])}</a>'
                         f'<a class="ct-btn ct-btn-line" href="{e(wa)}" rel="noopener">{e(k["co_cta"][1])}</a></div>'
                         + (f'<p class="ct-co-inst">{e(k["co_inst"][0])} <a href="{k["co_inst"][2]}">{e(k["co_inst"][1])}</a></p>' if "co_inst" in k else "") + '</div>'
                         f'<ul class="ct-co">{cards}</ul></div></section>\n')
        hero_cls = "ct-hero has-img" if c["hero_img"] else "ct-hero"
        hero_style = f''' style="background-image:url('{root}{c["hero_img"]}')"''' if c["hero_img"] else ""
        return f'''<!doctype html>
<html lang="{T[lang]["htmllang"]}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{e(k["title"])}</title>
<meta name="description" content="{e(k["desc"])}">
<meta name="robots" content="noindex">
<link rel="canonical" href="{SITE_URL}/{me}">
<link rel="alternate" hreflang="fr" href="{SITE_URL}/{PAGES[key]["fr"]}">
<link rel="alternate" hreflang="en" href="{SITE_URL}/{PAGES[key]["en"]}">
<meta property="og:title" content="{e(k["title"])}">
<meta property="og:description" content="{e(k["desc"])}">
<meta property="og:image" content="{SITE_URL}/{c["logo"]}">
<meta property="og:url" content="{SITE_URL}/{me}">
<meta name="theme-color" content="{c["theme"]["navy"]}">
<link rel="icon" href="{root}{c["logo"]}">
{preload}<style>{faces}</style>
<link rel="stylesheet" href="{root}{v("assets/client.css")}">
</head>
<body class="ct" style="{theme}" data-page="shop" data-root="{root}" data-org="{slug}" data-inline data-single data-choose="{e(k["choose"])}">
<a class="ct-skip" href="#main">{e(k["skip"])}</a>
<div class="ct-progress" aria-hidden="true"><i></i></div>
<header class="ct-nav">
<a class="ct-logo" href="#top">{logo_img("", 36)}</a>
<nav class="ct-links" aria-label="{e(k["nav_label"])}">
{nav}
<span class="ct-lang" role="group" aria-label="{e(k["lang_label"])}">
<a href="{fr_href}" lang="fr" hreflang="fr"{' aria-current="true"' if lang == "fr" else ''}>FR</a>
<a href="{en_href}" lang="en" hreflang="en"{' aria-current="true"' if lang == "en" else ''}>EN</a>
</span>
<a class="ct-cta" href="{k["cta"][1]}">{e(k["cta"][0])}</a>
</nav>
</header>
<main id="main">
<section class="{hero_cls}" id="top"{hero_style}>
{f'<div class="ct-hero-bg" aria-hidden="true">{e(c["bg_word"])}</div>' if c["bg_word"] and not c["hero_img"] else ""}
<p class="ct-hero-eyebrow">{dots}{e(k["eyebrow"])}{dots}</p>
<h1>{h1}</h1>
<div class="ct-hero-bottom">
<div>
<p class="ct-hero-meta"><b>{e(k["meta"][0])}</b><span>{e(k["meta"][1])}</span></p>
<div class="ct-hero-cta">{cta}</div>
{f'<p class="ct-hero-more">{more}</p>' if more else ""}
</div>
<p class="ct-hero-desc">{e(k["hero_desc"])}</p>
</div>
</section>
<section class="ct-sec ct-pale" id="apropos">
<div class="ct-grid2">
<div class="ct-text reveal"><p class="ct-eyebrow">{e(k["about_ey"])}</p><h2>{e(k["about_h2"])}</h2>{about}</div>
<ol class="ct-steps">{steps}</ol>
</div>
</section>
<section class="ct-stats" aria-label="{e(k["stats_label"])}">
<p class="ct-stats-cap">{e(k["stats_cap"])}</p>
<div class="ct-stats-grid">{stats}</div>
</section>
<section class="ct-sec" id="impact">
<div class="ct-grid2">
<div><p class="ct-eyebrow">{e(k["impact_ey"])}</p><h2>{e(k["impact_h2"])}</h2><p class="ct-lead">{e(k["impact_lead"])}</p><ul class="ct-pts">{pts}</ul></div>
<div class="reveal"><div class="ct-nums">{nums}</div><p class="ct-src">{e(k["nums_src"])}</p></div>
</div>
</section>
{partners}{gallery}
{edition}{companies}{join}<section class="ct-sec ct-pale" id="participer">
<div class="ct-grid2">
<div><p class="ct-eyebrow">{e(k["visit_ey"])}</p><h2>{e(k["visit_h2"])}</h2><p class="ct-lead">{e(k["visit_lead"])}</p><p class="ct-note">{e(k["visit_note"])}</p>{steps_list(k["visit_pts"])}<p class="ct-access"><a href="{root}{"billetterie/commande/" if lang == "fr" else "en/tickets/order/"}?o={slug}">{e(k["access_link"])}</a></p></div>
<div class="ct-reg" data-reg="participant" data-soon="{e(k["visit_soon"])}"></div>
</div>
</section>
<section class="ct-sec ct-dark" id="benevoles">
<div class="ct-grid2">
<div><p class="ct-eyebrow">{e(k["vol_ey"])}</p><h2>{e(k["vol_h2"])}</h2><p class="ct-lead">{e(k["vol_lead"])}</p>{steps_list(k["vol_pts"])}</div>
<div class="ct-reg" data-reg="benevole" data-soon="{e(k["vol_soon"])}"></div>
</div>
</section>
</main>
<footer class="ct-footer">
<div class="ct-footer-top">
<div>
{logo_img(' class="ct-footer-logo"', 92)}
<span class="tag">{e(k["f_tag"])}</span>
<p>{e(k["f_desc"])}</p>
<div class="ct-init"><span>{e(k["f_init"])}</span><a href="{c["parent"][1]}" rel="noopener">{e(c["parent"][0])}</a></div>
</div>
<div class="ct-fcol"><h3>{e(k["f_nav"])}</h3><ul>{foot_nav}</ul></div>
<div class="ct-fcol"><h3>{e(k["f_contact"])}</h3><ul>{contact}</ul></div>
</div>
<div class="ct-footer-bottom">
<span>© <span id="y">2026</span> {e(c["name"])} · {e(k["f_init"])} {e(c["parent"][0])}</span>
<span class="ct-socials">{socials}</span>
<span>{e(k["f_powered"])} <a href="{rel(me, PAGES["home"][lang])}">BiZ Insider</a></span>
</div>
</footer>
<script src="{SB_JS}"></script>
<script src="{root}{v("assets/billetterie.js")}"></script>
<script>
document.getElementById('y').textContent=new Date().getFullYear();
/* Lecture comme une histoire : barre de progression et apparition douce des blocs (désactivée si mouvement réduit) */
(function(){{
  var bar=document.querySelector('.ct-progress i');
  function prog(){{var h=document.documentElement,m=h.scrollHeight-h.clientHeight;bar.style.transform='scaleX('+(m>0?h.scrollTop/m:0)+')';}}
  addEventListener('scroll',prog,{{passive:true}});prog();
  if(!('IntersectionObserver' in window)||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  var els=document.querySelectorAll('.reveal');document.documentElement.classList.add('rv');
  var io=new IntersectionObserver(function(es){{es.forEach(function(x){{if(x.isIntersecting){{x.target.classList.add('in');io.unobserve(x.target);}}}});}},{{rootMargin:'0px 0px -8% 0px'}});
  els.forEach(function(el){{io.observe(el);}});
}})();
/* Le changement de langue garde l'adresse complète (événement, aperçu privé) */
document.querySelectorAll('.ct-lang a').forEach(function(a){{a.setAttribute('href',a.getAttribute('href')+location.search);}});
/* « Je suis un talent » / « Je représente une entreprise » : présélectionne le bon type d'inscription */
document.querySelectorAll('a[data-pick]').forEach(function(a){{a.addEventListener('click',function(){{
  var r=document.querySelector('input[data-key="'+a.getAttribute('data-pick')+'"]');
  if(r&&!r.disabled){{r.checked=true;r.dispatchEvent(new Event('change',{{bubbles:true}}));}}
}});}});
</script>
</body>
</html>
'''
    return build

# Page « Devenir partenaire » du Cap Talent Lab : institutions, ONG, universités, entreprises (textes proposés par BiZ, à valider)
PARTNER = {
    "fr": dict(
        title="Entreprises — Cap Talent Lab 2027",
        desc="Entreprises, institutions et organisations : recrutez, partagez votre expertise ou soutenez le Cap Talent Lab 2027, le salon de l’emploi du Grand Nord.",
        skip="Aller au contenu", nav_label="Navigation", lang_label="Langue", back="Cap Talent Lab",
        nav=[("Pourquoi", "#pourquoi"), ("Participer", "#contribuer"), ("Notre offre", "#offre")], cta=("Inscrire mon entreprise", "#proposer"),
        eyebrow="Entreprises · Édition 2027", video_label="Vidéo de la 1re édition du Cap Talent Lab, janvier 2026", sound=("Activer le son", "Couper le son"),
        h1=[("Recrutez ", ""), ("", "br"), ("les ", ""), ("talents", "em"), ("", "br"), ("du Grand Nord.", "ac")],
        meta=("29 – 30 janvier 2027 · Hostellerie du Roi Christophe", "Une initiative de Zero Loss Consulting"),
        hero_desc="Entreprises, institutions, ONG et universités : rencontrez 100 talents présélectionnés et 300 professionnels, partagez votre expertise dans un atelier ou soutenez le premier salon de l’emploi structuré du Grand Nord.",
        hero_cta=("Inscrire mon entreprise", "Écrire sur WhatsApp"),
        wa="Bonjour, notre entreprise souhaite participer au Cap Talent Lab 2027.",
        stats_label="L’édition 2027 en chiffres", stats_cap="Édition 2027 · ce que nous préparons",
        stats=[("100", "Talents présélectionnés · Vendredi 29 janvier"), ("300", "Professionnels · Samedi 30 janvier"), ("20", "Entreprises qui recrutent"), ("1 040", "Entrevues planifiées")],
        why_ey="Pourquoi participer", why_h2="Recrutez mieux, et faites-le savoir.",
        why_lead="Le Cap Talent Lab relie une jeunesse qualifiée aux entreprises qui recrutent. Votre entreprise rencontre des candidats préparés et montre son engagement pour l’emploi des jeunes dans le Grand Nord.",
        why=[("mallette", "Des candidats préparés", "100 talents présélectionnés et évalués par Zero Loss Consulting le vendredi, 300 professionnels le samedi."),
             ("courbe", "Un impact concret", "Des entrevues planifiées, des recrutements : un engagement qui se mesure."),
             ("micro", "Une visibilité ciblée", "Auprès de 100 talents présélectionnés, de 300 professionnels, de 20 entreprises, des médias et des autres partenaires."),
             ("reseau", "Un réseau utile", "Rencontrez entreprises, institutions et talents du Grand Nord, en un seul lieu.")],
        how_ey="Six façons de participer", how_h2="Choisissez votre engagement.",
        how_lead="Chaque participation se construit avec vous, selon vos objectifs et vos moyens.",
        how=[("mallette", "Tenir un stand de recrutement", "Présentez votre entreprise et passez des entrevues avec les talents, sur des créneaux planifiés."),
             ("bulle", "Animer un atelier", "Intervenez dans l’un des ateliers pratiques du samedi, avec l’équipe pédagogique."),
             ("micro", "Donner une masterclass", "45 minutes sur un sujet de votre domaine, devant des talents inscrits à l’avance."),
             ("personne", "Tenir un stand-conseil", "Orientation, conseils métier, relecture de CV : directement auprès des talents."),
             ("bouclier", "Parrainer un atelier ou une salle", "Votre nom associé à un atelier ou à une salle, sur le programme et la signalétique."),
             ("reseau", "Soutenir l’événement", "Soutien financier ou en nature : matériel, logistique, transport des talents, communication.")],
        off_ey="Ce que nous vous offrons", off_h2="Une présence à la hauteur de votre engagement.",
        off_lead="Selon votre formule, votre entreprise est associée à chaque étape de l’événement.",
        off=["Des entrevues planifiées avec des talents présélectionnés et préparés", "Votre logo sur le site de l’événement, parmi les entreprises participantes", "Une mention dans le programme et sur la signalétique, selon votre formule",
             "Des invitations à l’ouverture, aux keynotes et au networking", "Une présence dans la communication, avant et après l’événement",
             "Un bilan chiffré après l’événement : participation, entrevues, ateliers"],
        par_ey="Ils nous ont fait confiance", par_h2="Les entreprises de la 1re édition.",
        par_lead="Plus de 20 entreprises partenaires ont participé à la première édition du Cap Talent Lab, en janvier 2026.", par_label="Logos des partenaires",
        form_ey="Inscrire mon entreprise", form_h2="Parlons de votre participation.",
        form_lead="Présentez votre entreprise ou votre institution en quelques minutes : l’équipe du Cap Talent Lab vous recontacte pour définir votre participation avec vous.",
        form_pts=["Présentez votre entreprise et la façon dont vous souhaitez participer", "L’équipe vous recontacte pour définir le format ensemble",
                  "Votre participation est confirmée et annoncée dans le programme"],
        form_soon="Les inscriptions des entreprises ouvriront bientôt.", form_or="Vous préférez écrire ?",
        f_tag="Salon de l’emploi · Grand Nord d’Haïti", f_desc="La première plateforme de connexion entre talents et entreprises dans le Grand Nord d’Haïti.",
        f_init="Une initiative de", f_nav="Navigation", f_contact="Contact", f_labels=("E-mail", "Téléphone", "Lieu", "Site officiel"),
        f_place="Hostellerie du Roi Christophe, Cap-Haïtien", f_powered="Inscriptions et billetterie propulsées par"),
    "en": dict(
        title="Companies — Cap Talent Lab 2027",
        desc="Companies, institutions and organisations: recruit, share your expertise or support Cap Talent Lab 2027, the job fair of Haiti’s Greater North.",
        skip="Skip to content", nav_label="Navigation", lang_label="Language", back="Cap Talent Lab",
        nav=[("Why", "#pourquoi"), ("Take part", "#contribuer"), ("Our offer", "#offre")], cta=("Register my company", "#proposer"),
        eyebrow="Companies · 2027 edition", video_label="Video of the first Cap Talent Lab, January 2026", sound=("Turn sound on", "Mute"),
        h1=[("Hire ", ""), ("", "br"), ("the ", ""), ("talent", "em"), ("", "br"), ("of the North.", "ac")],
        meta=("January 29 – 30, 2027 · Hostellerie du Roi Christophe", "An initiative of Zero Loss Consulting"),
        hero_desc="Companies, institutions, NGOs and universities: meet 100 pre-selected talents and 300 professionals, share your expertise in a workshop or support the first structured job fair of Haiti’s Greater North.",
        hero_cta=("Register my company", "Message us on WhatsApp"),
        wa="Hello, our company would like to take part in Cap Talent Lab 2027.",
        stats_label="The 2027 edition in figures", stats_cap="2027 edition · what we are preparing",
        stats=[("100", "Pre-selected talents · Friday, January 29"), ("300", "Professionals · Saturday, January 30"), ("20", "Hiring companies"), ("1,040", "Scheduled interviews")],
        why_ey="Why take part", why_h2="Hire better, and let it be known.",
        why_lead="Cap Talent Lab connects qualified young people with companies that are hiring. Your company meets prepared candidates and shows its commitment to youth employment in the Greater North.",
        why=[("mallette", "Prepared candidates", "100 talents pre-selected and assessed by Zero Loss Consulting on Friday, 300 professionals on Saturday."),
             ("courbe", "Concrete impact", "Scheduled interviews and hires: a commitment you can measure."),
             ("micro", "Targeted visibility", "With 100 pre-selected talents, 300 professionals, 20 companies, the media and the other partners."),
             ("reseau", "A useful network", "Meet companies, institutions and talents of the Greater North in one place.")],
        how_ey="Six ways to take part", how_h2="Choose your commitment.",
        how_lead="Every participation is built with you, around your goals and your means.",
        how=[("mallette", "Run a recruitment booth", "Present your company and interview talents during scheduled slots."),
             ("bulle", "Lead a workshop", "Take part in one of the Saturday workshops, with the teaching team."),
             ("micro", "Give a masterclass", "45 minutes on a topic from your field, for talents registered in advance."),
             ("personne", "Run an advice booth", "Guidance, career advice, CV reviews: directly with the talents."),
             ("bouclier", "Sponsor a workshop or a room", "Your name on a workshop or a room, in the programme and on signage."),
             ("reseau", "Support the event", "Financial or in-kind support: equipment, logistics, transport for talents, communication.")],
        off_ey="What we offer you", off_h2="Visibility that matches your commitment.",
        off_lead="Depending on your package, your company is part of every stage of the event.",
        off=["Scheduled interviews with pre-selected, prepared talents", "Your logo on the event website, among the participating companies", "A mention in the programme and on signage, depending on your package",
             "Invitations to the opening, keynotes and networking", "A place in our communication, before and after the event",
             "A report with figures after the event: attendance, interviews, workshops"],
        par_ey="They trusted us", par_h2="Companies of the 1st edition.",
        par_lead="More than 20 partner companies took part in the first Cap Talent Lab, in January 2026.", par_label="Partner logos",
        form_ey="Register my company", form_h2="Let’s talk about your participation.",
        form_lead="Introduce your company or institution in a few minutes: the Cap Talent Lab team will get back to you to define your participation together.",
        form_pts=["Introduce your company and how you would like to take part", "The team gets back to you to define the format together",
                  "Your participation is confirmed and announced in the programme"],
        form_soon="Company registrations will open soon.", form_or="Prefer to write?",
        f_tag="Job fair · Haiti’s Greater North", f_desc="The first platform connecting talents and companies in Haiti’s Greater North.",
        f_init="An initiative of", f_nav="Navigation", f_contact="Contact", f_labels=("Email", "Phone", "Venue", "Official site"),
        f_place="Hostellerie du Roi Christophe, Cap-Haïtien", f_powered="Registration and ticketing powered by"),
}

def ct_sub_page(slug, key, texts, body_cls, main_fn):
    """Sous-page d'un client (même en-tête et pied de page) : main_fn(k, x) donne le contenu de <main>."""
    c = CLIENTS[slug]
    def build(lang):
        k = texts[lang]; me = PAGES[key][lang]; root = "../" * me.count("/")
        fr_href = rel(me, PAGES[key]["fr"]); en_href = rel(me, PAGES[key]["en"])
        home = rel(me, PAGES["client-" + slug][lang])
        theme = ";".join(f"--{name}:{value}" for name, value in c["theme"].items())
        faces = "".join(f"@font-face{{font-family:'{fam}';font-style:normal;font-weight:{weight};font-display:swap;src:url('{root}{path}') format('woff2')}}"
                        for fam, weight, path in c["fonts"])
        logo = root + c["logo_white"]
        def logo_img(cls, height):
            return f'<img{cls} src="{logo}" alt="{e(c["name"])}" width="{round(height * c["logo_ratio"])}" height="{height}">'
        parts = {"br": lambda t: "<br>", "em": lambda t: f"<em>{e(t)}</em>", "ac": lambda t: f'<span class="ac">{e(t)}</span>', "": e}
        h1 = "".join(parts[kind](txt) for txt, kind in k["h1"])
        dots = '<span class="ct-dots" aria-hidden="true"><i></i><i></i><i></i></span>'
        nav = f'<a class="ct-l" href="{home}">← {e(k["back"])}</a>' + "".join(f'<a class="ct-l" href="{href}">{e(label)}</a>' for label, href in k["nav"])
        biz = k.get("contact") == "biz"   # questions sur la billetterie : c'est BiZ Insider qui répond
        wa = f'https://wa.me/{CONTACT["whatsapp"] if biz else c["phone"][1].lstrip("+")}?text={quote(k.get("wa", ""))}'
        mail = CONTACT["email"] if biz else c["email"]
        def stat_label(label):   # « Texte · précision » : la précision passe sur une seconde ligne, plus discrète
            main, _, note = label.partition(" · ")
            return f'<span>{e(main)}</span>' + (f'<small>{e(note)}</small>' if note else "")
        stats = "".join(f'<div class="ct-stat"><b>{e(n)}</b>{stat_label(label)}</div>' for n, label in k.get("stats", []))
        why = "".join(f'<li class="reveal"><span class="ct-co-ico">{ct_icon(ico, 24)}</span><b>{e(t)}</b><span>{e(d)}</span></li>' for ico, t, d in k.get("why", []))
        how = "".join(f'<li class="ct-ws reveal"><span class="ct-ws-n" aria-hidden="true">{i:02d}</span><span class="ct-ws-ico">{ct_icon(ico)}</span><h3>{e(t)}</h3><p>{e(d)}</p></li>'
                      for i, (ico, t, d) in enumerate(k.get("how", []), 1))
        off = "".join(f"<li>{e(x)}</li>" for x in k.get("off", []))
        steps = '<ol class="ct-pts ct-pts-n">' + "".join(f"<li>{e(x)}</li>" for x in k.get("form_pts", [])) + "</ol>"
        def logos(hidden):
            return "".join(f'<li><img src="{root}assets/clients/ctl/partenaires/{f}.webp" alt="{"" if hidden else e(n)}" decoding="async"></li>' for f, n in c["partners"])
        lab = k["f_labels"]
        contact = (f'<li><small>{e(lab[0])}</small><a href="mailto:{c["email"]}">{e(c["email"])}</a></li>'
                   f'<li><small>{e(lab[1])}</small><a href="tel:{c["phone"][1]}">{e(c["phone"][0])}</a></li>'
                   f'<li><small>{e(lab[2])}</small>{e(k["f_place"])}</li>'
                   f'<li><small>{e(lab[3])}</small><a href="{c["site"][1]}" rel="noopener">{e(c["site"][0])}</a></li>')
        foot_nav = f'<li><a href="{home}">{e(k["back"])}</a></li>' + "".join(f'<li><a href="{href}">{e(label)}</a></li>' for label, href in k["nav"])
        socials = "".join(f'<a href="{href}" rel="noopener">{e(name)}</a>' for name, href in c["socials"])
        x = dict(c=c, root=root, home=home, dots=dots, wa=wa, stats=stats, why=why, how=how, off=off, steps=steps, logos=logos, lang=lang, me=me, h1=h1, slug=slug, mail=mail)
        main = main_fn(k, x)
        if k.get("og"):
            og_url = f'{SITE_URL}/assets/og/{k["og"]}'
            og_img = (f'<meta property="og:image" content="{og_url}">\n<meta property="og:image:secure_url" content="{og_url}">\n'
                      f'<meta property="og:image:type" content="image/jpeg">\n<meta property="og:image:width" content="1200">\n<meta property="og:image:height" content="630">\n'
                      f'<meta property="og:image:alt" content="{e(k.get("og_title", k["title"]))}">\n<meta name="twitter:image" content="{og_url}">')
        else:
            og_img = f'<meta property="og:image" content="{SITE_URL}/{c["logo"]}">'
        return f'''<!doctype html>
<html lang="{T[lang]["htmllang"]}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{e(k["title"])}</title>
<meta name="description" content="{e(k["desc"])}">
<meta name="robots" content="noindex">
<link rel="canonical" href="{SITE_URL}/{me}">
<link rel="alternate" hreflang="fr" href="{SITE_URL}/{PAGES[key]["fr"]}">
<link rel="alternate" hreflang="en" href="{SITE_URL}/{PAGES[key]["en"]}">
<meta property="og:title" content="{e(k.get("og_title", k["title"]))}">
<meta property="og:description" content="{e(k.get("og_desc", k["desc"]))}">
<meta property="og:type" content="website">
<meta property="og:url" content="{SITE_URL}/{me}">
<meta property="og:site_name" content="Cap Talent Lab 2027">
<meta property="og:locale" content="{"fr_FR" if lang == "fr" else "en_US"}">
{og_img}
<meta name="twitter:card" content="{"summary_large_image" if k.get("og") else "summary"}">
<meta name="twitter:title" content="{e(k.get("og_title", k["title"]))}">
<meta name="twitter:description" content="{e(k.get("og_desc", k["desc"]))}">
<meta name="theme-color" content="{c["theme"]["navy"]}">
<link rel="icon" href="{root}{c["logo"]}">
<style>{faces}</style>
<link rel="stylesheet" href="{root}{v("assets/client.css")}">
</head>
<body class="ct {body_cls}" style="{theme}" data-page="shop" data-root="{root}" data-org="{slug}" data-inline data-single>
<a class="ct-skip" href="#main">{e(k["skip"])}</a>
<div class="ct-progress" aria-hidden="true"><i></i></div>
<header class="ct-nav">
<a class="ct-logo" href="{home}">{logo_img("", 36)}</a>
<nav class="ct-links" aria-label="{e(k["nav_label"])}">
{nav}
<span class="ct-lang" role="group" aria-label="{e(k["lang_label"])}">
<a href="{fr_href}" lang="fr" hreflang="fr"{' aria-current="true"' if lang == "fr" else ''}>FR</a>
<a href="{en_href}" lang="en" hreflang="en"{' aria-current="true"' if lang == "en" else ''}>EN</a>
</span>
<a class="ct-cta" href="{k["cta"][1]}">{e(k["cta"][0])}</a>
</nav>
</header>
<main id="main">
{main}</main>
<footer class="ct-footer">
<div class="ct-footer-top">
<div>
{logo_img(' class="ct-footer-logo"', 92)}
<span class="tag">{e(k["f_tag"])}</span>
<p>{e(k["f_desc"])}</p>
<div class="ct-init"><span>{e(k["f_init"])}</span><a href="{c["parent"][1]}" rel="noopener">{e(c["parent"][0])}</a></div>
</div>
<div class="ct-fcol"><h3>{e(k["f_nav"])}</h3><ul>{foot_nav}</ul></div>
<div class="ct-fcol"><h3>{e(k["f_contact"])}</h3><ul>{contact}</ul></div>
</div>
<div class="ct-footer-bottom">
<span>© <span id="y">2026</span> {e(c["name"])} · {e(k["f_init"])} {e(c["parent"][0])}</span>
<span class="ct-socials">{socials}</span>
<span>{e(k["f_powered"])} <a href="{rel(me, PAGES["home"][lang])}">BiZ Insider</a></span>
</div>
</footer>
<script src="{SB_JS}"></script>
<script src="{root}{v("assets/billetterie.js")}"></script>
<script>
document.getElementById('y').textContent=new Date().getFullYear();
(function(){{
  var bar=document.querySelector('.ct-progress i');
  function prog(){{var h=document.documentElement,m=h.scrollHeight-h.clientHeight;bar.style.transform='scaleX('+(m>0?h.scrollTop/m:0)+')';}}
  addEventListener('scroll',prog,{{passive:true}});prog();
  if(!('IntersectionObserver' in window)||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  var els=document.querySelectorAll('.reveal');document.documentElement.classList.add('rv');
  var io=new IntersectionObserver(function(es){{es.forEach(function(x){{if(x.isIntersecting){{x.target.classList.add('in');io.unobserve(x.target);}}}});}},{{rootMargin:'0px 0px -8% 0px'}});
  els.forEach(function(el){{io.observe(el);}});
}})();
/* Vidéo du haut de page : son coupé au départ, bouton pour l'activer */
document.querySelectorAll('.ct-vid-sound').forEach(function(btn){{
  var v=btn.parentNode.querySelector('video');
  btn.addEventListener('click',function(){{v.muted=!v.muted;if(!v.muted)v.play();btn.textContent=btn.getAttribute(v.muted?'data-off':'data-on');btn.classList.toggle('on',!v.muted);}});
  if(matchMedia('(prefers-reduced-motion: reduce)').matches){{v.removeAttribute('autoplay');v.pause();v.controls=true;}}
}});
/* Photos du haut de page : une nouvelle à intervalle régulier (2 s par défaut) */
(function(){{
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  document.querySelectorAll('.ct-hero-slides,.ct-hero-bgs').forEach(function(box){{
    var im=box.querySelectorAll('img');if(im.length<2)return;
    var k=0;setInterval(function(){{im[k].classList.remove('on');k=(k+1)%im.length;im[k].classList.add('on');}},+box.getAttribute('data-every')||2000);
  }});
}})();
document.querySelectorAll('.ct-lang a').forEach(function(a){{a.setAttribute('href',a.getAttribute('href')+location.search);}});
</script>
</body>
</html>
'''
    return build

def partner_main(k, x):
    vid = x["root"] + "assets/clients/ctl/video/cap-talent-lab-2026"
    return f'''<section class="ct-hero ct-hero-ent" id="top">
<figure class="ct-hero-video"><video src="{vid}.mp4" poster="{vid}.jpg" autoplay muted loop playsinline preload="metadata" aria-label="{e(k["video_label"])}"></video>
<button class="ct-vid-sound" type="button" data-on="{e(k["sound"][1])}" data-off="{e(k["sound"][0])}">{e(k["sound"][0])}</button></figure>
<p class="ct-hero-eyebrow">{x["dots"]}{e(k["eyebrow"])}{x["dots"]}</p>
<h1>{x["h1"]}</h1>
<div class="ct-hero-bottom">
<div>
<p class="ct-hero-meta"><b>{e(k["meta"][0])}</b><span>{e(k["meta"][1])}</span></p>
<div class="ct-hero-cta"><a class="ct-btn ct-btn-primary" href="#proposer">{e(k["hero_cta"][0])}</a><a class="ct-btn ct-btn-ghost" href="{e(x["wa"])}" rel="noopener">{e(k["hero_cta"][1])}</a></div>
</div>
<p class="ct-hero-desc">{e(k["hero_desc"])}</p>
</div>
</section>
<section class="ct-stats" aria-label="{e(k["stats_label"])}">
<p class="ct-stats-cap">{e(k["stats_cap"])}</p>
<div class="ct-stats-grid">{x["stats"]}</div>
</section>
<section class="ct-sec ct-pale" id="pourquoi"><div class="ct-grid2">
<div class="reveal"><p class="ct-eyebrow">{e(k["why_ey"])}</p><h2>{e(k["why_h2"])}</h2><p class="ct-lead">{e(k["why_lead"])}</p></div>
<ul class="ct-co">{x["why"]}</ul></div></section>
<section class="ct-sec ct-wsec" id="contribuer"><div class="ct-ws-hd reveal"><p class="ct-eyebrow">{e(k["how_ey"])}</p><h2>{e(k["how_h2"])}</h2><p class="ct-lead">{e(k["how_lead"])}</p></div>
<ol class="ct-ws-grid">{x["how"]}</ol>
<div class="ct-ws-cta reveal"><a class="ct-btn ct-btn-primary" href="#proposer">{e(k["hero_cta"][0])}</a><a class="ct-btn ct-btn-line" href="{e(x["wa"])}" rel="noopener">{e(k["hero_cta"][1])}</a></div></section>
<section class="ct-sec" id="offre"><div class="ct-grid2">
<div class="reveal"><p class="ct-eyebrow">{e(k["off_ey"])}</p><h2>{e(k["off_h2"])}</h2><p class="ct-lead">{e(k["off_lead"])}</p></div>
<ul class="ct-pts reveal">{x["off"]}</ul></div></section>
<section class="ct-sec" id="partenaires"><p class="ct-eyebrow">{e(k["par_ey"])}</p><h2>{e(k["par_h2"])}</h2><p class="ct-lead ct-par-lead">{e(k["par_lead"])}</p>
<div class="ct-marquee" role="region" aria-label="{e(k["par_label"])}"><div class="ct-track"><ul>{x["logos"](False)}</ul><ul aria-hidden="true">{x["logos"](True)}</ul></div></div></section>
<section class="ct-sec ct-pale" id="proposer"><div class="ct-grid2">
<div><p class="ct-eyebrow">{e(k["form_ey"])}</p><h2>{e(k["form_h2"])}</h2><p class="ct-lead">{e(k["form_lead"])}</p>{x["steps"]}
<p class="ct-access">{e(k["form_or"])} <a href="mailto:{x["c"]["email"]}">{e(x["c"]["email"])}</a> · <a href="{e(x["wa"])}" rel="noopener">WhatsApp</a></p></div>
<div class="ct-reg" data-reg="partenaire" data-soon="{e(k["form_soon"])}"></div>
</div></section>
'''

def partner_page(slug):
    return ct_sub_page(slug, "partners-" + slug, PARTNER, "ct-partner", partner_main)

FOOT_KEYS = ("f_tag", "f_desc", "f_init", "f_nav", "f_contact", "f_labels", "f_place", "f_powered")
FOOT_FR = {key: PARTNER["fr"][key] for key in FOOT_KEYS}
FOOT_EN = {key: PARTNER["en"][key] for key in FOOT_KEYS}

BOOK = {
    "fr": dict(
        og="ctl-reserver-fr.jpg", og_title="Réservez votre place · Cap Talent Lab 2027", og_desc="Samedi 30 janvier, Cap-Haïtien : le plus grand salon de l’emploi du Grand Nord. 2 ateliers au choix, keynotes, entrevues avec plus de 20 entreprises. 300 places · 10 $ US.",
        title="Réserver ma place — Cap Talent Lab 2027",
        desc="Réservez votre place au Cap Talent Lab 2027, le samedi 30 janvier à l’Hostellerie du Roi Christophe, Cap-Haïtien : keynotes, 2 ateliers pratiques et entrevues avec les entreprises.",
        skip="Aller au contenu", nav_label="Navigation", lang_label="Langue", back="Cap Talent Lab",
        nav=[("Votre journée", "#journee"), ("Réserver", "#reserver")], cta=("Réserver ma place", "#reserver"),
        eyebrow="Participer · Samedi 30 janvier 2027",
        h1=[("Réservez ", ""), ("", "br"), ("votre ", ""), ("place", "em"), ("", "br"), ("pour le 30 janvier.", "ac")],
        meta=("Samedi 30 janvier 2027 · Hostellerie du Roi Christophe", "Une initiative de Zero Loss Consulting"),
        hero_desc="Le samedi 30 janvier, le Cap Talent Lab ouvre ses portes au grand public : 300 places pour les professionnels. Suivez 2 formations pratiques et passez des entrevues avec de grandes entreprises de différents secteurs.",
        hero_cta=("Réserver ma place", "Une question sur WhatsApp"),
        wa="Bonjour, j’ai une question sur la réservation au Cap Talent Lab 2027.", contact="biz",
        why_ey="Votre journée", why_h2="Samedi 30 janvier, ouvert au grand public.",
        why_lead="Le Cap Talent Lab se déroule sur deux jours. Le vendredi 29 est réservé aux 100 talents présélectionnés par Zero Loss Consulting. Le samedi 30, le salon s’ouvre à 300 professionnels : c’est cette journée que vous réservez ici.",
        why=[("micro", "Keynotes d’ouverture", "Les prises de parole qui lancent la journée, sur l’emploi et les compétences."),
             ("livre", "2 formations pratiques", "Vous les choisissez en réservant, parmi les ateliers du samedi. Elles sont gardées à votre nom."),
             ("mallette", "Vos entrevues", "Des créneaux pour passer des entrevues avec de grandes entreprises de différents secteurs."),
             ("reseau", "Le networking", "Échangez avec les recruteurs, les partenaires et les autres talents du Grand Nord.")],
        form_ey="Réservation", form_h2="Réservez en quelques minutes.",
        form_lead="Une réservation par personne. Votre place et vos ateliers sont gardés à votre nom pendant 72 heures, le temps de confirmer votre participation.",
        form_pts=["Indiquez vos coordonnées et choisissez vos 2 ateliers",
                  "Confirmez dans les 72 heures : MonCash / NatCash ou paiement au guichet",
                  "Votre badge avec QR code s’affiche dès la confirmation : présentez-le à l’entrée"],
        form_soon="Les réservations ouvriront bientôt.", access_link="Déjà réservé ? Accéder à mon espace réservation →",
        **FOOT_FR),
    "en": dict(
        og="ctl-reserver-en.jpg", og_title="Book your place · Cap Talent Lab 2027", og_desc="Saturday, January 30, Cap-Haïtien: the largest job fair in the Greater North. 2 workshops of your choice, keynotes, interviews with 20+ companies. 300 places · US $10.",
        title="Book my place — Cap Talent Lab 2027",
        desc="Book your place at Cap Talent Lab 2027 on Saturday, January 30 at the Hostellerie du Roi Christophe, Cap-Haïtien: keynotes, 2 hands-on workshops and interviews with companies.",
        skip="Skip to content", nav_label="Navigation", lang_label="Language", back="Cap Talent Lab",
        nav=[("Your day", "#journee"), ("Book", "#reserver")], cta=("Book my place", "#reserver"),
        eyebrow="Attend · Saturday, January 30, 2027",
        h1=[("Book ", ""), ("", "br"), ("your ", ""), ("place", "em"), ("", "br"), ("for January 30.", "ac")],
        meta=("Saturday, January 30, 2027 · Hostellerie du Roi Christophe", "An initiative of Zero Loss Consulting"),
        hero_desc="On Saturday, January 30, Cap Talent Lab opens to the public: 300 places for professionals. Attend 2 hands-on training workshops and interview with major companies from different sectors.",
        hero_cta=("Book my place", "Ask us on WhatsApp"),
        wa="Hello, I have a question about booking for Cap Talent Lab 2027.", contact="biz",
        why_ey="Your day", why_h2="Saturday, January 30, open to the public.",
        why_lead="Cap Talent Lab runs over two days. Friday the 29th is reserved for the 100 talents pre-selected by Zero Loss Consulting. On Saturday the 30th, the fair opens to 300 professionals: this is the day you book here.",
        why=[("micro", "Opening keynotes", "The talks that open the day, on jobs and skills."),
             ("livre", "2 hands-on workshops", "You choose them when you book, among the Saturday workshops. They are held in your name."),
             ("mallette", "Your interviews", "Slots to interview with major companies from different sectors."),
             ("reseau", "Networking", "Meet recruiters, partners and other talents of the Greater North.")],
        form_ey="Booking", form_h2="Book in a few minutes.",
        form_lead="One booking per person. Your place and workshops are held in your name for 72 hours, while you confirm your participation.",
        form_pts=["Enter your details and choose your 2 workshops",
                  "Confirm within 72 hours: MonCash / NatCash or payment at a desk",
                  "Your badge with QR code appears as soon as it is confirmed: show it at the entrance"],
        form_soon="Bookings open soon.", access_link="Already booked? Go to my booking space →",
        **FOOT_EN),
}

def book_main(k, x):
    order = x["root"] + ("billetterie/commande/" if x["lang"] == "fr" else "en/tickets/order/") + "?o=" + x["slug"]
    bgs = "".join(f'<img src="{x["root"]}assets/clients/ctl/reserver/entrevue-{i}.jpg" alt="" width="1440" height="960"{' class="on"' if i == 1 else ''} decoding="async">' for i in range(1, 8))
    return f'''<section class="ct-hero has-img ct-hero-book" id="top">
<div class="ct-hero-bgs" data-every="4000" aria-hidden="true">{bgs}</div>
<p class="ct-hero-eyebrow">{x["dots"]}{e(k["eyebrow"])}{x["dots"]}</p>
<h1>{x["h1"]}</h1>
<div class="ct-hero-bottom">
<div>
<p class="ct-hero-meta"><b>{e(k["meta"][0])}</b><span>{e(k["meta"][1])}</span></p>
<div class="ct-hero-cta"><a class="ct-btn ct-btn-primary" href="#reserver">{e(k["hero_cta"][0])}</a><a class="ct-btn ct-btn-ghost" href="{e(x["wa"])}" rel="noopener">{e(k["hero_cta"][1])}</a></div>
</div>
<p class="ct-hero-desc">{e(k["hero_desc"])}</p>
</div>
</section>
<section class="ct-sec ct-pale" id="journee"><div class="ct-grid2">
<div class="reveal"><p class="ct-eyebrow">{e(k["why_ey"])}</p><h2>{e(k["why_h2"])}</h2><p class="ct-lead">{e(k["why_lead"])}</p></div>
<ul class="ct-co">{x["why"]}</ul></div></section>
<section class="ct-sec" id="reserver"><div class="ct-grid2">
<div><p class="ct-eyebrow">{e(k["form_ey"])}</p><h2>{e(k["form_h2"])}</h2><p class="ct-lead">{e(k["form_lead"])}</p>{x["steps"]}
<p class="ct-access"><a href="{order}">{e(k["access_link"])}</a></p></div>
<div class="ct-reg" data-reg="participant" data-soon="{e(k["form_soon"])}"></div>
</div></section>
'''

def book_page(slug):
    return ct_sub_page(slug, "book-" + slug, BOOK, "ct-book", book_main)

VOLUNTEER = {
    "fr": dict(
        og="ctl-benevoles-fr.jpg", og_title="Devenez bénévole · Cap Talent Lab 2027", og_desc="Le plus grand salon de l’emploi du Grand Nord recrute ses bénévoles. 29 et 30 janvier 2027, Cap-Haïtien. Choisissez votre mission. Candidature gratuite.",
        title="Devenir bénévole — Cap Talent Lab 2027",
        desc="Rejoignez l’équipe de bénévoles du Cap Talent Lab 2027, les 29 et 30 janvier à l’Hostellerie du Roi Christophe, Cap-Haïtien.",
        skip="Aller au contenu", nav_label="Navigation", lang_label="Langue", back="Cap Talent Lab",
        nav=[("Missions", "#missions"), ("Pourquoi", "#pourquoi"), ("Postuler", "#postuler")], cta=("Devenir bénévole", "#postuler"),
        eyebrow="Bénévoles · Édition 2027",
        h1=[("Rejoignez ", ""), ("", "br"), ("l’", ""), ("équipe", "em"), ("", "br"), ("du Cap Talent Lab.", "ac")],
        meta=("29 – 30 janvier 2027 · Hostellerie du Roi Christophe", "Une initiative de Zero Loss Consulting"),
        hero_desc="Accueil, orientation, ateliers, entrevues, logistique : aidez-nous à accueillir les 100 talents présélectionnés du vendredi 29 et les 300 professionnels du samedi 30.",
        hero_cta=("Devenir bénévole", "Une question sur WhatsApp"),
        wa="Bonjour, je souhaite devenir bénévole au Cap Talent Lab 2027.", contact="biz",
        how_ey="Six missions", how_h2="Choisissez votre poste.",
        how_lead="Indiquez le poste qui vous intéresse dans le formulaire : l’équipe vous affecte selon les besoins de chaque journée.",
        how=[("personne", "Accueil et orientation", "Accueillir les participants, vérifier les badges et guider chacun vers sa salle."),
             ("livre", "Salles d’ateliers", "Accompagner les formateurs, gérer les entrées et le bon déroulement des ateliers."),
             ("mallette", "Organisation des entrevues", "Aider les entreprises sur leur stand et faire respecter les créneaux d’entrevue."),
             ("bouclier", "Scan des billets", "Scanner les badges QR à l’entrée avec un téléphone et vérifier l’identité."),
             ("reseau", "Logistique", "Installation, matériel, circulation du public : que tout soit prêt au bon moment."),
             ("micro", "Communication", "Photos, vidéos et publications sur les réseaux sociaux pendant l’événement.")],
        off_ey="Pourquoi devenir bénévole", off_h2="Une expérience utile, au cœur de l’événement.",
        off_lead="Être bénévole au Cap Talent Lab, c’est contribuer concrètement à l’emploi des jeunes dans le Grand Nord.",
        off=["Une expérience concrète dans l’organisation d’un grand événement professionnel",
             "Des rencontres avec les entreprises, les partenaires et l’équipe de Zero Loss Consulting",
             "Une place dans une équipe engagée pour l’emploi des jeunes",
             "Votre badge bénévole nominatif avec QR code"],
        form_ey="Candidature", form_h2="Proposez votre candidature.",
        form_lead="Quelques minutes suffisent : indiquez vos disponibilités (vendredi 29, samedi 30 ou les deux jours) et le poste qui vous intéresse.",
        form_pts=["Envoyez votre candidature avec le formulaire", "L’équipe examine chaque candidature et vous répond sur WhatsApp",
                  "Si votre candidature est retenue, vous recevez votre badge avec QR code"],
        form_soon="Les candidatures de bénévoles ouvriront bientôt.", form_or="Une question ?",
        **FOOT_FR),
    "en": dict(
        og="ctl-benevoles-en.jpg", og_title="Become a volunteer · Cap Talent Lab 2027", og_desc="The largest job fair in the Greater North is recruiting volunteers. January 29 – 30, 2027, Cap-Haïtien. Choose your mission. Free application.",
        title="Become a volunteer — Cap Talent Lab 2027",
        desc="Join the volunteer team of Cap Talent Lab 2027, on January 29 and 30 at the Hostellerie du Roi Christophe, Cap-Haïtien.",
        skip="Skip to content", nav_label="Navigation", lang_label="Language", back="Cap Talent Lab",
        nav=[("Roles", "#missions"), ("Why", "#pourquoi"), ("Apply", "#postuler")], cta=("Become a volunteer", "#postuler"),
        eyebrow="Volunteers · 2027 edition",
        h1=[("Join ", ""), ("", "br"), ("the ", ""), ("team", "em"), ("", "br"), ("of Cap Talent Lab.", "ac")],
        meta=("January 29 – 30, 2027 · Hostellerie du Roi Christophe", "An initiative of Zero Loss Consulting"),
        hero_desc="Welcome desk, guidance, workshops, interviews, logistics: help us welcome the 100 pre-selected talents on Friday the 29th and the 300 professionals on Saturday the 30th.",
        hero_cta=("Become a volunteer", "Ask us on WhatsApp"),
        wa="Hello, I would like to volunteer at Cap Talent Lab 2027.", contact="biz",
        how_ey="Six roles", how_h2="Choose your role.",
        how_lead="Tell us which role interests you in the form: the team assigns volunteers according to the needs of each day.",
        how=[("personne", "Welcome and guidance", "Welcome attendees, check badges and guide everyone to their room."),
             ("livre", "Workshop rooms", "Support the trainers, manage entry and keep the workshops running smoothly."),
             ("mallette", "Interview organisation", "Help companies at their booths and keep interview slots on time."),
             ("bouclier", "Ticket scanning", "Scan QR badges at the entrance with a phone and check identity."),
             ("reseau", "Logistics", "Set-up, equipment, crowd flow: everything ready at the right time."),
             ("micro", "Communication", "Photos, videos and social media posts during the event.")],
        off_ey="Why volunteer", off_h2="A useful experience, at the heart of the event.",
        off_lead="Volunteering at Cap Talent Lab means taking a concrete part in youth employment in the Greater North.",
        off=["Hands-on experience organising a major professional event",
             "Meetings with companies, partners and the Zero Loss Consulting team",
             "A place in a team committed to youth employment",
             "Your personal volunteer badge with QR code"],
        form_ey="Application", form_h2="Send your application.",
        form_lead="It only takes a few minutes: tell us when you are available (Friday 29, Saturday 30 or both days) and which role interests you.",
        form_pts=["Send your application with the form", "The team reviews every application and answers you on WhatsApp",
                  "If your application is accepted, you receive your badge with a QR code"],
        form_soon="Volunteer applications open soon.", form_or="A question?",
        **FOOT_EN),
}

def volunteer_main(k, x):
    return f'''<section class="ct-hero ct-hero-vol" id="top">
<div class="ct-hero-slides" aria-hidden="true">{"".join(f'<img src="{x["root"]}assets/clients/ctl/benevoles/benevole-{i}.jpg" alt="" width="1200" height="800"{" class=\"on\"" if i == 1 else ""} decoding="async">' for i in range(1, 7))}</div>
<p class="ct-hero-eyebrow">{x["dots"]}{e(k["eyebrow"])}{x["dots"]}</p>
<h1>{x["h1"]}</h1>
<div class="ct-hero-bottom">
<div>
<p class="ct-hero-meta"><b>{e(k["meta"][0])}</b><span>{e(k["meta"][1])}</span></p>
<div class="ct-hero-cta"><a class="ct-btn ct-btn-primary" href="#postuler">{e(k["hero_cta"][0])}</a><a class="ct-btn ct-btn-ghost" href="{e(x["wa"])}" rel="noopener">{e(k["hero_cta"][1])}</a></div>
</div>
<p class="ct-hero-desc">{e(k["hero_desc"])}</p>
</div>
</section>
<section class="ct-sec ct-wsec" id="missions"><div class="ct-ws-hd reveal"><p class="ct-eyebrow">{e(k["how_ey"])}</p><h2>{e(k["how_h2"])}</h2><p class="ct-lead">{e(k["how_lead"])}</p></div>
<ol class="ct-ws-grid">{x["how"]}</ol>
<div class="ct-ws-cta reveal"><a class="ct-btn ct-btn-primary" href="#postuler">{e(k["hero_cta"][0])}</a></div></section>
<section class="ct-sec ct-pale" id="pourquoi"><div class="ct-grid2">
<div class="reveal"><p class="ct-eyebrow">{e(k["off_ey"])}</p><h2>{e(k["off_h2"])}</h2><p class="ct-lead">{e(k["off_lead"])}</p></div>
<ul class="ct-pts reveal">{x["off"]}</ul></div></section>
<section class="ct-sec" id="postuler"><div class="ct-grid2">
<div><p class="ct-eyebrow">{e(k["form_ey"])}</p><h2>{e(k["form_h2"])}</h2><p class="ct-lead">{e(k["form_lead"])}</p>{x["steps"]}
<p class="ct-access">{e(k["form_or"])} <a href="mailto:{x["mail"]}">{e(x["mail"])}</a> · <a href="{e(x["wa"])}" rel="noopener">WhatsApp</a></p></div>
<div class="ct-reg" data-reg="benevole" data-soon="{e(k["form_soon"])}"></div>
</div></section>
'''

def volunteer_page(slug):
    return ct_sub_page(slug, "volunteers-" + slug, VOLUNTEER, "ct-volunteer", volunteer_main)

# Page publique d'un organisateur, construite dans le navigateur à partir de la base : p/?o=<organisation>
# (contenu modifiable dans « Mes événements » → « Ma page »). Mise en page : assets/client.css ; contenu : assets/page.js.
def organizer_shell():
    root = "../"
    DEDICATED = json.dumps({s.split("client-", 1)[1]: p["fr"] for s, p in PAGES.items() if s.startswith("client-")})
    fonts = CLIENTS["cap-talent-lab"]["fonts"]
    faces = "".join(
        f"@font-face{{font-family:'{fam}';font-style:normal;font-weight:{weight};font-display:swap;src:url('{root}{path}') format('woff2')}}"
        for fam, weight, path in fonts)
    return f'''<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Inscriptions — BiZ Insider</title>
<script>
/* Un organisateur qui a sa propre page (ex. Cap Talent Lab) : cette adresse mène à la même page, sans détour visible */
(function(){{var o=(new URLSearchParams(location.search).get('o')||'').toLowerCase(),d={DEDICATED};
if(d[o])location.replace('{root}'+d[o]+location.hash);}})();
</script>
<meta name="description" content="Inscriptions et billetterie propulsées par BiZ Insider.">
<link rel="icon" href="{root}assets/favicon.svg" type="image/svg+xml">
<style>{faces}</style>
<link rel="stylesheet" href="{root}{v("assets/client.css")}">
</head>
<body class="ct" data-page="shop" data-root="{root}" data-inline data-single data-compact data-defer>
<a class="ct-skip" href="#main">Aller au contenu</a>
<main id="main"><section class="ct-sec"><p class="note">Chargement…</p><noscript><p class="note">Activez JavaScript pour voir cette page.</p></noscript></section></main>
<script src="{SB_JS}"></script>
<script src="{root}{v("assets/page.js")}"></script>
<script src="{root}{v("assets/billetterie.js")}"></script>
</body>
</html>
'''

BUILDERS = {"client-cap-talent-lab": client_page("cap-talent-lab"), "partners-cap-talent-lab": partner_page("cap-talent-lab"), "book-cap-talent-lab": book_page("cap-talent-lab"), "volunteers-cap-talent-lab": volunteer_page("cap-talent-lab"), "home": home, "packages": packages, "work": work, "about": about, "tickets": tickets, "order": order, "ticket": ticket}

# Scanner d'équipe : scan/ — sans compte, avec un code d'accès créé par l'organisateur (« Équipe de scan »).
def scan_shell():
    root = "../"
    return f'''<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="robots" content="noindex, nofollow">
<title>Scanner — BiZ Insider</title>
<meta name="theme-color" content="#0B1120">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="BiZ Scan">
<meta name="mobile-web-app-capable" content="yes">
<link rel="manifest" href="manifest.webmanifest">
<link rel="icon" href="{root}assets/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="{root}assets/apple-touch-icon.png">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Manrope:wght@500;600;700;800&display=swap">
<link rel="stylesheet" href="{root}{v("assets/scan.css")}">
</head>
<body>
<div id="app"><p class="sc-sub">Chargement…</p></div>
<script src="{SB_JS}"></script>
<script src="{SCAN_JS}"></script>
<script src="{root}{v("assets/scan.js")}"></script>
</body>
</html>
'''

SCAN_MANIFEST = {
    "name": "BiZ Scan — scanner les billets", "short_name": "BiZ Scan", "lang": "fr",
    "start_url": "./", "scope": "./", "display": "standalone", "orientation": "portrait",
    "background_color": "#0B1120", "theme_color": "#0B1120",
    "icons": [{"src": "../assets/icon-192.png", "sizes": "192x192", "type": "image/png"},
              {"src": "../assets/icon-512.png", "sizes": "512x512", "type": "image/png", "purpose": "any maskable"}],
}

# Guichet des points de paiement : paiement/ — sans compte, avec le code d'accès du point (créé par l'organisateur).
def pay_shell():
    root = "../"
    return f'''<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="robots" content="noindex, nofollow">
<title>Guichet de paiement — BiZ Insider</title>
<meta name="theme-color" content="#0B1120">
<link rel="icon" href="{root}assets/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="{root}assets/apple-touch-icon.png">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Manrope:wght@500;600;700;800&display=swap">
<link rel="stylesheet" href="{root}{v("assets/scan.css")}">
</head>
<body>
<div id="app"><p class="sc-sub">Chargement…</p></div>
<script src="{SB_JS}"></script>
<script src="{root}{v("assets/paiement.js")}"></script>
</body>
</html>
'''

here = Path(__file__).parent
for key, paths in PAGES.items():
    for lang, p in paths.items():
        out = here / p / "index.html"
        out.parent.mkdir(parents=True, exist_ok=True)
        out.write_text(BUILDERS[key](lang), encoding="utf-8")
        print("OK:", out.relative_to(here))
# Anciennes adresses : renvoient vers la page qui les remplace
for old, new in (("cap-talent-lab/partenaires/", "cap-talent-lab/entreprises/"), ("en/cap-talent-lab/partners/", "en/cap-talent-lab/companies/")):
    out = here / old / "index.html"
    out.parent.mkdir(parents=True, exist_ok=True)
    target = "../" * old.count("/") + new
    out.write_text(f'<!doctype html><html><head><meta charset="utf-8"><meta name="robots" content="noindex"><link rel="canonical" href="{SITE_URL}/{new}">'
                   f'<meta http-equiv="refresh" content="0;url={target}"><script>location.replace("{target}"+location.search+location.hash)</script></head>'
                   f'<body><a href="{target}">{SITE_URL}/{new}</a></body></html>', encoding="utf-8")
(here / "scan").mkdir(exist_ok=True)
(here / "scan" / "index.html").write_text(scan_shell(), encoding="utf-8")
(here / "scan" / "manifest.webmanifest").write_text(json.dumps(SCAN_MANIFEST, ensure_ascii=False, indent=1), encoding="utf-8")
print("OK: scan/index.html")
(here / "paiement").mkdir(exist_ok=True)
(here / "paiement" / "index.html").write_text(pay_shell(), encoding="utf-8")
print("OK: paiement/index.html")
(here / "p").mkdir(exist_ok=True)
(here / "p" / "index.html").write_text(organizer_shell(), encoding="utf-8")
print("OK: p/index.html")
for depth, path, page, title in ((1, "admin/", "admin", "Administration"), (2, "admin/scan/", "scan", "Scanner"), (2, "admin/participants/", "people", "Base nationale"), (2, "admin/evenements/", "espace", "Mes événements"), (2, "admin/crm/", "crm", "CRM")):
    out = here / path / "index.html"
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(admin_page(depth, page, title), encoding="utf-8")
    print("OK:", out.relative_to(here))
