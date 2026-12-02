# Module CV en ligne · modèle, API et intégration

Dans ce prototype, les données vivent dans le navigateur (`js/store.js`, objet `SU.CV`).
Chaque fonction correspond à une route REST ci-dessous : pour passer en production, remplacez le corps de la fonction par un `fetch` vers la route.

## 1. Modèle de données (JSON)

```json
{
  "user_id": "u3",
  "slug": "grace-mbuyi",
  "is_public": true,
  "template": "moderne",                 // classique | moderne | minimal
  "color": "#533afd",
  "photo_frame": "rect",                 // rect | rounded
  "passport_photo_url": "/storage/cv/u3/a1b2c3.jpg",
  "passport_crop_data": { "zoom": 1.35, "cx": 0.5, "cy": 0.42, "w": 1050, "h": 1400 },
  "show_passport_photo": true,
  "personal": {
    "full_name": "Grâce Mbuyi", "title": "Comptable junior", "summary": "…",
    "phone": "+243 …", "email": "…", "city": "Kinshasa", "country": "RDC",
    "linkedin": "…", "github": "…", "portfolio": "…"
  },
  "sections": [
    { "key": "experience", "visible": true, "items": [
      { "id": "i1", "visible": true, "role": "…", "company": "…", "city": "…",
        "start": "2026-02", "end": "2026-07", "current": false, "description": "…" } ] },
    { "key": "education",  "visible": true, "items": [ { "id": "…", "diploma": "…", "school": "…", "city": "…", "start": "…", "end": "…", "current": false, "description": "…" } ] },
    { "key": "skills",     "visible": true, "items": [ { "id": "…", "name": "…", "level": 4 } ] },
    { "key": "languages",  "visible": true, "items": [ { "id": "…", "name": "…", "level": "B2 · Intermédiaire supérieur" } ] },
    { "key": "projects",   "visible": true, "items": [ { "id": "…", "title": "…", "link": "…", "date": "2027-03", "description": "…" } ] },
    { "key": "references", "visible": true, "items": [ { "id": "…", "name": "…", "role": "…", "company": "…", "contact": "…" } ] }
  ],
  "version": 3,
  "created_at": "…", "updated_at": "…"
}
```

**Recadrage non destructif.** L'image d'origine est conservée ; seul `passport_crop_data` change quand on réajuste.
`zoom` ≥ 1 (1 = l'image couvre juste le cadre 3:4), `cx`/`cy` = point de l'image (0 à 1) placé au centre du cadre, `w`/`h` = dimensions de l'image.
Le rendu est calculé en pourcentages du cadre (`CVCore.cropStyle`) : même cadrage quelle que soit la taille d'affichage, le modèle ou l'impression.

**Ordre et masquage.** L'ordre du tableau `sections` (et de chaque `items`) est l'ordre d'affichage. `visible: false` masque sans supprimer.

Migration SQL : [`schema.sql`](schema.sql) (tables `cvs`, `cv_versions`, `cv_photos`).

## 2. Routes API

Toutes les routes `/api/cv/me…` exigent la session ; le `user_id` vient **toujours** de la session, jamais du corps de la requête.

| Méthode | Route | Rôle | Réponse |
|---|---|---|---|
| `GET` | `/api/cv/me` | CV de l'utilisateur connecté (créé vide au premier appel) | `200` CV |
| `PUT` | `/api/cv/me` | Auto-save : remplace `template, color, photo_frame, show_passport_photo, passport_crop_data, personal, sections` | `200 { updated_at }` |
| `PUT` | `/api/cv/me?version=1` | « Mettre à jour mon CV » : même chose + nouvelle ligne `cv_versions`, `version + 1` | `200 { version, updated_at }` |
| `POST` | `/api/cv/me/photo` | Upload `multipart/form-data` (`photo`), remplace la photo | `201 { passport_photo_url, w, h }` |
| `PUT` | `/api/cv/me/photo/crop` | Réajuste le cadrage `{ zoom, cx, cy }` | `200` |
| `DELETE` | `/api/cv/me/photo` | Retire la photo (`passport_photo_url = NULL`) | `204` |
| `PATCH` | `/api/cv/me/visibility` | `{ "is_public": true }` | `200` |
| `PATCH` | `/api/cv/me/slug` | `{ "slug": "grace-mbuyi" }` — unique, `[a-z0-9-]{3,64}` | `200` ou `409` |
| `GET` | `/api/cv/me/versions` | 10 dernières versions `{ version, saved_at }` | `200` |
| `POST` | `/api/cv/me/versions/:n/restore` | Restaure la version `n` (crée une nouvelle version) | `200` CV |
| `GET` | `/api/public/cv/:slug` | Lecture seule, sans session. `404` si introuvable **ou privé** (ne pas révéler l'existence) | `200` CV sans `user_id`, `versions` |

**Règles côté serveur pour la photo :**
- types acceptés `image/jpeg`, `image/png`, `image/webp` (vérifier les octets magiques, pas seulement l'extension) ;
- 5 Mo maximum, au moins 300 × 400 px (`413` / `422` avec un message clair sinon) ;
- réencoder en JPEG (supprime les métadonnées EXIF, dont la géolocalisation) ;
- conserver l'ancien fichier tant qu'une version de `cv_versions` le référence.

**Validation de `PUT /api/cv/me`** : longueur maximale par champ, `color` au format `#RRGGBB`, `template` dans la liste, liens en `http(s)` uniquement, 50 entrées maximum par section.

## 3. Front-end (fichiers du prototype)

| Fichier | Contenu |
|---|---|
| `js/cv-core.js` | Schéma des sections, rendu des 3 modèles (partagé éditeur / page publique / PDF), calcul du recadrage |
| `js/cv-editor.js` | Éditeur split-screen : photo + recadrage, informations, sections CRUD, glisser-déposer, auto-save, versions, partage + QR, export PDF |
| `css/cv.css` | Styles de l'éditeur, des 3 modèles et de l'impression A4 (`@media print`) |
| `cv.html` | Page publique en lecture seule, servie sur `/cv/{slug}` |

## 4. Brancher le module dans l'application

1. **Menu** (`js/app.js`) : l'entrée `["/cv", "Mon CV", "cv"]` est ajoutée au menu du rôle `etudiant`, et la route `"/cv": { r: vCV, roles: ["etudiant"] }`.
   Pour l'ouvrir à d'autres rôles, ajoutez le rôle dans `roles` et l'entrée dans `NAV`.
2. **Authentification** : la route est derrière la garde existante de `app.html` (redirection vers `connexion.html` sans session).
   `SU.CV.mine()` lit l'utilisateur dans la session ; côté serveur, faites de même avec votre middleware (`auth`, `$request->user()`, `req.user`…).
3. **Scripts** à charger dans `app.html` : `css/cv.css`, `js/cv-core.js`, `js/cv-editor.js` (après `store.js`, avant `app.js`).
4. **Route publique** : `serve.ps1` sert `cv.html` pour toute URL `/cv/{slug}`. En production, déclarez une route équivalente
   (Next.js `app/cv/[slug]/page.tsx`, Laravel `Route::get('/cv/{slug}', …)`, Nginx `rewrite ^/cv/[a-z0-9-]+/?$ /cv.html;`).
5. **QR code** : généré dans le navigateur par `qrcode-generator` (chargé depuis cdnjs à l'ouverture de « Partager »). Hors ligne, le lien reste disponible mais pas le QR.
