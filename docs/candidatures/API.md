# Offres et candidatures · circuit, modèle et API

Prototype : données dans le navigateur (`js/store.js`, objet `SU.Jobs`). Chaque fonction correspond à une route ci-dessous.

## Circuit

```
Étudiant postule ──► Coordination examine ──┬─► Valider et transmettre ──► Entreprise traite
   (lettre + CV)       (grille 4 points)    │                              nouvelle → en examen → entretien
                                            │                              → retenue / non retenue
                                            ├─► Demander un complément ──► l'étudiant corrige et renvoie
                                            └─► Ne pas transmettre (motif communiqué)
```

- L'entreprise **ne voit jamais** une candidature non validée par la Coordination, ni celles des autres entreprises.
- Chaque décision notifie la bonne personne (messagerie STEP-Up, expéditeur `notifications@stepup.example`) et s'ajoute à l'historique de la candidature et au journal d'audit.
- Le CV joint est toujours la **dernière version** du CV en ligne de l'étudiant. Lisible par l'étudiant, la Coordination et l'entreprise destinataire après validation.

## Modèle (JSON)

```json
{
  "id": "a7", "ref": "CAN-027-0007", "offer_id": "o1", "student_id": "u3",
  "letter": "…", "submitted_at": "…", "withdrawn": false,
  "coord": { "status": "a_examiner | complement | validee | refusee",
             "checklist": { "profil": true, "cv": true, "lettre": true, "eligibilite": true },
             "note": "note interne Coordination", "motif": "motif communiqué à l'étudiant",
             "message_entreprise": "mot joint à la transmission", "reviewed_at": "…", "reviewed_by": "…" },
  "ent":   { "status": "nouvelle | examen | entretien | retenue | non_retenue",
             "note": "note privée entreprise",
             "interview": { "at": "2027-05-12T10:00", "mode": "Sur site | Visioconférence | Téléphone", "lieu": "…" },
             "updated_at": "…" },
  "history": [ { "at": "…", "actor": "…", "role": "etudiant | coordination | entreprise", "action": "…", "detail": "…" } ]
}
```

## SQL (MySQL 8)

```sql
CREATE TABLE job_offers (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY, ref VARCHAR(20) NOT NULL UNIQUE,
  entreprise_id BIGINT UNSIGNED NOT NULL, titre VARCHAR(160) NOT NULL, contrat VARCHAR(20) NOT NULL,
  lieu VARCHAR(80), secteur VARCHAR(80), salaire VARCHAR(80), limite DATE, description TEXT, profil TEXT,
  statut ENUM('brouillon','revue','publiee','fermee') NOT NULL DEFAULT 'revue',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (entreprise_id) REFERENCES users(id) ON DELETE CASCADE
);
CREATE TABLE applications (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY, ref VARCHAR(20) NOT NULL UNIQUE,
  offer_id BIGINT UNSIGNED NOT NULL, student_id BIGINT UNSIGNED NOT NULL,
  letter TEXT NOT NULL, submitted_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP, withdrawn TINYINT(1) NOT NULL DEFAULT 0,
  coord_status ENUM('a_examiner','complement','validee','refusee') NOT NULL DEFAULT 'a_examiner',
  coord_checklist JSON NULL, coord_note TEXT NULL, coord_motif TEXT NULL, coord_message_entreprise TEXT NULL,
  coord_reviewed_by BIGINT UNSIGNED NULL, coord_reviewed_at TIMESTAMP NULL,
  ent_status ENUM('nouvelle','examen','entretien','retenue','non_retenue') NULL,
  ent_note TEXT NULL, interview_at DATETIME NULL, interview_mode VARCHAR(20) NULL, interview_lieu VARCHAR(255) NULL,
  ent_updated_at TIMESTAMP NULL,
  FOREIGN KEY (offer_id) REFERENCES job_offers(id) ON DELETE CASCADE,
  FOREIGN KEY (student_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX ix_app_coord (coord_status, submitted_at),
  INDEX ix_app_offer (offer_id, coord_status, ent_status)
);
-- une seule candidature active par étudiant et par offre : à vérifier côté serveur (withdrawn = 0)
CREATE TABLE application_events (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY, application_id BIGINT UNSIGNED NOT NULL,
  actor_id BIGINT UNSIGNED NULL, role VARCHAR(20) NOT NULL, action VARCHAR(80) NOT NULL, detail TEXT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (application_id) REFERENCES applications(id) ON DELETE CASCADE
);
```

## Routes

| Rôle | Méthode | Route | Fonction du prototype |
|---|---|---|---|
| Étudiant | `GET` | `/api/offers` | `Jobs.offers()` |
| Étudiant | `POST` | `/api/applications` `{ offer_id, letter }` | `Jobs.apply()` |
| Étudiant | `GET` | `/api/applications/me` | `Jobs.mine()` |
| Étudiant | `PUT` | `/api/applications/:id/complement` `{ letter }` | `Jobs.resubmit()` |
| Étudiant | `POST` | `/api/applications/:id/withdraw` | `Jobs.withdraw()` |
| Coordination | `GET` | `/api/coord/applications?status=` | `Jobs.forCoord()` |
| Coordination | `PATCH` | `/api/coord/applications/:id/review` `{ decision, checklist, note, motif, message }` | `Jobs.review()` |
| Entreprise | `GET` | `/api/company/applications?offer=` (uniquement `coord_status = 'validee'` et ses offres) | `Jobs.forEntreprise()` |
| Entreprise | `PATCH` | `/api/company/applications/:id` `{ status, note, interview, message }` | `Jobs.entUpdate()` |
| Coordination, entreprise, étudiant | `GET` | `/api/applications/:id/cv` (contrôle d'accès ci-dessus) | `Jobs.cvFor()` |

Règles serveur : `motif` obligatoire pour `complement` et `refusee` ; date d'entretien obligatoire et future pour `entretien` ;
aucune action entreprise si la candidature est retirée ; l'entreprise est déduite de la session, jamais du corps de la requête.

## Interfaces

| Rôle | Menu | Fichier |
|---|---|---|
| Étudiant | « Offres et candidatures » (`#/emplois`) | `js/jobs.js` → `JobsUI.student` |
| Coordination (et super admin) | « Candidatures » (`#/coord/candidatures`) | `JobsUI.coord` |
| Entreprise | « Candidatures reçues » (`#/candidatures`) | `JobsUI.entreprise` |

Styles : `css/jobs.css`. Les badges du menu indiquent le travail en attente (à examiner, nouvelles, compléments demandés).
