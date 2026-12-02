# STEP-Up · site et plateforme (prototype)

| Page | Accès |
|---|---|
| `index.html` | Site public, ouvert aux visiteurs sans compte |
| `connexion.html` | Connexion, création de compte (étudiant / entreprise), mot de passe oublié |
| `app.html` | Espace connecté : tableau de bord, messagerie, profil, administration (super admin) |

## Lancer en local

```powershell
powershell -ExecutionPolicy Bypass -File serve.ps1
```

Puis ouvrir http://localhost:5173. Les pages connectées doivent être servies en `http://` (pas en double-clic sur le fichier).

## Comptes de démonstration

Boutons « Comptes de démonstration » sur `connexion.html`. Adresses et mot de passe : `DEMO_ACCOUNTS` et `DEMO_PASSWORD` dans `js/store.js`.
Super admin → Paramètres → « Réinitialiser » remet toutes les données à l’état initial.

## Ce qui est simulé (à brancher sur un serveur)

Toutes les données vivent dans le `localStorage` du navigateur (`js/store.js`). Pour la production :

- **Authentification** : remplacer `login`, `register`, `forgot`… par des appels à l’API (mots de passe hachés côté serveur, sessions en cookie `HttpOnly`).
- **Messagerie e-mail** : renseigner `CONFIG.apiBase` dans `js/store.js` et implémenter côté serveur :
  - `GET /mail/oauth/gmail/start` → OAuth Google, scope `gmail.send`
  - `GET /mail/oauth/outlook/start` → OAuth Microsoft, scope `Mail.Send`
  - `POST /mail/send` `{ via, from, to[], subject, text }` → Gmail API `users.messages.send`, Microsoft Graph `/me/sendMail`, ou relais SMTP STEP-Up (`Reply-To` = adresse de l’utilisateur).
  Les jetons OAuth restent sur le serveur, jamais dans le navigateur.
- **Actualités et e-Valve** : les fichiers (avis PDF/JPEG, couvertures) sont stockés dans IndexedDB (`SU.Files`). Le contrôle d’accès de la Student Valve doit être appliqué par le serveur. Le schéma, les politiques RLS et les endpoints sont décrits dans `docs/actualites-evalve/API.md`.

## Backend Django + JWT (nouveau)

Le dossier `backend/` contient l'API Django REST Framework : authentification JWT (accès en mémoire, rafraîchissement en cookie HttpOnly), règles de mot de passe, verrouillage, rôles, messagerie, offres, candidatures et tableau de bord. Quand l'API tourne sur `http://localhost:8000`, la connexion et l'inscription passent par elle ; sinon le prototype reste en mode local.

Démarrage, tests, test d'intrusion et résultats : voir [docs/RAPPORT-AUDIT-SECURITE.md](docs/RAPPORT-AUDIT-SECURITE.md).
