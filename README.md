# BiZ Insider — site web

Site vitrine bilingue (FR / EN) de **BiZ Insider** — *Stories That Connect. Solutions That Work.*

| Page | Français | English |
|---|---|---|
| Accueil / Home | `index.html` | `en/index.html` |
| Forfaits / Packages | `forfaits/` | `en/packages/` |
| Réalisations / Our Work | `realisations/` | `en/work/` |
| À propos / About | `a-propos/` | `en/about/` |
| Billetterie / Tickets | `billetterie/` | `en/tickets/` |

- `assets/` : styles, logo, favicon, image de partage

## Modifier les textes ou les coordonnées

Tous les textes, les prix et les coordonnées (e-mail, WhatsApp, téléphone) sont dans `build.py`.
Les éléments à compléter sont marqués `[Prix]`, `[X]`, `[Nom]`, `[À compléter …]`.
Après modification :

```bash
python3 build.py
```

## Mise en ligne

Hébergé avec GitHub Pages (branche `main`, dossier racine), à l'adresse **https://bizinsiderht.com**.

- Le fichier `CNAME` (une ligne : `bizinsiderht.com`) relie le site au domaine. Ne pas le supprimer.
- L'adresse est aussi écrite dans `build.py` (`SITE_URL`) : elle sert aux adresses canoniques et à l'image de partage.
- DNS chez Hostinger : quatre enregistrements `A` pour `@` (`185.199.108.153`, `185.199.109.153`,
  `185.199.110.153`, `185.199.111.153`) et un `CNAME` `www` vers `bizmediaht.github.io`.
  Les enregistrements `MX` et `TXT` servent à l'e-mail : ne pas les modifier.
- L'ancienne adresse `bizmediaht.github.io/test` redirige vers le domaine.

## Billetterie

Paiement MonCash / NatCash envoyé par le client, vérifié à la main, puis billet avec QR code.

- Base de données : projet Supabase « BiZ Media » (ancien nom du projet, inchangé) (`sljzkbcpkecpvvpzskxa`)
- `billetterie/?e=<slug>` : achat d'un billet · `billetterie/commande/?t=<jeton>` : suivi de commande · `billet/?c=<code>` : billet
- `admin/` : validation des paiements et envoi des billets sur WhatsApp · `admin/scan/` : scanner à l'entrée
- Les événements et types de billets se créent dans Supabase (tables `events`, `ticket_types`).
- Un administrateur = un compte Supabase Auth dont l'e-mail est dans la table `admins`.

## Pages clients en marque blanche

`cap-talent-lab/` (FR) et `en/cap-talent-lab/` (EN) : page d'inscription à l'identité de Cap Talent Lab
(couleurs, polices, logo et textes repris de son site captalentlab.com).

- Contenu et thème : dictionnaire `CLIENTS` dans `build.py` · mise en page : `assets/client.css`.
- Polices hébergées sur le site : `assets/fonts/` (licence SIL OFL, voir les fichiers `LICENSE-*.txt`).
- Les formulaires d'inscription s'affichent dans la page dès que l'événement du client est publié ;
  avant, chaque section indique que ses inscriptions ouvriront bientôt.
- Trois sections d'inscription, chacune avec son formulaire : talents et entreprises, participants (réservation),
  bénévoles (candidature). Dans la page, un bloc `data-reg="clé,clé"` affiche le formulaire des types
  d'inscription qui portent ces clés (`ticket_types.key` : `candidat`, `stand`, `participant`, `benevole`).
- Inscription sur candidature (`ticket_types.requires_approval`) : la demande reste dans l'onglet « À vérifier »
  de `admin/` jusqu'à ce qu'un organisateur l'accepte (badge avec QR code) ou la refuse.
- Ouvrir ou fermer un type d'inscription : `ticket_types.is_open`. Une section dont les types sont fermés
  annonce « bientôt » ; l'aperçu privé montre tous les types et signale ceux qui sont fermés.
- Événement sur plusieurs jours : `events.ends_at` (les dates s'affichent alors sans heure).
- `events.is_listed = false` : l'événement n'apparaît pas dans la liste publique `billetterie/` de BiZ,
  seulement sur la page de son organisateur.
- Édition 2027 de Cap Talent Lab : 29 et 30 janvier 2027. Ouvert au public : réservations des participants.
- Aperçu privé d'un événement non publié : `cap-talent-lab/?e=<slug>&preview=<jeton>`.
- La page est en `noindex` et hors du menu : à ne rendre publique qu'avec l'accord du client.
- Photo de fond du haut de page : `hero_img` dans `CLIENTS` (à ajouter avec l'accord du client).

## Plusieurs clients et base nationale

- `organizations` : un client (ex. Cap Talent Lab). Chaque événement appartient à un client (`events.org_id`).
- `org_members` : e-mails qui ont accès à l'espace d'un client (`owner` ou `staff`). Ils ne voient que les événements, commandes et billets de leur client.
- `admins` : équipe BiZ Insider (super-admin) — voit tous les clients et la base nationale (`admin/participants/`).
- `people` : une fiche par numéro de téléphone (format +509…), partagée entre tous les clients.
  `consent_biz` = la personne a coché « BiZ Insider peut me contacter ». Seules ces personnes peuvent être contactées par BiZ.
- Le formulaire impose le consentement pour l'événement ; le consentement BiZ est facultatif et décoché par défaut.
  La page de commande permet de retirer ce consentement.

## Espace organisateur

`admin/evenements/` (lien « Mes événements » une fois connecté) :

- Un **responsable** (`org_members.role = 'owner'`) crée et modifie les événements de son organisation :
  informations, dates, numéro de paiement, types d'inscription (modèles : participant, bénévole, billet payant,
  stand, vide), questions de chaque formulaire, ouverture au public, publication, aperçu privé.
- Un membre **équipe** (`staff`) voit les événements sans pouvoir les modifier ; il garde l'accès aux inscriptions et au scanner.
- L'équipe BiZ (table `admins`) gère en plus les organisateurs et leurs accès (« Organisateurs »), et décide
  seule si un événement apparaît dans la liste publique `billetterie/` (`events.is_listed`).
- **Plusieurs organisateurs par événement** (`event_members`) : dans l'éditeur d'un événement, « Organisateurs de cet événement ».
  Un responsable de l'événement le pilote (formulaires, publication, inscriptions) sans faire partie de l'organisation ;
  un membre équipe y a accès en lecture, aux inscriptions et au scanner. Ces personnes voient « Événements partagés avec moi ».
- Pour donner accès à un organisateur : « Organisateurs » → nouvel organisateur + e-mail du responsable.
  La personne crée ensuite son compte sur `admin/` avec ce même e-mail.

## Pages des organisateurs

`p/?o=<organisation>` : page publique d'un organisateur, construite dans le navigateur (`assets/page.js`,
mise en page `assets/client.css`). Exemple : `p/?o=cap-talent-lab`.

- Contenu réglé dans « Mes événements » → **Ma page** : logo (stockage `logos`), trois couleurs, style des titres,
  grand titre et mot en couleur, accroche, chiffres clés, à propos et points forts, contacts et réseaux, pied de page
  (`organizations.page`). La couleur principale doit être foncée (texte blanc dessus) ; le texte des boutons
  s'adapte à la couleur d'accent.
- La page présente le prochain événement publié qui a des inscriptions ouvertes (ou `&e=<événement>`).
  Chaque type d'inscription ouvert devient une section avec son formulaire ; titre et texte de la section :
  `ticket_types.section_title` / `section_text`, réglés dans l'éditeur de l'événement.
- Aperçu d'un événement non publié : `p/?o=<organisation>&e=<événement>&preview=<jeton>` (bouton « Page de l'organisateur »).

## CRM : messages et suivi des inscrits

Dans `admin/` (page des inscriptions d'un événement) :

- Onglet **Messages** : choisir un groupe (type d'inscription, statut, présence le jour J), partir d'un modèle
  (rappel la veille, infos pratiques, candidature en cours, merci, message libre) et préparer l'envoi.
  Variables remplacées pour chaque personne : `{prenom} {nom} {evenement} {date} {lieu} {lien} {organisateur}`
  (`{lien}` = son billet, ou sa page de suivi). La file d'envoi ouvre WhatsApp avec le message rempli, personne
  par personne (« Envoyer au suivant ») ; chaque envoi est noté pour toute l'équipe (tables `messages`, `message_sends`).
- Onglet **Participants** : cliquer sur une ligne ouvre la fiche (réponses, billets, messages reçus, notes de suivi
  de l'équipe — table `order_notes`).
- Envoi automatique (WhatsApp Business API, SMS, e-mail) : non branché ; nécessite un compte et des frais d'envoi.

## Scanner d'équipe (sans compte)

- L'organisateur crée un accès par personne dans l'éditeur de l'événement → **Équipe de scan** (table `scan_access`,
  code de 8 caractères tiré par la base, `create_scan_access`). Il envoie le lien personnel `scan/#CODE` sur WhatsApp.
- `scan/` : la personne tape son code (ou ouvre son lien) ; le téléphone garde le code ; la page s'installe sur
  l'écran d'accueil (`scan/manifest.webmanifest`). Pointage par `scan_check` : seulement les billets de l'événement du code ;
  « déjà utilisé » indique qui a scanné et quand ; son et vibration ; compteur d'entrées.
- Un accès retiré ne fonctionne plus ; tous les codes expirent 2 jours après la fin de l'événement.
