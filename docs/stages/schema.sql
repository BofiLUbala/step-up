-- ─────────────────────────────────────────────────────────────
-- STEP-Up · Stages académiques, cotations par lot, rectifications, messagerie
-- MySQL 8 / MariaDB 10.6 · utf8mb4. Complète docs/referentiels/schema.sql
-- (users, universities, job_offers, interviews_calendar) et docs/candidatures (applications).
-- ─────────────────────────────────────────────────────────────

-- Rôle UNIVERSITY_ADMIN : un compte rattaché à un établissement validé du référentiel
ALTER TABLE users
  MODIFY COLUMN role ENUM('CANDIDATE','COMPANY','UNIVERSITY_ADMIN','COORDINATION','SUPERADMIN') NOT NULL,
  ADD COLUMN managed_university_id BIGINT UNSIGNED NULL,            -- obligatoire si role = UNIVERSITY_ADMIN
  ADD CONSTRAINT fk_users_managed_univ FOREIGN KEY (managed_university_id) REFERENCES universities(id),
  ADD CONSTRAINT ck_univ_admin CHECK (role <> 'UNIVERSITY_ADMIN' OR managed_university_id IS NOT NULL);

-- 1. Code d'autorisation de stage académique (vaut lettre officielle de stage)
CREATE TABLE internship_auth_codes (
  id              BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  code            VARCHAR(32)  NOT NULL UNIQUE,                     -- SA-UNIKIN-27XXXXXX-C (C = caractère de contrôle)
  student_id      BIGINT UNSIGNED NOT NULL,
  university_id   BIGINT UNSIGNED NOT NULL,
  issued_by       BIGINT UNSIGNED NOT NULL,                          -- compte UNIVERSITY_ADMIN (Coordination de l'établissement)
  max_uses        TINYINT UNSIGNED NOT NULL DEFAULT 2,
  current_uses    TINYINT UNSIGNED NOT NULL DEFAULT 0,
  status          ENUM('active','validated_and_locked','revoked','expired') NOT NULL DEFAULT 'active',
  internship_start DATE NOT NULL, internship_end DATE NOT NULL, duration_label VARCHAR(60) NULL,
  faculty         VARCHAR(160) NULL, promotion VARCHAR(80) NULL, academic_supervisor VARCHAR(160) NOT NULL, purpose VARCHAR(255) NULL,
  letter_ref      VARCHAR(40)  NOT NULL,                            -- LSA/UNIKIN/027/0002
  letter_pdf_path VARCHAR(512) NULL,                                -- PDF généré à l'émission
  locked_at       TIMESTAMP NULL, locked_application_id BIGINT UNSIGNED NULL,
  revoked_at      TIMESTAMP NULL, revoke_reason VARCHAR(255) NULL,
  expires_at      DATE NOT NULL,
  created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CHECK (current_uses <= max_uses),
  CHECK (internship_end > internship_start),
  INDEX ix_code_student (student_id, status),
  FOREIGN KEY (student_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (university_id) REFERENCES universities(id),
  FOREIGN KEY (issued_by) REFERENCES users(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
-- Un seul code actif par étudiant (MySQL 8 : index sur colonne générée)
ALTER TABLE internship_auth_codes ADD COLUMN active_key BIGINT UNSIGNED AS (IF(status = 'active', student_id, NULL)) STORED, ADD UNIQUE KEY uq_one_active (active_key);

CREATE TABLE internship_auth_code_uses (                            -- quota : une ligne par entreprise sollicitée
  id             BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  code_id        BIGINT UNSIGNED NOT NULL,
  application_id BIGINT UNSIGNED NOT NULL UNIQUE,
  company_id     BIGINT UNSIGNED NOT NULL,
  used_at        TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_code_company (code_id, company_id),
  FOREIGN KEY (code_id) REFERENCES internship_auth_codes(id) ON DELETE CASCADE,
  FOREIGN KEY (application_id) REFERENCES applications(id) ON DELETE CASCADE,
  FOREIGN KEY (company_id) REFERENCES users(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

ALTER TABLE applications
  ADD COLUMN auth_code_id BIGINT UNSIGNED NULL,
  ADD COLUMN closed_reason VARCHAR(255) NULL,                      -- clôture automatique (code verrouillé ailleurs)
  ADD CONSTRAINT fk_app_code FOREIGN KEY (auth_code_id) REFERENCES internship_auth_codes(id);

-- 2. Stages (créés quand l'entreprise passe un candidat à « Retenu » sur une offre de stage)
CREATE TABLE internships (
  id              BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  ref             VARCHAR(20) NOT NULL UNIQUE,                      -- STG-027-0003
  application_id  BIGINT UNSIGNED NULL UNIQUE,
  student_id      BIGINT UNSIGNED NOT NULL,
  company_id      BIGINT UNSIGNED NOT NULL,
  university_id   BIGINT UNSIGNED NULL,
  offer_id        BIGINT UNSIGNED NULL,
  title           VARCHAR(160) NOT NULL,
  type            ENUM('STAGE_ACA','STAGE_PRO') NOT NULL,
  start_date      DATE NOT NULL, end_date DATE NOT NULL,
  supervisor_name VARCHAR(160) NOT NULL, supervisor_email VARCHAR(190) NULL, supervisor_phone VARCHAR(40) NULL,  -- maître de stage
  status          ENUM('en_cours','termine','interrompu') NOT NULL DEFAULT 'en_cours',
  created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX ix_intern_company (company_id), INDEX ix_intern_univ (university_id),
  FOREIGN KEY (student_id) REFERENCES users(id), FOREIGN KEY (company_id) REFERENCES users(id),
  FOREIGN KEY (university_id) REFERENCES universities(id), FOREIGN KEY (application_id) REFERENCES applications(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. Cotation sur 20 (une par stage) + lots
CREATE TABLE evaluation_batches (
  id            BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  ref           VARCHAR(20) NOT NULL UNIQUE,                        -- LOT-027-0002
  company_id    BIGINT UNSIGNED NOT NULL,
  university_id BIGINT UNSIGNED NOT NULL,                           -- un lot par établissement destinataire
  sent_by       BIGINT UNSIGNED NOT NULL,
  sent_at       TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  item_count    SMALLINT UNSIGNED NOT NULL,
  FOREIGN KEY (company_id) REFERENCES users(id), FOREIGN KEY (university_id) REFERENCES universities(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE internship_evaluations (
  id              BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  internship_id   BIGINT UNSIGNED NOT NULL UNIQUE,
  score_behavior  DECIMAL(3,1) NULL CHECK (score_behavior BETWEEN 0 AND 8),     -- savoir-être / discipline
  score_technical DECIMAL(3,1) NULL CHECK (score_technical BETWEEN 0 AND 8),    -- compétences techniques / exécution
  score_initiative DECIMAL(3,1) NULL CHECK (score_initiative BETWEEN 0 AND 4),  -- initiative / autonomie
  total           DECIMAL(4,1) AS (score_behavior + score_technical + score_initiative) STORED,
  mention         VARCHAR(40) NULL,                                 -- calculée : ≥18 LPGD, ≥16 GD, ≥14 D, ≥10 S, <10 Ajourné
  strengths TEXT NULL, improvements TEXT NULL, general_comment TEXT NULL,
  hr_recommendation ENUM('embauche','prolongation','recommande','reserve','non') NULL,
  status          ENUM('a_faire','brouillon','transmitted_locked','unlocked') NOT NULL DEFAULT 'a_faire',
  version         SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  batch_id        BIGINT UNSIGNED NULL,
  transmitted_at  TIMESTAMP NULL,
  unlock_until    TIMESTAMP NULL,                                   -- déverrouillage temporaire (rectification approuvée)
  academic_status ENUM('recue','validee') NULL,
  academic_validated_by BIGINT UNSIGNED NULL, academic_validated_at TIMESTAMP NULL,
  updated_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX ix_eval_batch (batch_id), INDEX ix_eval_status (status, academic_status),
  INDEX ix_eval_unlock (status, unlock_until),                      -- tâche planifiée de reverrouillage
  FOREIGN KEY (internship_id) REFERENCES internships(id) ON DELETE CASCADE,
  FOREIGN KEY (batch_id) REFERENCES evaluation_batches(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. Rectification des cotations verrouillées
CREATE TABLE evaluation_rectification_requests (
  id              BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  evaluation_id   BIGINT UNSIGNED NOT NULL,
  requested_by    BIGINT UNSIGNED NOT NULL,                          -- maître de stage (COMPANY)
  reason          ENUM('saisie','oubli','periode','contestation','autre') NOT NULL,
  justification   TEXT NOT NULL,
  current_scores  JSON NOT NULL,                                     -- {behavior, technical, initiative, total}
  proposed_scores JSON NOT NULL,
  status          ENUM('en_attente','approuvee','refusee','appliquee','expiree') NOT NULL DEFAULT 'en_attente',
  decided_by      BIGINT UNSIGNED NULL, decided_at TIMESTAMP NULL, decision_note TEXT NULL,
  unlock_hours    TINYINT UNSIGNED NULL, unlock_until TIMESTAMP NULL,
  created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP, closed_at TIMESTAMP NULL,
  INDEX ix_rect_status (status),
  FOREIGN KEY (evaluation_id) REFERENCES internship_evaluations(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Journal d'audit immuable (aucun UPDATE/DELETE : à garantir par droits SQL ou trigger)
CREATE TABLE evaluation_audit_log (
  id            BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  evaluation_id BIGINT UNSIGNED NOT NULL,
  actor_id      BIGINT UNSIGNED NULL,                                -- NULL = système (reverrouillage automatique)
  actor_role    VARCHAR(30) NOT NULL,
  action        VARCHAR(120) NOT NULL,                               -- saisie, transmission, demande, approbation, refus, rectification, reverrouillage, validation
  before_state  JSON NULL, after_state JSON NULL, reason TEXT NULL,
  ip_address    VARBINARY(16) NULL,
  created_at    TIMESTAMP(3) DEFAULT CURRENT_TIMESTAMP(3),
  INDEX ix_audit_eval (evaluation_id, created_at),
  FOREIGN KEY (evaluation_id) REFERENCES internship_evaluations(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CREATE TRIGGER trg_audit_no_update BEFORE UPDATE ON evaluation_audit_log FOR EACH ROW SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Journal d''audit en lecture seule';
CREATE TRIGGER trg_audit_no_delete BEFORE DELETE ON evaluation_audit_log FOR EACH ROW SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Journal d''audit en lecture seule';

-- 5. Messagerie Université ↔ Maître de stage
CREATE TABLE internship_threads (
  id            BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  type          ENUM('individuel','groupe') NOT NULL,
  university_id BIGINT UNSIGNED NOT NULL,
  company_id    BIGINT UNSIGNED NOT NULL,
  internship_id BIGINT UNSIGNED NULL,                                -- renseigné si individuel (un fil par étudiant/stage)
  created_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_thread_individual (internship_id),
  INDEX ix_thread_pair (university_id, company_id, type),
  FOREIGN KEY (university_id) REFERENCES universities(id), FOREIGN KEY (company_id) REFERENCES users(id),
  FOREIGN KEY (internship_id) REFERENCES internships(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CREATE TABLE internship_thread_messages (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY, thread_id BIGINT UNSIGNED NOT NULL, sender_id BIGINT UNSIGNED NOT NULL,
  body TEXT NOT NULL, created_at TIMESTAMP(3) DEFAULT CURRENT_TIMESTAMP(3),
  INDEX ix_msg_thread (thread_id, created_at),
  FOREIGN KEY (thread_id) REFERENCES internship_threads(id) ON DELETE CASCADE, FOREIGN KEY (sender_id) REFERENCES users(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CREATE TABLE internship_thread_reads (
  thread_id BIGINT UNSIGNED NOT NULL, user_id BIGINT UNSIGNED NOT NULL, last_read_at TIMESTAMP(3) NOT NULL,
  PRIMARY KEY (thread_id, user_id),
  FOREIGN KEY (thread_id) REFERENCES internship_threads(id) ON DELETE CASCADE, FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
