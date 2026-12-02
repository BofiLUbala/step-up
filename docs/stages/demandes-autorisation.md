# Demandes d'autorisation de stage et entreprises ouvertes aux stages académiques

Prototype : `SU.Requests`, `SU.Companies`, `SU.Stage.companyValidate/companyDecline` (`js/store.js`) ; interfaces `StageUI.studentStage`, `StageUI.companyAvailability`, `StageUI.companyAuthorizations`, onglet « Demandes d'autorisation » de `uniCodes` (`js/stages.js`).
Complète [`API.md`](API.md) et [`schema.sql`](schema.sql).

## 1. Schéma SQL (PostgreSQL)

```sql
-- (b) Entreprises : disponibilité pour les stages académiques
ALTER TABLE companies
  ADD COLUMN is_open_for_academic_internship BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN academic_internship_capacity   SMALLINT NULL CHECK (academic_internship_capacity BETWEEN 1 AND 200),
  ADD COLUMN preferred_study_fields         JSONB    NOT NULL DEFAULT '[]'::jsonb,   -- ids de study_fields
  ADD COLUMN academic_availability_updated_at TIMESTAMPTZ NULL;

CREATE INDEX companies_open_aca_idx ON companies (is_open_for_academic_internship) WHERE is_open_for_academic_internship;

-- (a) Demandes d'autorisation de stage
CREATE TYPE stage_request_status AS ENUM ('pending', 'approved', 'rejected', 'cancelled');

CREATE TABLE stage_authorization_requests (
  id                       UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_user_id          UUID NOT NULL REFERENCES users(id),
  university_id            UUID NOT NULL REFERENCES universities(id),   -- copié du profil (lecture seule)
  study_field_id           UUID NULL REFERENCES study_fields(id),
  study_level_id           UUID NULL REFERENCES study_levels(id),
  company_choice_1_id      UUID NOT NULL REFERENCES companies(id),
  company_choice_2_id      UUID NOT NULL REFERENCES companies(id),
  desired_start_date       DATE NOT NULL,
  desired_end_date         DATE NOT NULL,
  academic_year            VARCHAR(9) NOT NULL,                           -- ex. 2026-2027
  message                  TEXT NULL,
  status                   stage_request_status NOT NULL DEFAULT 'pending',
  rejection_reason         TEXT NULL,
  code_id                  UUID NULL REFERENCES internship_auth_codes(id),
  generated_code           VARCHAR(24) NULL,
  authorization_letter_url TEXT NULL,
  validated_by_user_id     UUID NULL REFERENCES users(id),
  validated_at             TIMESTAMPTZ NULL,
  created_at               TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at               TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT sar_distinct_companies CHECK (company_choice_1_id <> company_choice_2_id),
  CONSTRAINT sar_period CHECK (desired_end_date > desired_start_date)
);
-- une seule demande en attente par étudiant
CREATE UNIQUE INDEX sar_one_pending ON stage_authorization_requests (student_user_id) WHERE status = 'pending';
CREATE INDEX sar_university_status ON stage_authorization_requests (university_id, status, created_at DESC);

-- Code : restreint aux 2 entreprises de la demande
ALTER TABLE internship_auth_codes
  ADD COLUMN request_id           UUID NULL REFERENCES stage_authorization_requests(id),
  ADD COLUMN allowed_company_ids  UUID[] NOT NULL DEFAULT '{}',
  ADD COLUMN locked_by_company_id UUID NULL REFERENCES companies(id);

CREATE TABLE internship_code_company_responses (
  code_id     UUID NOT NULL REFERENCES internship_auth_codes(id),
  company_id  UUID NOT NULL REFERENCES companies(id),
  response    VARCHAR(12) NOT NULL DEFAULT 'en_attente'   -- en_attente | validee | declinee | cloturee
              CHECK (response IN ('en_attente','validee','declinee','cloturee')),
  reason      TEXT NULL,
  responded_at TIMESTAMPTZ NULL,
  PRIMARY KEY (code_id, company_id)
);
```

## 2. Règle « entreprise disponible »

Une entreprise apparaît dans les sélecteurs de l'étudiant si :

```
role = entreprise  AND  statut = actif
AND ( is_open_for_academic_internship
      OR EXISTS (offre type STAGE_ACA, statut publiée, date limite >= aujourd'hui) )
```

Badges renvoyés : « Ouvert aux demandes de stage » (si `is_open_for_academic_internship`) et/ou « Offre active » (si au moins une offre `STAGE_ACA` publiée).

## 3. Endpoints

| Méthode | Route | Rôle | Effet |
|---|---|---|---|
| `GET` | `/api/company/internship-availability` | entreprise | `{ open, capacity, fields[] }` |
| `PATCH` | `/api/company/internship-availability` | entreprise | Corps partiel `{ open?, capacity?, fields? }`. `capacity` : 1–200 ou `null` (illimité) ; `fields` normalisés (filières inconnues ajoutées en « à valider »). Sauvegarde immédiate (bascule et saisie). |
| `GET` | `/api/companies/available-for-academic-internship?q=&exclude=` | étudiant | `[{ id, name, ville, pays, open, capacity, fields, offers, badges[] }]` ; `exclude` retire le 1er choix de la liste du 2e. |
| `GET` | `/api/stage-requests/context` | étudiant | Université, filière, niveau (lecture seule) + `can_request` et `reason` (pas d'université, université non validée, pas de compte Département des stages, code actif, demande déjà en attente). |
| `POST` | `/api/stage-requests` | étudiant | `{ company_choice_1_id, company_choice_2_id, desired_start_date, desired_end_date, academic_year, message? }` → `201` status `pending`. Erreurs `409` (déjà en attente / code actif), `422` (entreprises identiques ou indisponibles, période invalide). |
| `GET` | `/api/stage-requests/mine` | étudiant | Historique + statut temps réel (SSE/WebSocket `stage_request.updated`). |
| `GET` | `/api/university/stage-requests?status=` | universite | Demandes des étudiants de son établissement. |
| `POST` | `/api/university/stage-requests/{id}/approve` | universite | `{ start, end, duree, promotion, faculte, encadreur, objet }` — **« Valider & Générer le Code »**, voir §4. |
| `POST` | `/api/university/stage-requests/{id}/reject` | universite | `{ reason }` (obligatoire) ; e-mail à l'étudiant. |
| `GET` | `/api/internship-codes/{id}/letter.pdf` | étudiant, universite, entreprises autorisées | Lettre officielle (code, étudiant, filière, 2 entreprises). |
| `GET` | `/api/company/internship-authorizations` | entreprise | Codes où l'entreprise figure dans `allowed_company_ids`, avec sa réponse. |
| `POST` | `/api/company/internship-authorizations/{codeId}/validate` | entreprise | `{ intitule, debut, fin, maitre, tel }` → verrouille le code, crée le stage. |
| `POST` | `/api/company/internship-authorizations/{codeId}/decline` | entreprise | `{ reason }`. |

## 4. « Valider & Générer le Code » : une seule transaction

```
BEGIN;
  SELECT … FROM stage_authorization_requests WHERE id = :id FOR UPDATE;  -- status = 'pending' sinon 409
  -- revérifie : 2 entreprises toujours disponibles, aucun code actif pour l'étudiant
  INSERT INTO internship_auth_codes (…, request_id, allowed_company_ids = {c1, c2}) RETURNING id, code;
  INSERT INTO internship_code_company_responses (code, c1, 'en_attente'), (code, c2, 'en_attente');
  UPDATE stage_authorization_requests SET status='approved', code_id, generated_code,
         authorization_letter_url, validated_by_user_id, validated_at = now();
  INSERT INTO audit_log (…'stage_request.approved'…);
  INSERT INTO outbox (e-mail étudiant + e-mails aux 2 entreprises);   -- envoyés après COMMIT
COMMIT;
```

En cas d'erreur, rien n'est conservé : le prototype le reproduit en restaurant un instantané JSON de la base.

## 5. Verrouillage par l'entreprise

- `verify(code, offer)` renvoie `not_allowed` si l'entreprise de l'offre n'est pas dans `allowed_company_ids`.
- Dès qu'une entreprise valide (par une candidature retenue ou par « Valider le stage ») :
  - `locked_by_company_id` est renseigné et sa réponse passe à `validee` ;
  - l'autre entreprise passe à `cloturee`, et ses candidatures en cours avec ce code sont clôturées ;
  - l'étudiant, l'université et l'autre entreprise sont notifiés ;
  - une entrée d'audit est écrite.

## 6. E-mails (complément à `emails.md`)

- **Demande reçue** (au Département des stages) : « Nouvelle demande d'autorisation de stage — {étudiant}, {filière} ».
- **Demande validée** (à l'étudiant) : code, période, 2 entreprises, lien de téléchargement de la lettre.
- **Autorisation reçue** (aux 2 entreprises) : « {étudiant} est autorisé(e) à effectuer son stage académique chez vous ou chez {autre entreprise} ».
- **Demande refusée** (à l'étudiant) : motif.
- **Code verrouillé** (à l'autre entreprise et à l'université) : « validé par {entreprise} ».
