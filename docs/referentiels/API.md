# Référentiels, inscription, offres, rendez-vous et Cohorte 1

Prototype : HTML / CSS / JavaScript sans dépendance, données dans le navigateur (`js/store.js`).
Chaque fonction `SU.Ref`, `SU.Jobs`, `SU.Agenda`, `SU.Cohorte` correspond à une route ci-dessous : en production, remplacez son corps par un `fetch`.

| Livrable | Fichier |
|---|---|
| Schéma de base de données | [`schema.sql`](schema.sql) — `countries`, `cities`, `universities`, `study_levels`, `fields_of_study`, `job_offers`, `job_offer_fields`, `interviews_calendar`, `cohort_*` |
| Jeu de données initial (seeder) | [`seed.sql`](seed.sql) — 208 pays et territoires, 419 villes, 8 niveaux, 54 filières, 20 universités (généré depuis `js/ref-data.js`) |
| Composants réutilisables | `js/ref.js` + `css/ref.css` |
| Offres entreprise, agenda, modale « Retenu » | `js/jobs.js` + `css/jobs.css` |
| Formulaire Cohorte 1 et grille de sélection | `js/cohorte.js` + `css/cohorte.css` |

## 1. Composants front-end (`window.SURef`)

Tous exposent `get()`, `set(v)`, `validate()` (renvoie `""` ou le message d'erreur) et `focus()`. Rôle ARIA `combobox` + `listbox`, clavier (↑ ↓ Entrée Échap Tab), recherche sans accents ni casse, surlignage des correspondances.

```js
const loc = SURef.CountryCitySelect(el, { country: "CD", city: "Kinshasa", required: true, onChange });
loc.get();             // { country: "BE", city: "Louvain-la-Neuve" }  — ville libre acceptée (« Utiliser « … » »)

const uni = SURef.UniversityAutocomplete(el, { required: true, value: "un1" });
uni.get();             // { university_id: "un1", other: null }  ou  { university_id: null, other: { name, sigle, type, country, city, address:{avenue,numero,commune}, website } }
uni.commit(userId);    // enregistre « Autre » → statut en_attente_validation, renvoie { ok, id, existing? }

const lvl = SURef.IncrementalSelect(el, { label: "Niveau d’étude", items: SU.Ref.levels().map(l => ({ value: l.id, label: l.label, keys: l.keys })) });
const fil = SURef.AssistedInput(el, { label: "Filière", source: () => SU.Ref.fields().map(f => f.name), multiple: false });
```

**Normalisation des saisies libres** (`SU.Ref.normalizeLabel`) : espaces réduits, ponctuation de bord retirée, majuscule initiale, sigles conservés (`UX`, `MBA`), apostrophe typographique. Doublons détectés sur la forme pliée (`génie LOGICIEL` = `Génie logiciel`).

## 2. Routes API

| Méthode | Route | Rôle | Prototype |
|---|---|---|---|
| `GET` | `/api/geo/countries?q=` | tous | `Ref.countries()` (filtrage côté client : 208 lignes) |
| `GET` | `/api/geo/countries/:iso/cities?q=` | tous | `Ref.cities(iso)` |
| `POST` | `/api/geo/countries/:iso/cities` `{ name }` | connecté | `Ref.addCity()` — dédoublonné, `source = utilisateur` |
| `GET` | `/api/universities?q=&country=` | tous | `Ref.universities()` — validées + celles proposées par l'utilisateur |
| `POST` | `/api/universities` (« Autre ») | connecté / inscription | `Ref.proposeUniversity()` → `en_attente_validation`, notification SuperAdmin |
| `PATCH` | `/api/admin/universities/:id` `{ status, edits }` | SuperAdmin | `Ref.reviewUniversity(id, 'validee' \| 'rejetee')` |
| `POST` | `/api/admin/universities/:id/merge` `{ into }` | SuperAdmin | `Ref.reviewUniversity(id, 'merge')` — profils et dossiers redirigés |
| `GET` | `/api/study-levels` | tous | `Ref.levels()` |
| `GET` | `/api/fields?q=` · `POST /api/fields` `{ name }` | tous · connecté | `Ref.fields()` · `Ref.addField()` |
| `POST` | `/api/admin/fields/:id/merge` · `DELETE /api/admin/fields/:id` | SuperAdmin | `Ref.mergeField()` · `Ref.removeField()` |
| `POST` | `/api/auth/register` (+ `pays`, `ville`, `university_id` ou `university_other`, `niveau`, `filiere`, `adresse`) | public | `SU.register()` |
| `GET` | `/api/company/offers` | entreprise | `Jobs.myOffers()` |
| `POST` | `/api/company/offers` · `PUT /api/company/offers/:id` (`?publish=1`) | entreprise | `Jobs.saveOffer(data, publish)` |
| `PATCH` | `/api/company/offers/:id/status` `{ status: publiee \| cloturee \| brouillon }` | entreprise | `Jobs.setOfferStatus()` |
| `DELETE` | `/api/company/offers/:id` (brouillon sans candidature) | entreprise | `Jobs.deleteOffer()` |
| `GET` | `/api/offers?contract=` (publiées, date limite non dépassée) | étudiant | `Jobs.offers()` |
| `GET` | `/api/calendar/availability?day=&application=` | entreprise | `Agenda.busy()` — créneaux occupés entreprise + candidat |
| `PATCH` | `/api/company/applications/:id` `{ status: 'retenue', appointment }` | entreprise | `Jobs.entUpdate()` → crée le rendez-vous (transaction) |
| `GET` | `/api/calendar` · `GET /api/calendar/:id.ics` | entreprise, étudiant, Coordination | `Agenda.mine()` · `Agenda.ics()` |
| `POST` | `/api/calendar/:id/cancel` `{ reason }` | entreprise, Coordination | `Agenda.cancel()` |
| `GET` · `PUT` | `/api/cohort/me` (brouillon) · `POST /api/cohort/me/submit` | étudiant | `Cohorte.mine()` · `saveDraft()` · `submit()` |
| `GET` | `/api/coord/cohort?status=` · `GET /api/coord/cohort/:id` | Coordination | `Cohorte.list()` · `get()` |
| `PUT` | `/api/coord/cohort/:id/evaluation` (grille du juré connecté) | Coordination | `Cohorte.saveEval()` |
| `PATCH` | `/api/coord/cohort/:id/checks` · `POST /api/coord/cohort/:id/advance` `{ to, reason }` | Coordination | `setChecks()` · `advance()` |

### « Retenu par l'entreprise » → rendez-vous (corps de la requête)

```json
{ "status": "retenue",
  "appointment": { "date": "2026-12-07", "start": "10:00", "end": "11:00", "mode": "site",
                   "adresse": "Boulevard du 30 Juin, Gombe, Kinshasa", "salle": "3e étage, salle Kivu",
                   "contact": "Service RH", "contact_tel": "+243…", "lien": "",
                   "note": "Merci de vous présenter 15 minutes en avance…" } }
```

Règles (serveur, dans une transaction) : date future, 07:00–20:00, fin > début, 15 min minimum ; **aucun chevauchement** avec un rendez-vous confirmé de l'entreprise **ou** du candidat (`409` avec le créneau en conflit) ; sur site → adresse et personne à contacter obligatoires ; visio → lien `https://` obligatoire ; note de convocation ≥ 20 caractères.
Effets : rendez-vous `confirme` dans `interviews_calendar` (visible dans les deux agendas, export `.ics`), ancien rendez-vous du même type passé à `remplace`, historique de la candidature, notifications récapitulatives au candidat, à l'entreprise (confirmation) et à la Coordination.

### Cohorte 1 : règles du document officiel

- **Formulaire** : sections A (identité), B (parcours académique), C (volets 2A, 2B, 2C, P3, P4, P5 : choix 1 et 2), D (compétences et langues), E (obligatoire si 2C : destinations, passeport, cofinancement, justification ≥ 200 caractères), F (motivation ≥ 300 caractères, déclaration sur l'honneur, signature = nom complet) + pièces (identité, statut académique, CV).
- **Étapes** : dépôt → présélection documentaire → entretien & test pratique → délibération.
- **Critères éliminatoires** : statut académique vérifiable, intégrité du dossier, disponibilité. Les trois sont requis pour passer à l'entretien, sinon le dossier est éliminé avec un motif.
- **Grille /100** : parcours 20, motivation 25, compétences 20, expérience 20, posture 15. Une grille par juré ; la note retenue est la moyenne des grilles complètes.
- **Délibération** : admission ou liste d'attente seulement si la note est ≥ 65 ; « non retenu » exige un motif. L'admission attribue l'identifiant `SU-C1-027-xxxx`.
- **Mobilité internationale (2C)** : éligible si la note est ≥ 80 et que les 7 critères renforcés sont cochés.

## 3. Brancher dans l'application existante

1. **Scripts** (`app.html`, `connexion.html`) : `js/ref-data.js` **avant** `js/store.js`, puis `js/ref.js` (et `js/cohorte.js` dans `app.html`). Styles : `css/ref.css`, `css/cohorte.css`.
2. **Menus** (`js/app.js`, objet `NAV`) :
   - **Étudiant** : Candidature Cohorte 1, Mon CV, Offres et candidatures, Mes rendez-vous.
   - **Entreprise** : Mes offres, Candidatures reçues, Agenda.
   - **Coordination** : Sélection Cohorte 1, Candidatures emploi, Agenda.
   - **SuperAdmin** : Référentiels, Sélection Cohorte 1, Candidatures emploi, Agenda.
3. **Routes** (`ROUTES`) : chaque route déclare ses `roles` ; la garde d'authentification de `app.html` s'applique à toutes. Côté serveur, appliquez le même contrôle par rôle (middleware) et déduisez toujours l'utilisateur de la session.
4. **Badges du menu** : dossiers Cohorte à traiter, universités à valider, rendez-vous à venir, candidatures en attente.
