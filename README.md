# STEP-Up · plateforme

```
backend/    API Django + DRF + JWT (comptes, sessions, messagerie, offres, candidatures, sécurité)
frontend/   Application React (Vite) + site public ; modules métier encore en JS « classique » dans public/js
docs/       Spécifications d'API, schémas SQL, rapport d'audit
```

## Lancer

Double-cliquer sur `Lancer STEP-Up.cmd` (Node.js 18+ requis ; l'API démarre aussi si elle est installée avec `backend/Installer l API.cmd`).
Manuellement : `cd backend && .venv\Scripts\python.exe manage.py runserver` puis `cd frontend && npm install && npm run dev` → http://localhost:5173.
En développement, Vite relaie `/api` vers Django (même origine : pas de CORS, cookie JWT HttpOnly).

## Connexion

- **Saisie manuelle** : e-mail + mot de passe (8 caractères minimum, lettres et chiffres, confirmation vérifiée à la frappe).
- **Google** : bouton « Continuer avec Google ». Créer un *ID client OAuth* de type « Application Web » dans Google Cloud Console
  (origine JavaScript autorisée : `http://localhost:5173`), puis renseigner `GOOGLE_CLIENT_ID=…` dans `backend/.env` et redémarrer l'API.
  Le jeton Google est vérifié par le serveur ; un nouvel utilisateur Google devient étudiant (ou entreprise en attente de validation).
- Microsoft / Outlook a été retiré : envoi des e-mails par Gmail ou par le relais STEP-Up.

## Migration React (par étapes)

Réécrits en React : connexion, inscription, mot de passe oublié, coquille (menus, panneau), tableaux de bord, messagerie, profil,
utilisateurs, sécurité & sessions, journal, paramètres. Encore en JS classique, affichés dans React sans changement :
CV, Cohorte 1, offres et candidatures, agenda, stages et cotations, actualités et e-Valve, référentiels.

## Backend Django + JWT (nouveau)

Le dossier `backend/` contient l'API Django REST Framework : authentification JWT (accès en mémoire, rafraîchissement en cookie HttpOnly), règles de mot de passe, verrouillage, rôles, messagerie, offres, candidatures et tableau de bord. Quand l'API tourne sur `http://localhost:8000`, la connexion et l'inscription passent par elle ; sinon le prototype reste en mode local.

Démarrage, tests, test d'intrusion et résultats : voir [docs/RAPPORT-AUDIT-SECURITE.md](docs/RAPPORT-AUDIT-SECURITE.md).
