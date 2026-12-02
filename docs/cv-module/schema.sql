-- ─────────────────────────────────────────────────────────────
-- STEP-Up · Module CV en ligne — migration MySQL 8 / MariaDB 10.6
-- Une ligne par CV : un auto-save = un seul UPDATE (sections en JSON).
-- Les versions figées sont dans cv_versions (historique, restauration).
-- PostgreSQL : remplacer JSON par JSONB, TINYINT(1) par BOOLEAN,
--              ON UPDATE CURRENT_TIMESTAMP par un trigger.
-- ─────────────────────────────────────────────────────────────

CREATE TABLE cvs (
  id                    BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id               BIGINT UNSIGNED NOT NULL,
  slug                  VARCHAR(64)  NOT NULL,              -- /cv/{slug}
  is_public             TINYINT(1)   NOT NULL DEFAULT 0,

  -- Apparence
  template              ENUM('classique','moderne','minimal') NOT NULL DEFAULT 'moderne',
  color                 CHAR(7)      NOT NULL DEFAULT '#533afd',
  photo_frame           ENUM('rect','rounded') NOT NULL DEFAULT 'rect',

  -- Photo passeport (fichier original stocké une fois, recadrage non destructif)
  passport_photo_url    VARCHAR(512) NULL,                  -- ex. /storage/cv/42/a1b2c3.jpg
  passport_crop_data    JSON         NULL,                  -- {"zoom":1.35,"cx":0.5,"cy":0.42,"w":1050,"h":1400}
  show_passport_photo   TINYINT(1)   NOT NULL DEFAULT 1,

  -- Contenu
  personal              JSON         NOT NULL,              -- full_name, title, summary, phone, email, city, country, linkedin, github, portfolio
  sections              JSON         NOT NULL,              -- [{key, visible, items:[{id, visible, ...champs}]}] — l'ordre du tableau = l'ordre d'affichage

  version               INT UNSIGNED NOT NULL DEFAULT 0,     -- incrémentée à chaque « Mettre à jour mon CV »
  created_at            TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at            TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  CONSTRAINT uq_cvs_user UNIQUE (user_id),
  CONSTRAINT uq_cvs_slug UNIQUE (slug),
  CONSTRAINT fk_cvs_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT ck_cvs_color CHECK (color REGEXP '^#[0-9a-fA-F]{6}$')
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Page publique : lecture par slug, uniquement si public
CREATE INDEX ix_cvs_public_slug ON cvs (is_public, slug);

CREATE TABLE cv_versions (
  id                    BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  cv_id                 BIGINT UNSIGNED NOT NULL,
  version               INT UNSIGNED NOT NULL,
  snapshot              JSON         NOT NULL,              -- copie de template, color, photo_frame, passport_*, personal, sections
  saved_at              TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT uq_cv_versions UNIQUE (cv_id, version),
  CONSTRAINT fk_cv_versions_cv FOREIGN KEY (cv_id) REFERENCES cvs(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Fichiers photo : permet de garder l'ancienne photo tant qu'une version la référence
CREATE TABLE cv_photos (
  id                    BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id               BIGINT UNSIGNED NOT NULL,
  path                  VARCHAR(512) NOT NULL,
  mime                  VARCHAR(32)  NOT NULL,              -- image/jpeg | image/png | image/webp
  bytes                 INT UNSIGNED NOT NULL,              -- ≤ 5 242 880
  width                 INT UNSIGNED NOT NULL,              -- ≥ 300
  height                INT UNSIGNED NOT NULL,              -- ≥ 400
  created_at            TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_cv_photos_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Conserver uniquement les 10 dernières versions (à lancer après chaque insertion de version)
-- DELETE FROM cv_versions WHERE cv_id = ? AND version <= (SELECT v FROM (SELECT MAX(version) - 10 AS v FROM cv_versions WHERE cv_id = ?) t);
