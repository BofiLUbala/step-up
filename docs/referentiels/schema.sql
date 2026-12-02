-- ─────────────────────────────────────────────────────────────
-- STEP-Up · Référentiels, offres, candidatures, rendez-vous et Cohorte 1
-- MySQL 8 / MariaDB 10.6 · utf8mb4. Complète docs/cv-module/schema.sql
-- et docs/candidatures/API.md (table applications).
-- Jeu de données initial : seed.sql (généré depuis js/ref-data.js).
-- ─────────────────────────────────────────────────────────────

-- 1. Géographie
CREATE TABLE countries (
  iso2        CHAR(2)      PRIMARY KEY,                 -- ISO 3166-1 alpha-2
  name_fr     VARCHAR(80)  NOT NULL,
  capital     VARCHAR(80)  NULL,
  search_alias VARCHAR(160) NULL,                       -- « RDC Congo-Kinshasa », « USA »…
  INDEX ix_countries_name (name_fr)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE cities (
  id          BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  country_iso CHAR(2)      NOT NULL,
  name        VARCHAR(120) NOT NULL,
  name_key    VARCHAR(120) NOT NULL,                    -- nom plié (sans accents, minuscules) pour dédoublonner
  is_capital  TINYINT(1)   NOT NULL DEFAULT 0,
  source      ENUM('referentiel','utilisateur') NOT NULL DEFAULT 'referentiel',
  created_by  BIGINT UNSIGNED NULL,
  created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_city (country_iso, name_key),
  INDEX ix_city_search (country_iso, name),
  FOREIGN KEY (country_iso) REFERENCES countries(iso2)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. Académique
CREATE TABLE universities (
  id          BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name        VARCHAR(200) NOT NULL,
  sigle       VARCHAR(30)  NULL,
  type        ENUM('public','prive') NULL,
  country_iso CHAR(2)      NOT NULL,
  city        VARCHAR(120) NOT NULL,
  address_avenue  VARCHAR(160) NULL,
  address_numero  VARCHAR(20)  NULL,
  address_commune VARCHAR(120) NULL,                    -- commune / quartier
  website     VARCHAR(255) NULL,
  status      ENUM('validee','en_attente_validation','rejetee') NOT NULL DEFAULT 'en_attente_validation',
  created_by  BIGINT UNSIGNED NULL,                     -- utilisateur ayant choisi « Autre »
  reviewed_by BIGINT UNSIGNED NULL,                     -- SuperAdmin
  reviewed_at TIMESTAMP NULL,
  merged_into BIGINT UNSIGNED NULL,                     -- doublon fusionné
  created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX ix_univ_search (status, country_iso, name),
  INDEX ix_univ_sigle (sigle),
  FOREIGN KEY (country_iso) REFERENCES countries(iso2),
  FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL,
  FOREIGN KEY (merged_into) REFERENCES universities(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE study_levels (
  id     VARCHAR(10)  PRIMARY KEY,                      -- bac, pro, bac2, bac3, bac4, bac5, ing, doc
  label  VARCHAR(120) NOT NULL,
  hint   VARCHAR(120) NULL,
  rank_  TINYINT UNSIGNED NOT NULL,                     -- comparaison « niveau minimum requis »
  search_keys VARCHAR(255) NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE fields_of_study (
  id        BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name      VARCHAR(160) NOT NULL,                      -- forme normalisée affichée
  name_key  VARCHAR(160) NOT NULL UNIQUE,               -- forme pliée : évite « Génie Logiciel » / « genie logiciel »
  source    ENUM('referentiel','utilisateur') NOT NULL DEFAULT 'referentiel',
  uses      INT UNSIGNED NOT NULL DEFAULT 0,
  created_by BIGINT UNSIGNED NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FULLTEXT INDEX ft_fields (name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Profil utilisateur (colonnes ajoutées à la table users existante)
ALTER TABLE users
  ADD COLUMN country_iso   CHAR(2) NULL,
  ADD COLUMN city          VARCHAR(120) NULL,
  ADD COLUMN address       VARCHAR(255) NULL,           -- siège pour les entreprises
  ADD COLUMN university_id BIGINT UNSIGNED NULL,
  ADD COLUMN study_level_id VARCHAR(10) NULL,
  ADD COLUMN field_of_study_id BIGINT UNSIGNED NULL,
  ADD CONSTRAINT fk_users_country FOREIGN KEY (country_iso) REFERENCES countries(iso2),
  ADD CONSTRAINT fk_users_univ FOREIGN KEY (university_id) REFERENCES universities(id) ON DELETE SET NULL,
  ADD CONSTRAINT fk_users_level FOREIGN KEY (study_level_id) REFERENCES study_levels(id),
  ADD CONSTRAINT fk_users_field FOREIGN KEY (field_of_study_id) REFERENCES fields_of_study(id) ON DELETE SET NULL;

-- 3. Offres (espace entreprise)
CREATE TABLE job_offers (
  id            BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  ref           VARCHAR(20)  NOT NULL UNIQUE,            -- EMP-2027-0013
  company_id    BIGINT UNSIGNED NOT NULL,                -- users.id (rôle entreprise)
  title         VARCHAR(160) NOT NULL,
  contract_type ENUM('CDI','CDD','STAGE_ACA','STAGE_PRO','PREMIER') NULL,   -- obligatoire pour publier
  description   TEXT NULL,
  profile       TEXT NULL,
  min_level_id  VARCHAR(10)  NULL,
  country_iso   CHAR(2)      NULL,
  city          VARCHAR(120) NULL,
  salary        VARCHAR(80)  NULL,
  deadline      DATE         NULL,
  status        ENUM('brouillon','publiee','cloturee') NOT NULL DEFAULT 'brouillon',
  published_at  TIMESTAMP NULL, closed_at TIMESTAMP NULL,
  created_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX ix_offers_public (status, deadline),
  INDEX ix_offers_company (company_id, status),
  FOREIGN KEY (company_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (min_level_id) REFERENCES study_levels(id),
  FOREIGN KEY (country_iso) REFERENCES countries(iso2)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE job_offer_fields (                          -- filières ciblées (N-N)
  offer_id BIGINT UNSIGNED NOT NULL, field_id BIGINT UNSIGNED NOT NULL,
  PRIMARY KEY (offer_id, field_id),
  FOREIGN KEY (offer_id) REFERENCES job_offers(id) ON DELETE CASCADE,
  FOREIGN KEY (field_id) REFERENCES fields_of_study(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. Candidatures : voir docs/candidatures/API.md (table applications).
--    ent_status inclut 'retenue' = « Retenu par l'entreprise » → rendez-vous obligatoire.

-- 5. Calendrier des rendez-vous (partagé entreprise / candidat)
CREATE TABLE interviews_calendar (
  id             BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  kind           ENUM('entretien','convocation') NOT NULL,   -- convocation = « Retenu par l'entreprise »
  application_id BIGINT UNSIGNED NOT NULL,
  company_id     BIGINT UNSIGNED NOT NULL,
  student_id     BIGINT UNSIGNED NOT NULL,
  offer_id       BIGINT UNSIGNED NOT NULL,
  day            DATE    NOT NULL,
  start_time     TIME    NOT NULL,
  end_time       TIME    NOT NULL,
  mode           ENUM('site','visio') NOT NULL,
  address        VARCHAR(255) NULL,                     -- obligatoire si site
  room_floor     VARCHAR(120) NULL,
  contact_name   VARCHAR(120) NULL,                     -- obligatoire si site
  contact_phone  VARCHAR(40)  NULL,
  video_link     VARCHAR(500) NULL,                     -- obligatoire si visio
  convocation_note TEXT NOT NULL,
  status         ENUM('confirme','annule','remplace') NOT NULL DEFAULT 'confirme',
  cancel_reason  VARCHAR(255) NULL,
  created_by     BIGINT UNSIGNED NOT NULL,
  created_at     TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at     TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CHECK (end_time > start_time),
  CHECK (start_time >= '07:00:00' AND end_time <= '20:00:00'),
  CHECK ((mode = 'site' AND address IS NOT NULL AND contact_name IS NOT NULL) OR (mode = 'visio' AND video_link IS NOT NULL)),
  INDEX ix_cal_company (company_id, day, status),        -- vérification des créneaux entreprise
  INDEX ix_cal_student (student_id, day, status),        -- vérification des créneaux candidat
  FOREIGN KEY (application_id) REFERENCES applications(id) ON DELETE CASCADE,
  FOREIGN KEY (company_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (student_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (offer_id) REFERENCES job_offers(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
-- Détection de conflit (dans une transaction, avec SELECT … FOR UPDATE sur l'agenda du jour) :
-- SELECT id FROM interviews_calendar WHERE status='confirme' AND day=:day
--   AND (company_id=:company OR student_id=:student) AND NOT (application_id=:app AND kind=:kind)
--   AND start_time < :end AND end_time > :start;

-- 6. Cohorte 1 (formulaire officiel + grille de sélection)
CREATE TABLE cohort_applications (
  id          BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  ref         VARCHAR(20) NULL UNIQUE,                  -- C1-027-0005 (attribué au dépôt)
  cohort      VARCHAR(20) NOT NULL DEFAULT 'C1-2026-2027',
  user_id     BIGINT UNSIGNED NOT NULL,
  status      ENUM('brouillon','deposee','preselection','entretien','deliberation','admis','attente','non_retenu','elimine') NOT NULL DEFAULT 'brouillon',
  form        JSON NOT NULL,                            -- sections A à F (structure : docs/referentiels/API.md)
  volet1      VARCHAR(3) NULL, volet2 VARCHAR(3) NULL,  -- 2A 2B 2C P3 P4 P5 (copiés pour filtrer)
  university_id BIGINT UNSIGNED NULL,
  elim_statut TINYINT(1) NOT NULL DEFAULT 0, elim_integrite TINYINT(1) NOT NULL DEFAULT 0, elim_disponibilite TINYINT(1) NOT NULL DEFAULT 0,
  mobility    JSON NULL,                                -- 7 critères renforcés (stage à l'étranger)
  decision_by BIGINT UNSIGNED NULL, decision_at TIMESTAMP NULL, decision_reason TEXT NULL, decision_score DECIMAL(5,1) NULL,
  submitted_at TIMESTAMP NULL,
  created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_cohort_user (cohort, user_id),
  INDEX ix_cohort_status (cohort, status),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (university_id) REFERENCES universities(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE cohort_documents (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY, application_id BIGINT UNSIGNED NOT NULL,
  kind ENUM('identite','statut_acad','releve','passeport','cv') NOT NULL,
  path VARCHAR(512) NULL, online_cv TINYINT(1) NOT NULL DEFAULT 0, mime VARCHAR(40) NULL, bytes INT UNSIGNED NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_doc (application_id, kind),
  FOREIGN KEY (application_id) REFERENCES cohort_applications(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Une grille par juré ; la note retenue est la moyenne des grilles complètes
CREATE TABLE cohort_evaluations (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY, application_id BIGINT UNSIGNED NOT NULL, juror_id BIGINT UNSIGNED NOT NULL,
  c1_parcours   DECIMAL(4,1) NULL CHECK (c1_parcours BETWEEN 0 AND 20),
  c2_motivation DECIMAL(4,1) NULL CHECK (c2_motivation BETWEEN 0 AND 25),
  c3_competences DECIMAL(4,1) NULL CHECK (c3_competences BETWEEN 0 AND 20),
  c4_experience DECIMAL(4,1) NULL CHECK (c4_experience BETWEEN 0 AND 20),
  c5_posture    DECIMAL(4,1) NULL CHECK (c5_posture BETWEEN 0 AND 15),
  comment TEXT NULL, updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_eval (application_id, juror_id),
  FOREIGN KEY (application_id) REFERENCES cohort_applications(id) ON DELETE CASCADE,
  FOREIGN KEY (juror_id) REFERENCES users(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
