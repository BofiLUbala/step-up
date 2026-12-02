/* ─────────────────────────────────────────────────────────────
   STEP-Up · langue de l'interface (Français / English)
   Le texte source de l'application est en français. En anglais, ce module
   traduit les textes d'interface connus (dictionnaire + règles), y compris
   ceux rendus après coup (MutationObserver). Les données saisies par les
   utilisateurs (noms, offres, messages) ne sont jamais traduites.
   API : SUi18n.lang, SUi18n.set("fr"|"en"), SUi18n.t("texte FR"), SUi18n.toggle()
   ───────────────────────────────────────────────────────────── */
(function () {
  const KEY = "stepup.lang";
  const EN = {
    // navigation et coquille
    "Tableau de bord": "Dashboard", "Messagerie": "Messages", "Mon profil": "My profile", "Profil": "Profile",
    "Actualités": "News", "e-Valve": "e-Board", "Voir le site": "View site", "Accueil": "Home", "Messages": "Messages",
    "Se déconnecter": "Sign out", "Menu": "Menu", "Le site": "Website", "Plus": "More", "Retour au site public": "Back to public site",
    "Navigation de l’espace": "Workspace navigation", "Navigation mobile": "Mobile navigation",
    "Candidature Cohorte 1": "Cohort 1 application", "Mon CV": "My CV", "Mon stage académique": "My academic internship",
    "Offres et candidatures": "Jobs & applications", "Mes rendez-vous": "My appointments", "Mes offres": "My job offers",
    "Candidatures reçues": "Received applications", "Agenda": "Calendar", "Stagiaires et cotations": "Interns & grades",
    "Messagerie établissements": "Institutions messages", "Codes de stage": "Internship codes", "Cotations reçues": "Received grades",
    "Messagerie maîtres de stage": "Internship supervisors messages", "Sélection Cohorte 1": "Cohort 1 selection",
    "Candidatures emploi": "Job applications", "Agenda des rendez-vous": "Appointments calendar", "Administration": "Administration",
    "Vue d’ensemble": "Overview", "Utilisateurs": "Users", "Référentiels": "Reference data", "Journal d’audit": "Audit log",
    "Paramètres": "Settings", "Information": "Information", "Personnel": "Personal", "Mon espace": "My workspace",
    // rôles et statuts
    "Super administrateur": "Super administrator", "Coordination": "Coordination", "Étudiant": "Student", "Entreprise": "Company",
    "Université / Institut": "University / Institute", "Actif": "Active", "En attente": "Pending", "Suspendu": "Suspended",
    "Compte suspendu": "Account suspended", "Rôle modifié": "Role changed", "Compte validé": "Account approved",
    // actions communes
    "Enregistrer": "Save", "Annuler": "Cancel", "Fermer": "Close", "Valider": "Approve", "Refuser": "Reject", "Modifier": "Edit",
    "Supprimer": "Delete", "Envoyer": "Send", "Rechercher": "Search", "Effacer": "Clear", "Télécharger": "Download", "Aperçu": "Preview",
    "Exporter CSV": "Export CSV", "Exporter en PDF": "Export as PDF", "Publier": "Publish", "Clôturer": "Close offer", "Dupliquer": "Duplicate",
    "Postuler": "Apply", "Examiner": "Review", "Évaluer": "Assess", "Détail": "Details", "Précédent": "Previous", "Suivant": "Next",
    "Tout sélectionner": "Select all", "Réinitialiser": "Reset", "Actions": "Actions", "Nouveau": "New", "Nouveau message": "New message",
    "Nouvel utilisateur": "New user", "Publier un avis": "Post a notice", "Publier une actualité": "Publish news", "Lire l’article": "Read article",
    "Retirer l’avis": "Remove notice", "Épingler en tête": "Pin to top", "Désépingler": "Unpin", "Déplier": "Expand", "Journal": "Log",
    "Tout le journal": "Full log", "Ouvrir la messagerie": "Open messages", "Connecter ma boîte": "Connect my mailbox",
    "Connecter ma boîte mail": "Connect my mailbox", "Déconnecter": "Disconnect", "Revenir au relais": "Back to relay",
    "Changer le mot de passe": "Change password", "Ajouter une université": "Add a university", "Ajouter au lot": "Add to batch",
    "Voir tous les rendez-vous": "See all appointments", "Ajouter à mon agenda (.ics)": "Add to my calendar (.ics)",
    "Mois précédent": "Previous month", "Mois suivant": "Next month", "Voir le suivi": "View tracking", "Écrire à la Coordination": "Write to Coordination",
    "Mettre à jour mon CV": "Update my CV", "Versions": "Versions", "Partager": "Share",
    // messagerie
    "Boîte de réception": "Inbox", "Envoyés": "Sent", "Corbeille": "Trash", "Vos messages partent de": "Your messages are sent from",
    "Sélectionnez un message pour le lire.": "Select a message to read it.", "Rechercher un message": "Search messages",
    "Aucun message": "No messages", "Derniers messages": "Latest messages", "message non lu": "unread message",
    "messages non lus": "unread messages", "Messagerie e-mail": "E-mail", "via le relais STEP-Up": "via the STEP-Up relay",
    "Non connecté": "Not connected", "Non connectée": "Not connected", "Envoi via le relais STEP-Up": "Sent via the STEP-Up relay",
    "Relais STEP-Up": "STEP-Up relay", "Utilisé par défaut": "Used by default", "Hier": "Yesterday", "Jamais": "Never",
    // profil et formulaires
    "Mon compte": "My account", "Informations": "Information", "Prénom": "First name", "Nom": "Last name", "Nom complet": "Full name",
    "Adresse e-mail": "E-mail address", "E-mail": "E-mail", "Téléphone": "Phone", "Ville": "City", "Adresse": "Address",
    "Sécurité": "Security", "Mot de passe actuel": "Current password", "Nouveau mot de passe": "New password", "Confirmer": "Confirm",
    "Compte créé": "Account created", "Dernière connexion": "Last sign-in", "Pays de résidence": "Country of residence",
    "Rechercher un pays…": "Search a country…", "Rechercher ou saisir une ville…": "Search or type a city…",
    "Ville absente ? Tapez-la puis validez.": "City missing? Type it and confirm.", "Statut": "Status", "Rôle": "Role",
    "Identifiant": "ID", "Boîte mail": "Mailbox", "Inscription": "Sign-up", "Utilisateur": "User", "Établissement": "Institution",
    "Filière": "Field of study", "Niveau": "Level", "Localisation": "Location", "Proposé": "Proposed", "Date": "Date",
    "Auteur": "Author", "Action": "Action", "Cible": "Target", "Référence": "Reference", "Offre": "Offer", "Reçue": "Received",
    "Vérification": "Verification", "Suivi entreprise": "Company follow-up", "Candidat": "Candidate", "Dossier": "File",
    "Volets": "Tracks", "Étape": "Stage", "Score moyen": "Average score", "Déposé": "Submitted", "Lettre": "Letter",
    "Langues": "Languages", "Compétences": "Skills", "Références": "References", "Photo passeport": "Passport photo",
    "Parcours académique": "Academic background", "Expériences professionnelles et stages": "Work experience & internships",
    "Projets et publications": "Projects & publications", "Couleur personnalisée": "Custom colour", "Modèle": "Template", "Couleur": "Colour",
    // listes, filtres et statuts métier
    "Tous": "All", "Toutes": "All", "Tous les statuts": "All statuses", "Tous les rôles": "All roles", "Toutes les actions": "All actions",
    "Toutes les offres": "All offers", "Tous les formats": "All formats", "Filtrer par rôle": "Filter by role", "Filtrer par statut": "Filter by status",
    "Filtrer par offre": "Filter by offer", "À valider": "To approve", "À traiter": "To process", "À examiner": "To review",
    "Entretien": "Interview", "Admis": "Admitted", "Liste d’attente": "Waiting list", "Non retenus": "Not selected", "Délibération": "Deliberation",
    "Dossier déposé": "File submitted", "Complément demandé": "More information requested", "Transmises": "Forwarded",
    "Non transmises": "Not forwarded", "Publiée": "Published", "candidatures": "applications", "transmises": "forwarded", "retenues": "selected",
    "Candidatures": "Applications", "Universités": "Universities", "Filières": "Fields of study", "Villes ajoutées": "Added cities",
    "Stage académique": "Academic internship", "Stage professionnel": "Professional internship", "Premier emploi": "First job",
    "Opportunités": "Opportunities", "Annonce officielle": "Official announcement", "Partenariats": "Partnerships", "Événements": "Events",
    "À la une": "Featured", "En pause": "Paused", "Rechercher une actualité": "Search news", "Rechercher un avis": "Search notices",
    "Tableau d’affichage numérique": "Digital notice board", "Images JPEG": "JPEG images", "Avis publics de la Coordination STEP-Up": "Public notices from STEP-Up Coordination",
    "Avis réservés aux étudiants de votre établissement.": "Notices reserved for students of your institution.",
    // tableaux de bord existants
    "utilisateurs": "users", "comptes actifs": "active accounts", "en attente de validation": "awaiting approval",
    "comptes suspendus": "suspended accounts", "Répartition par rôle": "Breakdown by role", "Boîtes mail connectées": "Connected mailboxes",
    "Activité récente": "Recent activity", "Prochaines étapes": "Next steps", "Gestion des comptes, des accès et de la messagerie.": "Accounts, access and messaging management.",
    "Identifiant STEP-Up": "STEP-Up ID", "Compte étudiant": "Student account", "Compte coordination": "Coordination account",
    "Compléter mon CV en ligne": "Complete my online CV", "Ajouter mon numéro de téléphone": "Add my phone number",
    "Candidater à la Cohorte 1": "Apply to Cohort 1", "Postuler à une offre d’emploi": "Apply to a job offer",
    "Préparer les short-lists entreprises": "Prepare company short-lists", "Pointer la présence des ateliers": "Record workshop attendance",
    "Inscriptions ouvertes": "Registrations open", "Validation des comptes entreprise": "Company account approval",
    "API de messagerie": "Messaging API", "Données de démonstration": "Demo data", "Mode démonstration": "Demo mode",
    "Inscriptions": "Registrations", "Validation des entreprises": "Company approval",
    // connexion / inscription
    "Connexion": "Sign in", "Se connecter": "Sign in", "Créer un compte": "Create an account", "Mot de passe": "Password",
    "Mot de passe oublié ?": "Forgot password?", "Mot de passe oublié": "Forgot password", "Rester connecté sur cet appareil": "Stay signed in on this device",
    "Comptes de démonstration": "Demo accounts", "Confirmer le mot de passe": "Confirm password", "Créer mon compte": "Create my account",
    "Envoyer le lien": "Send the link", "Retour à la connexion": "Back to sign in", "Retour au site": "Back to site", "Parcourir le site": "Browse the site",
    "Changer de profil": "Change profile", "Vos informations": "Your information", "Raison sociale": "Company name", "Adresse du siège": "Head office address",
    "Étudiant ou jeune diplômé": "Student or recent graduate", "Entreprise partenaire": "Partner company", "(facultatif)": "(optional)",
    "Visiteur ? Aucun compte n’est nécessaire.": "Visitor? No account needed.", "Compte créé.": "Account created.",
    "Étudiants, entreprises, Coordination et administration.": "Students, companies, Coordination and administration.",
    "Choisissez votre profil. Les comptes Coordination sont créés par l’administration.": "Choose your profile. Coordination accounts are created by the administration.",
    "Candidater à la Cohorte, postuler aux offres, déposer des projets.": "Apply to the Cohort, apply to job offers, submit projects.",
    "Publier des offres, recevoir des short-lists. Validation par le Super administrateur.": "Post job offers, receive short-lists. Approval by the Super administrator.",
    "8 caractères minimum, avec au moins une lettre et un chiffre.": "At least 8 characters, with at least one letter and one digit.",
    "De l’amphi": "From lecture hall", "à l’emploi.": "to employment.",
    // nouveautés industrielles (shell, panneau droit, tableau de bord)
    "Mode lecture": "Reading mode", "Quitter le mode lecture": "Exit reading mode", "Langue": "Language", "Plein écran": "Full screen",
    "Panneau de contrôle": "Control panel", "Masquer le panneau": "Hide panel", "Afficher le panneau": "Show panel",
    "État du système": "System status", "En ligne": "Online", "Hors ligne": "Offline", "API connectée": "API connected",
    "Mode local (navigateur)": "Local mode (browser)", "Stockage utilisé": "Storage used", "Dernière mise à jour": "Last update",
    "Alertes": "Alerts", "Aucune alerte": "No alerts", "Actions rapides": "Quick actions", "Activité en direct": "Live activity",
    "Indicateurs clés": "Key indicators", "Période": "Period", "7 jours": "7 days", "30 jours": "30 days", "90 jours": "90 days",
    "Actualisation auto": "Auto-refresh", "Actualiser": "Refresh", "Imprimer le rapport": "Print report", "Exporter les KPI (CSV)": "Export KPIs (CSV)",
    "Inscriptions sur la période": "Sign-ups over the period", "Candidatures sur la période": "Applications over the period",
    "Entonnoir de recrutement": "Recruitment funnel", "Déposées": "Submitted", "Transmises aux entreprises": "Forwarded to companies",
    "Entretiens": "Interviews", "Retenues": "Selected", "Taux de transmission": "Forwarding rate", "Taux de succès": "Success rate",
    "Délai moyen de traitement": "Average processing time", "Comptes en attente": "Pending accounts", "Rectifications en attente": "Pending corrections",
    "Messages non lus": "Unread messages", "Offres ouvertes": "Open offers", "Codes de stage actifs": "Active internship codes",
    "Cotations à valider": "Grades to approve", "vs période précédente": "vs previous period", "Vue 3D · flux du programme": "3D view · programme flow",
    "Vue 3D indisponible (WebGL non pris en charge).": "3D view unavailable (WebGL not supported).", "Pause": "Pause", "Lecture": "Play",
    "Comptes": "Accounts", "jours": "days", "j": "d", "Source": "Source", "Mo": "MB",
    "Établissements à valider": "Institutions to approve", "Candidatures à examiner": "Applications to review",
    "Comptes verrouillés (échecs de connexion)": "Locked accounts (failed sign-ins)", "Nouvelles candidatures reçues": "New applications received",
    "Demandes d’autorisation de stage": "Internship authorisation requests", "Demandes d’autorisation": "Authorisation requests",
    "Candidatures à compléter": "Applications to complete", "Mot de passe temporaire à changer": "Temporary password to change",
    "API Django · données serveur": "Django API · server data",
    "Sécurité & sessions": "Security & sessions", "Surveillance des accès": "Access monitoring", "En ligne maintenant": "Online now",
    "Connexions échouées": "Failed sign-ins", "Inscriptions échouées": "Failed sign-ups", "Comptes à traiter": "Accounts to handle",
    "activité depuis moins de 2 min": "active in the last 2 min", "Sessions": "Sessions", "Tentatives échouées": "Failed attempts",
    "Appareil · système · navigateur": "Device · system · browser", "Début": "Start", "Dernière activité": "Last activity",
    "Durée": "Duration", "État": "State", "En ligne": "Online", "Terminée": "Ended", "Inactive": "Idle", "Révoquer": "Revoke",
    "Identifiant saisi": "Identifier entered", "Motif du refus": "Reason", "Appareil · navigateur": "Device · browser", "Compte": "Account",
    "Compte actif": "Active account", "Aucun compte": "No account",
    "Déverrouiller": "Unlock", "Réactiver": "Reactivate", "Activer": "Activate", "Suspendre": "Suspend", "Supprimer définitivement": "Delete permanently",
    "Verrouillé": "Locked", "suspendus, en attente ou verrouillés": "suspended, pending or locked", "Filtrer par e-mail ou nom": "Filter by e-mail or name",
    "Source : API Django (serveur)": "Source: Django API (server)", "Source : mode local (ce navigateur)": "Source: local mode (this browser)",
    "Aucune session sur la période.": "No sessions in this period.",
    "Aucune tentative échouée sur la période.": "No failed attempts in this period.", "Aucun compte à traiter.": "No accounts to handle.",
    "Mot de passe incorrect": "Wrong password", "Compte inconnu": "Unknown account", "Compte verrouillé": "Account locked",
    "Compte en attente de validation": "Account awaiting approval", "Déconnexion": "Sign-out",
    "Qui est en ligne, qui échoue à se connecter ou à s’inscrire, et les actions à mener sur chaque compte. Les mots de passe saisis ne sont jamais enregistrés.":
      "Who is online, who fails to sign in or sign up, and what to do with each account. Entered passwords are never stored.",
    "Ordinateur": "Desktop", "Tablette": "Tablet", "Autre": "Other",
    "Indicatif du pays": "Country calling code", "Numéro attendu": "Expected number", "ou": "or",
    "chiffres après l’indicatif": "digits after the code", "Numéro incomplet ou trop long.": "Number incomplete or too long.",
    "Les étudiants et entreprises peuvent créer un compte depuis la page de connexion.": "Students and companies can create an account from the sign-in page.",
    "Les nouveaux comptes entreprise restent « en attente » jusqu’à validation.": "New company accounts stay “pending” until approved.",
    "Remettre tous les comptes, messages et le journal à l’état initial. Vous serez déconnecté.": "Reset all accounts, messages and the log to their initial state. You will be signed out.", "Mes candidatures": "My applications", "Candidatures reçues": "Received applications",
    "Retenues": "Selected", "Utilisateurs": "Users", "Taux de transmission": "Forwarding rate", "Taux de succès": "Success rate",
    "Faible mot de passe.": "Weak password.", "Correct mot de passe.": "Fair password.", "Bon mot de passe.": "Good password.", "Excellent mot de passe.": "Excellent password.",
    "8 caractères minimum": "8 characters minimum", "une lettre": "a letter", "un chiffre": "a digit",
    "J’accepte les conditions d’utilisation de la plateforme STEP-Up et le traitement de mes données pour le programme.": "I accept the STEP-Up platform terms of use and the processing of my data for the programme.",
    // mot de passe en direct
    "Les mots de passe correspondent.": "Passwords match.", "Les mots de passe ne correspondent pas.": "Passwords do not match.",
    "8 caractères minimum": "At least 8 characters", "Au moins une lettre": "At least one letter", "Au moins un chiffre": "At least one digit",
  };
  // Règles pour les textes variables (nombres, noms)
  const RULES = [
    [/^(.+) ·$/, (m) => tr(m[1]) + " ·"],
    [/^(.+) : (\d+)$/, (m) => `${tr(m[1])}: ${m[2]}`],
    [/^([\d.,]+) Mo$/, (m) => `${m[1]} MB`],
    [/^([\d.,]+) j$/, (m) => `${m[1]} d`],
    [/^Il manque : (.+)\.$/, (m) => `Missing: ${m[1].split(", ").map(tr).join(", ")}.`],
    [/^Bonjour (.+)\.$/, (m) => `Hello ${m[1]}.`],
    [/^Examiner les candidatures \((\d+) à traiter\)$/, (m) => `Review applications (${m[1]} to process)`],
    [/^Traiter les candidatures reçues(?: \((\d+) nouvelles\))?$/, (m) => `Process received applications${m[1] ? ` (${m[1]} new)` : ""}`],
    [/^Aperçu de « (.+) »$/, (m) => `Preview of “${m[1]}”`],
    [/^Gérer « (.+) »$/, (m) => `Manage “${m[1]}”`],
    [/^Sélectionner (.+)$/, (m) => `Select ${m[1]}`],
    [/^À valider \((\d+)\)$/, (m) => `To approve (${m[1]})`],
    [/^Validée \((\d+)\)$/, (m) => `Approved (${m[1]})`],
    [/^Rejetée \((\d+)\)$/, (m) => `Rejected (${m[1]})`],
    [/^Envoi via (.+)$/, (m) => `Sent via ${m[1]}`],
    [/^(\d+) entrées exportées$/, (m) => `${m[1]} rows exported`],
    [/^(.+) · STEP-Up$/, (m) => `${tr(m[1])} · STEP-Up`],
  ];

  let lang = "fr";
  try { lang = localStorage.getItem(KEY) === "en" ? "en" : "fr"; } catch (_) {}

  function tr(fr) {
    if (lang !== "en" || !fr) return fr;
    const key = fr.replace(/\s+/g, " ").trim();
    if (EN[key]) return fr.replace(key, EN[key]);
    for (const [re, fn] of RULES) { const m = re.exec(key); if (m) return fr.replace(key, fn(m)); }
    return fr;
  }

  const ORIG = new WeakMap(); // nœud texte → texte français d'origine
  const OUT = new WeakMap();  // nœud texte → dernier texte écrit par ce module
  const ATTRS = ["placeholder", "aria-label", "title"];
  const SKIP = ["SCRIPT", "STYLE", "TEXTAREA", "CODE", "PRE"];

  function applyNode(n) {
    if (n.nodeType === 3) {
      const p = n.parentElement;
      if (!p || SKIP.includes(p.tagName) || p.closest("[data-i18n-skip]")) return;
      // L'application a réécrit ce texte depuis notre dernière passe : c'est la nouvelle source.
      if (!ORIG.has(n) || n.nodeValue !== OUT.get(n)) ORIG.set(n, n.nodeValue);
      const out = lang === "en" ? tr(ORIG.get(n)) : ORIG.get(n);
      OUT.set(n, out);
      if (n.nodeValue !== out) n.nodeValue = out;
      return;
    }
    if (n.nodeType !== 1 || n.closest("[data-i18n-skip]")) return;
    for (const a of ATTRS) {
      if (!n.hasAttribute(a)) continue;
      const k = "data-i18n-" + a, cur = n.getAttribute(a);
      const src = n.getAttribute(k);
      if (src === null || (cur !== src && cur !== tr(src))) n.setAttribute(k, cur);
      const s = n.getAttribute(k), out = lang === "en" ? tr(s) : s;
      if (cur !== out) n.setAttribute(a, out);
    }
  }
  function walk(root) {
    applyNode(root);
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
    let n; while ((n = w.nextNode())) applyNode(n);
  }
  let titleSrc = null, titleOut = null;
  function applyTitle() {
    if (document.title !== titleOut) titleSrc = document.title; // nouveau titre posé par l'application
    titleOut = lang === "en" ? tr(titleSrc) : titleSrc;
    if (document.title !== titleOut) document.title = titleOut;
  }
  function applyAll() {
    document.documentElement.lang = lang;
    if (document.body) walk(document.body);
    applyTitle();
    document.querySelectorAll("[data-lang-btn]").forEach((b) => {
      b.textContent = lang === "en" ? "EN" : "FR";
      b.setAttribute("data-i18n-aria-label", "Langue");
      b.setAttribute("aria-label", lang === "en" ? "Language: English — switch to French" : "Langue : français — passer en anglais");
    });
  }

  let pending = false;
  const mo = new MutationObserver(() => {
    if (pending) return;
    pending = true;
    // Une passe groupée en microtâche (avant l'affichage, donc sans clignotement). Pas de
    // requestAnimationFrame : il est suspendu dans un onglet en arrière-plan et bloquerait la traduction.
    queueMicrotask(() => { mo.disconnect(); try { applyAll(); } finally { observe(); pending = false; } });
  });
  function observe() {
    mo.observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS });
    const t = document.querySelector("title"); if (t) mo.observe(t, { childList: true, characterData: true, subtree: true });
  }
  function start() { applyAll(); observe(); }

  window.SUi18n = {
    get lang() { return lang; },
    t: tr,
    set(l) {
      lang = l === "en" ? "en" : "fr";
      try { localStorage.setItem(KEY, lang); } catch (_) {}
      mo.disconnect(); try { applyAll(); } finally { observe(); }
      document.dispatchEvent(new CustomEvent("su:lang", { detail: lang }));
    },
    toggle() { this.set(lang === "en" ? "fr" : "en"); },
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
