# Stages académiques, cotations par lot, rectifications et messagerie maître de stage

Prototype : `js/store.js` (`SU.Stage`, `SU.Interns`, `SU.Threads`) + interfaces `js/stages.js`, `css/stages.css`.
Schéma SQL : [`schema.sql`](schema.sql). Modèles d'e-mail : [`emails.md`](emails.md).
Demandes d'autorisation (étudiant → Département des stages) et disponibilité des entreprises : [`demandes-autorisation.md`](demandes-autorisation.md).

## Rôles

| Rôle (cahier des charges) | Rôle du prototype | Espace |
|---|---|---|
| `SuperAdmin` | `superadmin` | Crée les comptes `universite` et les rattache à un établissement validé (Utilisateurs → rôle « Université / Institut »). |
| `UNIVERSITY_ADMIN` | `universite` | Tableau de bord, Codes de stage, Cotations reçues, Messagerie maîtres de stage. |
| `COMPANY` | `entreprise` | Mes offres, Candidatures reçues, Agenda, Stagiaires et cotations, Messagerie établissements. |
| `CANDIDATE` | `etudiant` | Code de stage visible dans « Offres et candidatures », lettre en PDF, candidature avec code. |
| (Coordination STEP-Up) | `coordination` | Vérifie les candidatures **sans** code ; les candidatures avec code sont validées automatiquement. |

## 1. Code d'autorisation de stage académique

- **Émission** (Coordination de l'établissement uniquement) : un seul code actif par étudiant.
  - Format `SA-{SIGLE}-27{6 caractères}-{contrôle}`. L'alphabet exclut I et O ; le dernier caractère est une somme de contrôle qui détecte les fautes de frappe.
  - L'étudiant le reçoit par e-mail avec le texte complet de la lettre.
  - La lettre officielle A4 portant le code est générée en PDF depuis l'interface (lettre de l'établissement, période, encadreur, code encadré).
- **Vérification pendant la frappe** : `GET /api/internship-codes/verify?code=&offer=` renvoie l'un des états suivants :
  - `format` (saisie en cours) ;
  - `typo` (caractère de contrôle faux) ;
  - `unknown`, `not_yours` ;
  - `locked`, `revoked`, `expired` ;
  - `quota` (2/2 déjà utilisés) ;
  - `same_company` (code déjà utilisé auprès de cette entreprise) ;
  - `ok` (avec le nombre d'utilisations restantes).
- **Candidature à une offre `STAGE_ACA`** : `POST /api/applications { offer_id, letter, auth_code }`. Dans une transaction avec `SELECT … FOR UPDATE` sur le code :
  - nouvelle vérification ;
  - `current_uses + 1` et une ligne dans `internship_auth_code_uses` ;
  - candidature créée avec l'étape Coordination **validée automatiquement** et transmise directement à l'entreprise.
- **Admission** : quand l'entreprise passe le candidat à `retenue` (« Retenu par l'entreprise », rendez-vous obligatoire) :
  - le code passe à `validated_and_locked` ;
  - les autres candidatures liées à ce code sont clôturées (`closed_reason`) ;
  - l'étudiant, son établissement et l'autre entreprise sont notifiés ;
  - un stage (`internships`) est créé pour les offres de stage académique ou professionnel.

| Méthode | Route | Rôle | Prototype |
|---|---|---|---|
| `GET` | `/api/university/students` | UNIVERSITY_ADMIN | `Stage.students()` |
| `POST` | `/api/university/internship-codes` `{ student_id, start, end, duration, faculty, promotion, supervisor, purpose }` | UNIVERSITY_ADMIN | `Stage.generate()` |
| `GET` | `/api/internship-codes/:id/letter.pdf` | étudiant, établissement, entreprises ayant reçu le code | `StageUI.printLetter()` |
| `POST` | `/api/university/internship-codes/:id/revoke` `{ reason }` | UNIVERSITY_ADMIN | `Stage.revoke()` |
| `GET` | `/api/internship-codes/verify` | CANDIDATE | `Stage.verify()` |
| `GET` | `/api/me/internship-codes` | CANDIDATE | `Stage.mine()` |

## 2. Cotation sur 20 et envoi par lot

- **Grille** : savoir-être / discipline (8), compétences techniques / exécution (8), initiative / autonomie (4), par pas de 0,5.
- **Mention automatique** (échelle des universités de RDC, modifiable) :
  - 18 et plus : la plus grande distinction ;
  - 16 et plus : grande distinction ;
  - 14 et plus : distinction ;
  - 10 et plus : satisfaction ;
  - moins de 10 : ajourné.
- **Appréciations** : points forts, axes d'amélioration, appréciation générale (obligatoire pour l'envoi), recommandation RH.
- **Envoi par lot** : sélection multiple côté entreprise.
  - Un lot est créé **par établissement destinataire** (`evaluation_batches`).
  - Chaque cotation passe à `transmitted_locked` et l'établissement est notifié.

| Méthode | Route | Rôle | Prototype |
|---|---|---|---|
| `GET` | `/api/company/internships` | COMPANY | `Interns.mine()` |
| `PUT` | `/api/company/internships/:id/evaluation` | COMPANY | `Interns.saveCotation()` (refusé si verrouillée) |
| `POST` | `/api/company/evaluation-batches` `{ internship_ids: [] }` | COMPANY | `Interns.sendBatch()` |
| `GET` | `/api/university/evaluations?company=&batch=&status=&q=` | UNIVERSITY_ADMIN | `Interns.received()` |
| `GET` | `/api/university/evaluation-batches` | UNIVERSITY_ADMIN | `Interns.batches()` |
| `POST` | `/api/university/evaluations/validate` `{ ids: [], note }` | UNIVERSITY_ADMIN | `Interns.validate()` (validation académique groupée) |
| `GET` | `/api/university/evaluations/export.csv` | UNIVERSITY_ADMIN | export CSV de l'écran |

## 3. Rectification des cotations verrouillées

```
transmitted_locked ──(demande : motif + justification ≥ 30 car. + nouvelle note)──► en_attente
   en_attente ──refus (motif obligatoire)──► refusee        (la cotation reste verrouillée)
   en_attente ──approbation (24, 48 ou 72 h)──► approuvee   (cotation « unlocked », note proposée pré-remplie)
       unlocked ──maître de stage enregistre──► transmitted_locked (version + 1, validation académique à refaire) · demande « appliquee »
       unlocked ──délai dépassé──► transmitted_locked (reverrouillage automatique, aucune modification) · demande « expiree »
```

- Chaque étape écrit une ligne dans `evaluation_audit_log` (acteur, rôle, avant/après, motif, horodatage), table protégée par triggers contre toute modification.
- **En production**, le reverrouillage automatique est assuré par une tâche planifiée toutes les 5 minutes :
  ```sql
  UPDATE internship_evaluations SET status = 'transmitted_locked', unlock_until = NULL
  WHERE status = 'unlocked' AND unlock_until < NOW();
  ```
  Elle insère aussi le journal correspondant. Dans le prototype, cette vérification a lieu à chaque lecture.

| Méthode | Route | Rôle | Prototype |
|---|---|---|---|
| `POST` | `/api/company/evaluations/:id/rectifications` `{ reason, justification, proposed }` | COMPANY | `Interns.requestRectification()` |
| `GET` | `/api/university/rectifications?status=` | UNIVERSITY_ADMIN | `Interns.rectifications()` |
| `POST` | `/api/university/rectifications/:id/approve` `{ hours }` | UNIVERSITY_ADMIN | `Interns.decideRectification(id, true, note, hours)` |
| `POST` | `/api/university/rectifications/:id/refuse` `{ note }` | UNIVERSITY_ADMIN | `Interns.decideRectification(id, false, note)` |
| `GET` | `/api/evaluations/:id/audit` | COMPANY, UNIVERSITY_ADMIN | journal affiché dans le détail |

## 4. Messagerie Université ↔ Maître de stage

- Un **fil individuel** par stage (un étudiant) et un **fil de groupe** par couple établissement + entreprise (tous les stagiaires de l'établissement chez cette entreprise). Les fils sont créés automatiquement avec les stages.
- Chaque message déclenche une notification e-mail au destinataire ; les fils non lus apparaissent en badge dans le menu.

| Méthode | Route | Rôle | Prototype |
|---|---|---|---|
| `GET` | `/api/internship-threads?type=` | UNIVERSITY_ADMIN, COMPANY | `Threads.list()` |
| `POST` | `/api/internship-threads/:id/messages` `{ body }` | idem | `Threads.send()` |
| `POST` | `/api/internship-threads/:id/read` | idem | `Threads.markRead()` |

## 5. Contrôles d'accès (à reproduire côté serveur)

- Un compte UNIVERSITY_ADMIN ne voit que ses étudiants (`university_id = managed_university_id`), leurs codes, stages, cotations et fils de discussion.
- Une entreprise ne voit que ses stages et lots ; la lettre de stage d'un code ne lui est lisible que si ce code a été utilisé pour une candidature chez elle.
- L'étudiant ne peut utiliser que son propre code : vérification par `student_id` de la session, jamais par le corps de la requête.
