/* STEP-Up · espace connecté (tous rôles) + administration */
(async () => {
  const SU = await window.SU.ready();
  const $ = (s, c = document) => c.querySelector(s), $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const RM = false; // animations toujours actives

  /* ── garde d'authentification : seuls les visiteurs naviguent sans compte ── */
  let me = SU.current();
  if (!me) { location.replace("connexion.html?next=" + encodeURIComponent("app.html" + location.hash)); return; }
  document.body.classList.remove("boot");

  /* ── icônes ── */
  const P = {
    home: '<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="1"/><path d="M3 7l9 6 9-6"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/>',
    users: '<circle cx="9" cy="8" r="3.5"/><path d="M2 20c0-3.5 3-5.5 7-5.5s7 2 7 5.5"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18 14.8c2.4.6 4 2.4 4 5.2"/>',
    grid: '<rect x="3" y="3" width="7.5" height="7.5" rx="1"/><rect x="13.5" y="3" width="7.5" height="7.5" rx="1"/><rect x="3" y="13.5" width="7.5" height="7.5" rx="1"/><rect x="13.5" y="13.5" width="7.5" height="7.5" rx="1"/>',
    pulse: '<path d="M3 12h4l3-8 4 16 3-8h4"/>',
    sliders: '<path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/>',
    inbox: '<path d="M3 13l3-8h12l3 8v6a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1z"/><path d="M3 13h5l1 3h6l1-3h5"/>',
    send: '<path d="M21 3L10 14M21 3l-7 18-4-7-7-4z"/>',
    trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
    pen: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13 7l4 4"/>',
    reply: '<path d="M10 8L4 13l6 5"/><path d="M4 13h10a6 6 0 0 1 6 6"/>',
    fwd: '<path d="M14 8l6 5-6 5"/><path d="M20 13H10a6 6 0 0 0-6 6"/>',
    eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    undo: '<path d="M9 14L4 9l5-5"/><path d="M4 9h11a5 5 0 0 1 0 10h-3"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    dots: '<circle cx="5" cy="12" r="1.2"/><circle cx="12" cy="12" r="1.2"/><circle cx="19" cy="12" r="1.2"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>',
    key: '<circle cx="8" cy="15" r="4"/><path d="M11 12l9-9M17 6l3 3"/>',
    login: '<path d="M9 4H5a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h4M14 17l5-5-5-5M19 12H8"/>',
    pause: '<circle cx="12" cy="12" r="9"/><path d="M10 9v6M14 9v6"/>',
    play: '<circle cx="12" cy="12" r="9"/><path d="M10 8.5l5 3.5-5 3.5z"/>',
    dl: '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>',
    shield: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/>',
    bag: '<rect x="3" y="7" width="18" height="13" rx="1"/><path d="M8 7V4h8v3M3 12h18"/>',
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3z"/>',
    cv: '<path d="M6 2h9l5 5v15H6z"/><path d="M14 2v6h6"/><circle cx="11" cy="12" r="2"/><path d="M8 17c.5-1.4 1.6-2 3-2s2.5.6 3 2"/>',
    id: '<rect x="3" y="5" width="18" height="14" rx="1"/><circle cx="9" cy="11" r="2"/><path d="M6 16c.5-1.5 1.6-2.2 3-2.2s2.5.7 3 2.2M14 10h4M14 13h3"/>',
    back: '<path d="M15 6l-6 6 6 6"/>',
    ext: '<path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>',
    news: '<path d="M4 5h13v14a1 1 0 0 0 1 1H5a1 1 0 0 1-1-1z"/><path d="M17 9h3v10a1 1 0 0 1-2 0M7 9h7M7 13h7M7 16h4"/>',
    board: '<rect x="3" y="4" width="18" height="14" rx="1"/><path d="M8 21h8M12 18v3"/><path d="M7 8h4v6H7zM14 8h3M14 11h3M14 14h2"/>',
  };
  const ic = (n, cls = "ico") => `<svg class="${cls}" viewBox="0 0 24 24">${P[n]}</svg>`;
  const HA = '<svg class="ha" viewBox="0 0 10 10"><path class="l" d="M0 5h7"/><path class="t" d="M1 1l4 4-4 4"/></svg>';

  /* ── format ── */
  const initials = (u) => u ? (u.role === "entreprise" && u.org ? u.org.split(/\s+/).slice(0, 2).map((w) => w[0]).join("") : (u.prenom[0] || "") + (u.nom[0] || "")).toUpperCase() : "?";
  const avatar = (u, cls = "") => `<span class="av ${u ? "r-" + u.role : ""} ${cls}">${esc(u ? initials(u) : "@")}</span>`;
  const who = (email) => { if (email === SU.Jobs.SYS) return "STEP-Up · Notifications"; const u = SU.byEmail(email); return u ? SU.name(u) : email; };
  const fmt = (iso) => {
    if (!iso) return "Jamais";
    const d = new Date(iso), n = new Date();
    if (d.toDateString() === n.toDateString()) return d.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
    if (new Date(n - 864e5).toDateString() === d.toDateString()) return "Hier";
    return d.toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: d.getFullYear() !== n.getFullYear() ? "numeric" : undefined });
  };
  const fmtLong = (iso) => iso ? new Date(iso).toLocaleString("fr-FR", { dateStyle: "long", timeStyle: "short" }) : "Jamais";
  const tagStat = (s) => `<span class="tag ${s}">${SU.STATUTS[s]}</span>`;
  const tagRole = (r) => `<span class="tag role">${SU.ROLES[r]}</span>`;

  /* ── UI : toast, modal, drawer, menu, confirm ── */
  function toast(msg, type = "") {
    const t = document.createElement("div"); t.className = "toast " + type; t.innerHTML = `<i></i><span>${msg}</span>`;
    $("#toasts").appendChild(t);
    setTimeout(() => { t.classList.add("out"); setTimeout(() => t.remove(), 400); }, 3200);
  }
  function overlay(onClose) {
    const o = document.createElement("div"); o.className = "overlay"; document.body.appendChild(o);
    requestAnimationFrame(() => o.classList.add("show")); o.addEventListener("click", onClose); return o;
  }
  let openLayers = [];
  function modal(html, { cls = "" } = {}) {
    const m = document.createElement("div"); m.className = "modal " + cls; m.setAttribute("role", "dialog"); m.setAttribute("aria-modal", "true"); m.innerHTML = html;
    const close = () => { m.classList.remove("show"); o.classList.remove("show"); setTimeout(() => { m.remove(); o.remove(); }, 350); openLayers = openLayers.filter((x) => x !== close); };
    const o = overlay(close); document.body.appendChild(m);
    requestAnimationFrame(() => m.classList.add("show"));
    $$("[data-close]", m).forEach((b) => b.addEventListener("click", close));
    openLayers.push(close);
    const f = $("input,textarea,select,button:not([data-close])", m); if (f) setTimeout(() => f.focus(), 80);
    return { el: m, close };
  }
  function drawer(title, body, foot) {
    const d = document.createElement("aside"); d.className = "drawer"; d.setAttribute("role", "dialog"); d.setAttribute("aria-modal", "true");
    d.innerHTML = `<header><h3>${title}</h3><button class="icon-btn" data-close aria-label="Fermer">${ic("x")}</button></header><div class="body">${body}</div><footer>${foot}</footer>`;
    const close = () => { d.classList.remove("show"); o.classList.remove("show"); setTimeout(() => { d.remove(); o.remove(); }, 450); openLayers = openLayers.filter((x) => x !== close); };
    const o = overlay(close); document.body.appendChild(d);
    requestAnimationFrame(() => d.classList.add("show"));
    $$("[data-close]", d).forEach((b) => b.addEventListener("click", close));
    openLayers.push(close);
    return { el: d, close };
  }
  function confirmBox(title, text, ok = "Confirmer", danger = false) {
    return new Promise((res) => {
      const m = modal(`<h3>${title}</h3><p>${text}</p><div class="actions"><button class="btn btn-quiet" data-close>Annuler</button><button class="btn ${danger ? "btn-danger" : "btn-primary"}" id="okc">${ok}</button></div>`);
      let done = false;
      $("#okc", m.el).addEventListener("click", () => { done = true; m.close(); res(true); });
      const obs = new MutationObserver(() => { if (!document.body.contains(m.el)) { obs.disconnect(); if (!done) res(false); } });
      obs.observe(document.body, { childList: true });
    });
  }
  let menuEl = null;
  function closeMenu() { if (menuEl) { menuEl.remove(); menuEl = null; } }
  function menu(anchor, items) {
    closeMenu();
    menuEl = document.createElement("div"); menuEl.className = "menu"; menuEl.setAttribute("role", "menu");
    menuEl.innerHTML = items.map((it, i) => it === "-" ? "<hr>" : `<button role="menuitem" data-i="${i}" class="${it.danger ? "danger" : ""}">${ic(it.icon)}${it.label}</button>`).join("");
    document.body.appendChild(menuEl);
    const r = anchor.getBoundingClientRect(), mw = menuEl.offsetWidth, mh = menuEl.offsetHeight;
    menuEl.style.left = Math.max(8, Math.min(innerWidth - mw - 8, r.right - mw)) + "px";
    menuEl.style.top = (r.bottom + mh + 8 > innerHeight ? r.top - mh - 6 : r.bottom + 6) + "px";
    menuEl.addEventListener("click", (e) => { const b = e.target.closest("[data-i]"); if (b) { const it = items[+b.dataset.i]; closeMenu(); it.run(); } });
  }
  document.addEventListener("click", (e) => { if (menuEl && !menuEl.contains(e.target) && !e.target.closest("[data-menu]")) closeMenu(); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") { if (menuEl) closeMenu(); else if (openLayers.length) openLayers[openLayers.length - 1](); } });
  addEventListener("scroll", closeMenu, true);
  document.addEventListener("pointermove", (e) => { const c = e.target.closest(".card"); if (c) { const r = c.getBoundingClientRect(); c.style.setProperty("--mx", e.clientX - r.left + "px"); c.style.setProperty("--my", e.clientY - r.top + "px"); } });
  function busy(btn, on, label) {
    if (on) { btn.dataset.html = btn.innerHTML; btn.disabled = true; btn.innerHTML = `<span class="spin"></span>${label}`; }
    else { btn.disabled = false; if (btn.dataset.html) btn.innerHTML = btn.dataset.html; }
  }
  function countUp(root = document) {
    $$("[data-count]", root).forEach((el) => {
      const to = +el.dataset.count, t0 = performance.now(), dur = RM ? 1 : 1100;
      const step = (t) => { const p = Math.min(1, (t - t0) / dur); el.textContent = Math.round(to * (1 - Math.pow(1 - p, 4))); if (p < 1) requestAnimationFrame(step); };
      requestAnimationFrame(step);
    });
  }
  const stagger = (root, sel) => $$(sel, root).forEach((el, i) => { el.classList.add("rv"); el.style.animationDelay = i * 60 + "ms"; });
  function download(name, rows) {
    // Anti-injection de formules (Excel/LibreOffice) : une cellule commençant par = + - @ tab ou CR est préfixée d'une apostrophe.
    const csvCell = (c) => { let s = String(c ?? ""); if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; return s.replace(/"/g, '""'); };
    const csv = rows.map((r) => r.map((c) => `"${csvCell(c)}"`).join(";")).join("\r\n");
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8" })); a.download = name; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  /* ── navigation ── */
  const BASE = [["/tableau", "Tableau de bord", "home"], ["/messages", "Messagerie", "mail"], ["/profil", "Mon profil", "user"]];
  const INFO = [["/actualites", "Actualités", "news"], ["/e-valve", "e-Valve", "board"]];
  const NAV = {
    etudiant: [BASE[0], ...INFO, ["/cohorte", "Candidature Cohorte 1", "id"], ["/cv", "Mon CV", "cv"], ["/stage-academique", "Mon stage académique", "key"], ["/emplois", "Offres et candidatures", "bag"], ["/agenda", "Mes rendez-vous", "pulse"], BASE[1], BASE[2]],
    entreprise: [BASE[0], ...INFO, ["/offres", "Mes offres", "bag"], ["/candidatures", "Candidatures reçues", "inbox"], ["/agenda", "Agenda", "pulse"], ["/stagiaires", "Stagiaires et cotations", "check"], ["/stages/messages", "Messagerie établissements", "users"], BASE[1], BASE[2]],
    universite: [["/universite", "Tableau de bord", "home"], ...INFO, ["/universite/codes", "Codes de stage", "key"], ["/universite/cotations", "Cotations reçues", "check"], ["/stages/messages", "Messagerie maîtres de stage", "users"], BASE[1], BASE[2]],
    coordination: [BASE[0], ...INFO, ["/coord/cohorte", "Sélection Cohorte 1", "id"], ["/coord/candidatures", "Candidatures emploi", "inbox"], ["/agenda", "Agenda des rendez-vous", "pulse"], BASE[1], BASE[2]],
    superadmin: [["#", "Administration"], ["/admin", "Vue d’ensemble", "grid"], ["/admin/utilisateurs", "Utilisateurs", "users"], ["/admin/securite", "Sécurité & sessions", "key"], ["/admin/referentiels", "Référentiels", "globe"], ["/coord/cohorte", "Sélection Cohorte 1", "id"], ["/coord/candidatures", "Candidatures emploi", "inbox"], ["/agenda", "Agenda", "pulse"], ["/admin/journal", "Journal d’audit", "pulse"], ["/admin/parametres", "Paramètres", "sliders"], ["#", "Information"], ...INFO, ["#", "Personnel"], ["/messages", "Messagerie", "mail"], ["/profil", "Mon profil", "user"]],
  };
  const ROUTES = {
    "/tableau": { t: "Tableau de bord", r: vDash, roles: ["etudiant", "entreprise", "coordination"] },
    "/messages": { t: "Messagerie", r: vMessages },
    "/profil": { t: "Mon profil", r: vProfil },
    "/cv": { t: "Mon CV", r: vCV, roles: ["etudiant"] },
    "/emplois": { t: "Offres et candidatures", r: (v, q) => window.JobsUI.student(v, q, jctx()), roles: ["etudiant"] },
    "/candidatures": { t: "Candidatures reçues", r: (v, q) => window.JobsUI.entreprise(v, q, jctx()), roles: ["entreprise"] },
    "/coord/candidatures": { t: "Candidatures emploi", r: (v, q) => window.JobsUI.coord(v, q, jctx()), roles: ["coordination", "superadmin"] },
    "/offres": { t: "Mes offres", r: (v, q) => window.JobsUI.offers(v, q, jctx()), roles: ["entreprise"] },
    "/agenda": { t: "Agenda", r: (v, q) => window.JobsUI.agenda(v, q, jctx()), roles: ["etudiant", "entreprise", "coordination", "superadmin"] },
    "/cohorte": { t: "Candidature Cohorte 1", r: (v, q) => window.CohorteUI.student(v, q, jctx()), roles: ["etudiant"] },
    "/coord/cohorte": { t: "Sélection Cohorte 1", r: (v, q) => window.CohorteUI.coord(v, q, jctx()), roles: ["coordination", "superadmin"] },
    "/admin/referentiels": { t: "Référentiels", r: (v, q) => window.SURef.adminView(v, q, jctx()), roles: ["superadmin"] },
    "/universite": { t: "Tableau de bord", r: (v, q) => window.StageUI.uniHome(v, q, jctx()), roles: ["universite"] },
    "/universite/codes": { t: "Codes de stage", r: (v, q) => window.StageUI.uniCodes(v, q, jctx()), roles: ["universite"] },
    "/universite/cotations": { t: "Cotations reçues", r: (v, q) => window.StageUI.uniCotations(v, q, jctx()), roles: ["universite"] },
    "/stagiaires": { t: "Stagiaires et cotations", r: (v, q) => window.StageUI.entInterns(v, q, jctx()), roles: ["entreprise"] },
    "/stage-academique": { t: "Mon stage académique", r: (v, q) => window.StageUI.studentStage(v, q, jctx()), roles: ["etudiant"] },
    "/stages/messages": { t: "Messagerie stages", r: (v, q) => window.StageUI.threads(v, q, jctx()), roles: ["universite", "entreprise"] },
    "/actualites": { t: "Actualités", r: (v, q) => window.NewsUI.page(v, q, nctx()) },
    "/e-valve": { t: "e-Valve", r: (v, q) => window.NewsUI.valve(v, q, nctx()) },
    "/admin": { t: "Vue d’ensemble", r: vAdmin, roles: ["superadmin"] },
    "/admin/utilisateurs": { t: "Utilisateurs", r: vUsers, roles: ["superadmin"] },
    "/admin/journal": { t: "Journal d’audit", r: vAudit, roles: ["superadmin"] },
    "/admin/securite": { t: "Sécurité & sessions", r: (v, q) => window.SecurityUI.page(v, q, jctx()), roles: ["superadmin"] },
    "/admin/parametres": { t: "Paramètres", r: vSettings, roles: ["superadmin"] },
  };
  // Titre affiché : le même libellé que le menu du rôle (ex. « Messagerie établissements » pour une entreprise)
  const routeTitle = (p) => { const n = (NAV[me.role] || []).find((x) => x[0] === p); return n ? n[1] : ROUTES[p].t; };
  const home = () => me.role === "superadmin" ? "/admin" : me.role === "universite" ? "/universite" : "/tableau";
  const parse = () => { const [p, q] = location.hash.replace(/^#/, "").split("?"); return { path: p || home(), q: new URLSearchParams(q || "") }; };

  const JOB_ROUTES = ["/emplois", "/candidatures", "/coord/candidatures"];
  const jctx = () => ({ SU, toast, modal, confirmBox, drawer, compose, avatar, esc, ic, fmt, fmtLong, refreshChrome: () => chrome(parse().path) });
  const nctx = () => Object.assign(jctx(), { menu, busy });
  function chrome(path) {
    const unread = SU.Msg.unread(me), jobs = SU.Jobs.counts();
    const badge = (p) => (p === "/messages" ? unread : p === "/coord/cohorte" ? SU.Cohorte.counts()
      : p === "/admin/referentiels" ? SU.db.universities.filter((u) => u.status === "en_attente_validation").length
      : p === "/universite/cotations" ? SU.Interns.counts()
      : p === "/stagiaires" ? SU.Interns.counts() + SU.Stage.forCompany().filter((c) => c.status === "active" && !c.my_response).length
      : p === "/universite/codes" ? SU.Requests.pendingCount()
      : p === "/stages/messages" ? SU.Threads.unread()
      : p === "/e-valve" ? (SU.Valve ? SU.Valve.unseen() : 0)
      : p === "/actualites" ? (SU.News ? SU.News.unseen() : 0)
      : p === "/agenda" ? SU.Agenda.mine().filter((r) => r.status === "confirme" && r.date >= new Date().toISOString().slice(0, 10)).length
      : JOB_ROUTES.includes(p) ? jobs : 0);
    $("#nav").innerHTML = NAV[me.role].map(([p, l, i]) => p === "#"
      ? `<div class="sec">${l}</div>`
      : `<a href="#${p}" class="${path === p ? "on" : ""}">${ic(i)}${l}${badge(p) ? `<span class="count">${badge(p)}</span>` : ""}</a>`).join("");
    $("#me").innerHTML = `${avatar(me)}<div><b>${esc(SU.name(me))}</b><small>${esc(me.email)}</small></div>`;
    $("#crumb").innerHTML = `${esc(SU.ROLES[me.role])} · <b>${routeTitle(path)}</b>`;
    $("#bell").innerHTML = ic("mail") + (unread ? '<span class="dot"></span>' : "");
    const TABS = me.role === "superadmin"
      ? [["/admin", "Accueil", "grid"], ["/admin/utilisateurs", "Comptes", "users"], ["/messages", "Messages", "mail"], ["/profil", "Profil", "user"], ["menu", "Plus", "dots"]]
      : [[home(), "Accueil", "home"], ["/messages", "Messages", "mail"], ["/profil", "Profil", "user"], ["site", "Le site", "ext"], ["menu", "Menu", "dots"]];
    $("#tabbar").innerHTML = TABS.map(([p, l, i]) => p === "menu" ? `<button type="button" data-tab-menu>${ic(i)}${l}</button>`
      : p === "site" ? `<a href="index.html">${ic(i)}${l}</a>`
      : `<a href="#${p}" class="${path === p ? "on" : ""}">${ic(i)}${l}${p === "/messages" && unread ? `<span class="b">${unread}</span>` : ""}</a>`).join("");
    $("[data-tab-menu]").onclick = () => document.body.classList.toggle("nav-open");
    const s = SU.session();
    const imp = $("#imp");
    if (s && s.impersonator) {
      imp.hidden = false;
      imp.innerHTML = `${ic("eye")}<span>Vue administrateur : vous êtes connecté en tant que <b style="font-weight:400">${esc(SU.name(me))}</b></span><button id="stopImp">Revenir à mon compte</button>`;
      $("#stopImp").onclick = () => { SU.stopImpersonating(); location.hash = "#/admin/utilisateurs"; render(); toast("Retour à votre compte administrateur"); };
    } else imp.hidden = true;
    document.title = routeTitle(path) + " · STEP-Up";
  }
  function render() {
    me = SU.current();
    if (!me) { location.replace("connexion.html"); return; }
    closeMenu();
    const { path, q } = parse();
    const r = ROUTES[path];
    if (!r || (r.roles && !r.roles.includes(me.role))) { location.replace("#" + home()); return; }
    chrome(path);
    document.body.classList.remove("nav-open");
    const v = $("#view"); v.className = "view"; v.innerHTML = "";
    r.r(v, q);
    scrollTo(0, 0);
  }
  addEventListener("hashchange", render);
  addEventListener("storage", (e) => { if (e.key && e.key.startsWith("stepup.")) location.reload(); });
  $("#logout").onclick = async () => { if (await confirmBox("Se déconnecter ?", "Vous devrez saisir à nouveau vos identifiants.", "Se déconnecter")) { SU.logout(); location.replace("connexion.html"); } };
  $("#burger").onclick = () => document.body.classList.toggle("nav-open");
  $("#scrim").onclick = () => document.body.classList.remove("nav-open");

  /* ═════════ TABLEAU DE BORD ═════════ */
  function vDash(v, q) {
    const unread = SU.Msg.unread(me), inbox = SU.Msg.inbox(me).slice(0, 5);
    const conn = me.mail && me.mail.connected, prov = SU.PROVIDERS[SU.Mail.route(me)];
    const today = new Date().toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
    const idCard = me.role === "etudiant"
      ? `<div class="card">${`<div class="ci">${ic("id")}</div>`}<div class="v">${me.suId ? esc(me.suId) : "En attente"}</div><div class="l">${me.suId ? "Identifiant STEP-Up" : "Identifiant attribué après admission"}</div></div>`
      : me.role === "entreprise"
        ? `<div class="card"><div class="ci">${ic("id")}</div><div class="v">${esc(me.org || "—")}</div><div class="l">Entreprise partenaire</div></div>`
        : `<div class="card"><div class="ci">${ic("shield")}</div><div class="v">Coordination</div><div class="l">${esc(me.org || "STEP-Up")}</div></div>`;
    const coord = "coordination@stepup.example";
    const todos = {
      etudiant: [[(() => { const c = SU.CV.mine(); return !!(c.updated_at && c.personal.title); })(), "Compléter mon CV en ligne", "#/cv"], [conn, "Connecter ma boîte mail", "#/profil?s=mail"],[!!me.tel, "Ajouter mon numéro de téléphone", "#/profil"], [!!me.suId, "Candidater à la Cohorte 1", "index.html#cohorte"], [SU.Jobs.mine().some((a) => !a.withdrawn), "Postuler à une offre d’emploi", "#/emplois"], [false, "Écrire à la Coordination", "compose:" + coord]],
      entreprise: [[!SU.Jobs.counts(), `Traiter les candidatures reçues${SU.Jobs.counts() ? " (" + SU.Jobs.counts() + " nouvelles)" : ""}`, "#/candidatures"], [conn, "Connecter ma boîte mail", "#/profil?s=mail"], [false, "Publier une offre d’emploi", "index.html#offres"], [false, "Consulter les short-lists", "index.html#entreprises"], [false, "Écrire à la Coordination", "compose:" + coord]],
      coordination: [[conn, "Connecter ma boîte mail", "#/profil?s=mail"], [!SU.Jobs.counts(), `Examiner les candidatures${SU.Jobs.counts() ? " (" + SU.Jobs.counts() + " à traiter)" : ""}`, "#/coord/candidatures"], [false, "Préparer les short-lists entreprises", "#/messages"], [false, "Pointer la présence des ateliers", "index.html#parcours"]],
    }[me.role];
    v.innerHTML = `
      ${q.get("bienvenue") ? `<div class="alert ok" style="margin-bottom:20px">${ic("check")}<span>Bienvenue sur STEP-Up, votre compte est prêt.</span></div>` : ""}
      ${me.mustChangePw ? `<div class="alert warn" style="margin-bottom:20px">${ic("key")}<span>Vous utilisez un mot de passe temporaire. <a href="#/profil?s=securite" style="text-decoration:underline">Choisissez votre mot de passe</a>.</span></div>` : ""}
      <div class="ph"><div><span class="eyebrow">${esc(SU.ROLES[me.role])}</span><h1>Bonjour ${esc(me.role === "entreprise" && me.org ? me.org : me.prenom)}.</h1><p style="text-transform:capitalize">${today}</p></div>
        <button class="btn btn-primary" id="newMsg">${ic("pen")}Nouveau message</button></div>
      <div class="cards">
        <a class="card" href="#/messages"><div class="ci">${ic("mail")}</div><div class="n" data-count="${unread}">0</div><div class="l">message${unread > 1 ? "s" : ""} non lu${unread > 1 ? "s" : ""}</div></a>
        <div class="card"><div class="ci">${ic("shield")}</div><div class="v">${tagStat(me.statut)}</div><div class="l" style="margin-top:12px">Compte ${esc(SU.ROLES[me.role].toLowerCase())}</div></div>
        ${idCard}
        <a class="card" href="#/profil?s=mail"><div class="ci">${ic("send")}</div><div class="v">${conn ? esc(prov.name) : "Non connectée"}</div><div class="l">${conn ? "Envoi via " + esc(prov.api) : "Envoi via le relais STEP-Up"}</div></a>
      </div>
      <div class="two">
        <section class="card"><div class="card-h"><h2>Derniers messages</h2><a class="lnk" href="#/messages">Ouvrir la messagerie ${HA}</a></div>
          <div class="mlist">${inbox.length ? inbox.map((m) => { const u = SU.byEmail(m.from); return `<a href="#/messages?id=${m.id}" class="${m.read.includes(me.email) ? "" : "unr"}">${avatar(u)}<div style="min-width:0"><b>${esc(who(m.from))}</b><small>${esc(m.subject)}</small></div><time>${fmt(m.date)}</time></a>`; }).join("") : `<div class="empty">${ic("inbox")}<div>Aucun message pour le moment.</div></div>`}</div>
        </section>
        <section class="card"><div class="card-h"><h2>Prochaines étapes</h2></div>
          <ul class="todo">${todos.map(([d, l, h]) => `<li class="${d ? "done" : ""}">${h.startsWith("compose:") ? `<button data-compose="${h.slice(8)}">` : `<a href="${h}">`}<span class="box">${d ? ic("check", "ico") : ""}</span><span>${l}</span>${h.startsWith("compose:") ? "</button>" : "</a>"}</li>`).join("")}</ul>
        </section>
      </div>`;
    stagger(v, ".ph,.cards>.card,.two>.card");
    countUp(v);
    $("#newMsg").onclick = () => compose();
    $$("[data-compose]", v).forEach((b) => b.onclick = () => compose({ to: [b.dataset.compose] }));
  }

  /* ═════════ MESSAGERIE ═════════ */
  let mxState = { folder: "inbox", sel: null, q: "" };
  function vMessages(v, q) {
    v.className = "view flush";
    if (q.get("id")) { mxState.sel = q.get("id"); mxState.folder = "inbox"; }
    v.innerHTML = `<div class="mx" id="mx">
      <aside class="mx-f">
        <button class="btn btn-primary btn-block" id="cmpBtn">${ic("pen")}Nouveau message</button>
        <div id="folders" style="display:contents"></div>
        <div class="sender" id="sender"></div>
      </aside>
      <section class="mx-l"><div class="mx-s">${ic("search")}<input class="input" id="mxq" placeholder="Rechercher un message" value="${esc(mxState.q)}"></div><div class="mx-items" id="items"></div></section>
      <section class="mx-r" id="reader"></section></div>`;
    $("#cmpBtn").onclick = () => compose();
    $("#mxq").addEventListener("input", (e) => { mxState.q = e.target.value; list(); });
    const conn = me.mail && me.mail.connected, prov = SU.PROVIDERS[SU.Mail.route(me)];
    $("#sender").innerHTML = `Vos messages partent de<b>${esc(me.email)}</b><span class="via ${conn ? "" : "off"}"><i></i>${conn ? "via " + esc(prov.api) : "via le relais STEP-Up"}</span>${conn ? "" : `<div style="margin-top:8px"><a class="lnk" style="font-size:12px" href="#/profil?s=mail">Connecter ma boîte ${HA}</a></div>`}`;
    folders(); list(); read(mxState.sel);
    if (q.get("compose")) compose({ to: [q.get("compose")], subject: q.get("subject") || "" });
  }
  function folders() {
    const F = [["inbox", "Boîte de réception", "inbox", SU.Msg.unread(me)], ["sent", "Envoyés", "send", 0], ["trash", "Corbeille", "trash", SU.Msg.trash(me).length]];
    $("#folders").innerHTML = F.map(([k, l, i, n]) => `<button class="fold ${mxState.folder === k ? "on" : ""}" data-f="${k}">${ic(i)}${l}${n ? `<em>${n}</em>` : ""}</button>`).join("");
    $$("#folders [data-f]").forEach((b) => b.onclick = () => { mxState.folder = b.dataset.f; mxState.sel = null; folders(); list(); read(null); });
    const unread = SU.Msg.unread(me), c = $('#nav a[href="#/messages"] .count');
    if (c) { if (unread) c.textContent = unread; else c.remove(); }
    const tb = $('#tabbar a[href="#/messages"]');
    if (tb) { const b = $(".b", tb); if (unread) { if (b) b.textContent = unread; else tb.insertAdjacentHTML("beforeend", `<span class="b">${unread}</span>`); } else if (b) b.remove(); }
    $("#bell").innerHTML = ic("mail") + (unread ? '<span class="dot"></span>' : "");
  }
  function list() {
    const q = mxState.q.trim().toLowerCase();
    let L = SU.Msg[mxState.folder](me).slice().sort((a, b) => b.date.localeCompare(a.date));
    if (q) L = L.filter((m) => (m.subject + " " + m.body + " " + m.from + " " + m.to.join(" ") + " " + who(m.from)).toLowerCase().includes(q));
    const box = $("#items");
    box.innerHTML = L.length ? L.map((m) => {
      const other = mxState.folder === "sent" ? m.to[0] : m.from, u = SU.byEmail(other);
      const label = mxState.folder === "sent" ? "À : " + m.to.map(who).join(", ") : who(m.from);
      return `<button class="mi ${m.id === mxState.sel ? "on" : ""} ${m.read.includes(me.email) ? "" : "unr"}" data-id="${m.id}">${avatar(u)}<div style="min-width:0"><div class="t"><b>${esc(label)}</b><time>${fmt(m.date)}</time></div><div class="s">${esc(m.subject)}</div><div class="p">${esc(m.body.replace(/\s+/g, " ").slice(0, 90))}</div></div></button>`;
    }).join("") : `<div class="empty">${ic(mxState.folder === "trash" ? "trash" : "inbox")}<div>${q ? "Aucun résultat." : mxState.folder === "trash" ? "La corbeille est vide." : "Aucun message."}</div></div>`;
    stagger(box, ".mi");
    $$(".mi", box).forEach((b) => b.onclick = () => { mxState.sel = b.dataset.id; read(b.dataset.id); $$(".mi", box).forEach((x) => x.classList.toggle("on", x === b)); b.classList.remove("unr"); });
  }
  function read(id) {
    const r = $("#reader"), m = id && SU.Msg.get(id);
    $("#mx").classList.toggle("reading", !!m);
    if (!m) { r.innerHTML = `<div class="empty" style="padding-top:20vh">${ic("mail")}<div>Sélectionnez un message pour le lire.</div></div>`; return; }
    if (!m.read.includes(me.email)) { SU.Msg.markRead(id, true); folders(); }
    const u = SU.byEmail(m.from), inTrash = m.trash.includes(me.email), prov = SU.PROVIDERS[m.via] || SU.PROVIDERS.relay;
    r.innerHTML = `<article class="rd">
      <div class="rd-act">
        <button class="btn btn-quiet btn-sm back-l" data-a="back">${ic("back")}Retour</button>
        ${inTrash ? `<button class="btn btn-quiet btn-sm" data-a="restore">${ic("undo")}Restaurer</button><button class="btn btn-quiet btn-sm" data-a="destroy" style="color:var(--err)">${ic("trash")}Supprimer définitivement</button>`
        : `<button class="btn btn-ghost btn-sm" data-a="reply">${ic("reply")}Répondre</button><button class="btn btn-quiet btn-sm" data-a="fwd">${ic("fwd")}Transférer</button>${m.from !== me.email ? `<button class="btn btn-quiet btn-sm" data-a="unread">${ic("eye")}Marquer non lu</button>` : ""}<button class="btn btn-quiet btn-sm" data-a="trash">${ic("trash")}Corbeille</button>`}
      </div>
      <h2>${esc(m.subject)}</h2>
      <div class="rd-meta">${avatar(u, "lg")}<div><b>${esc(who(m.from))}</b><small>${esc(m.from)}</small><small>À : ${m.to.map((e) => esc(who(e))).join(", ")}</small><span class="via-tag">${ic("send", "ico")}Envoyé via ${esc(prov.api)}</span></div><time>${fmtLong(m.date)}</time></div>
      <div class="rd-body">${esc(m.body)}</div></article>`;
    $$("[data-a]", r).forEach((b) => b.onclick = () => {
      const a = b.dataset.a;
      if (a === "back") { mxState.sel = null; read(null); return; }
      if (a === "reply") compose({ to: [m.from === me.email ? m.to[0] : m.from], subject: /^re\s?:/i.test(m.subject) ? m.subject : "Re : " + m.subject, body: `\n\n— Le ${fmtLong(m.date)}, ${who(m.from)} a écrit :\n> ${m.body.replace(/\n/g, "\n> ")}` });
      if (a === "fwd") compose({ subject: "Tr : " + m.subject, body: `\n\n— Message transféré —\nDe : ${who(m.from)} <${m.from}>\nObjet : ${m.subject}\n\n${m.body}` });
      if (a === "unread") { SU.Msg.markRead(id, false); mxState.sel = null; folders(); list(); read(null); toast("Marqué comme non lu"); }
      if (a === "trash") { SU.Msg.toTrash(id); mxState.sel = null; folders(); list(); read(null); toast("Message déplacé dans la corbeille"); }
      if (a === "restore") { SU.Msg.restore(id); mxState.sel = null; folders(); list(); read(null); toast("Message restauré"); }
      if (a === "destroy") confirmBox("Supprimer définitivement ?", "Ce message sera retiré de votre corbeille. Cette action est irréversible.", "Supprimer", true).then((ok) => { if (ok) { SU.Msg.destroy(id); mxState.sel = null; folders(); list(); read(null); toast("Message supprimé"); } });
    });
  }

  /* fenêtre de rédaction */
  function compose({ to = [], subject = "", body = "" } = {}) {
    const conn = me.mail && me.mail.connected, via = SU.Mail.route(me), prov = SU.PROVIDERS[via];
    const m = modal(`<h3>Nouveau message</h3>
      <form id="cf" style="display:grid;gap:14px;margin-top:20px" novalidate>
        <div class="field"><span class="flabel">À</span><div class="to-box" id="tobox"><input id="toin" placeholder="Nom ou adresse e-mail" autocomplete="off" aria-label="Destinataires"></div></div>
        <div class="field"><label for="csub">Objet</label><input class="input" id="csub" value="${esc(subject)}"></div>
        <div class="field"><label for="cbody">Message</label><textarea class="input" id="cbody" rows="9">${esc(body)}</textarea></div>
        <div id="cerr"></div>
        <div class="cmp-foot"><div class="from">De : <b>${esc(me.email)}</b><br>${conn ? "Envoi via " + esc(prov.api) + " (compte connecté)" : "Envoi via le relais STEP-Up · réponses vers votre adresse"}<br><a href="#" id="mailto" class="lnk" style="font-size:12px">Ouvrir dans mon application e-mail ${HA}</a></div>
          <div style="display:flex;gap:8px"><button type="button" class="btn btn-quiet" data-close>Annuler</button><button class="btn btn-primary" id="csend">${ic("send")}Envoyer</button></div></div>
      </form>`, { cls: "cmp" });
    const box = $("#tobox", m.el), inp = $("#toin", m.el); let rcp = [], sIdx = -1, sugg = null;
    const dir = SU.db.users.filter((u) => u.statut === "actif" && u.id !== me.id);
    function chips() {
      $$(".chip", box).forEach((c) => c.remove());
      rcp.forEach((e, i) => { const c = document.createElement("span"); c.className = "chip" + (SU.validEmail(e) ? "" : " bad"); c.innerHTML = `${esc(who(e))}<button type="button" aria-label="Retirer">×</button>`; c.title = e; c.querySelector("button").onclick = () => { rcp.splice(i, 1); chips(); }; box.insertBefore(c, inp); });
    }
    const add = (e) => { e = e.trim().replace(/[,;]$/, "").toLowerCase(); if (e && !rcp.includes(e)) rcp.push(e); inp.value = ""; chips(); hideS(); };
    const hideS = () => { if (sugg) { sugg.remove(); sugg = null; } sIdx = -1; };
    function showS() {
      const t = inp.value.trim().toLowerCase(); hideS(); if (!t) return;
      const L = dir.filter((u) => !rcp.includes(u.email) && (SU.name(u) + " " + u.email).toLowerCase().includes(t)).slice(0, 6);
      if (!L.length) return;
      sugg = document.createElement("div"); sugg.className = "sugg";
      sugg.innerHTML = L.map((u) => `<button type="button" data-e="${esc(u.email)}">${avatar(u)}<span><b>${esc(SU.name(u))}</b><small>${esc(u.email)} · ${esc(SU.ROLES[u.role])}</small></span></button>`).join("");
      box.appendChild(sugg);
      $$("button", sugg).forEach((b) => b.onmousedown = (ev) => { ev.preventDefault(); add(b.dataset.e); inp.focus(); });
    }
    inp.addEventListener("input", showS);
    inp.addEventListener("keydown", (e) => {
      const opts = sugg ? $$("button", sugg) : [];
      if ((e.key === "ArrowDown" || e.key === "ArrowUp") && opts.length) { e.preventDefault(); sIdx = (sIdx + (e.key === "ArrowDown" ? 1 : -1) + opts.length) % opts.length; opts.forEach((o, i) => o.classList.toggle("on", i === sIdx)); return; }
      if (e.key === "Enter" || e.key === "," || e.key === ";" || e.key === "Tab") {
        if (sIdx >= 0 && opts[sIdx]) { e.preventDefault(); add(opts[sIdx].dataset.e); return; }
        if (inp.value.trim()) { e.preventDefault(); add(inp.value); }
      }
      if (e.key === "Backspace" && !inp.value && rcp.length) { rcp.pop(); chips(); }
    });
    inp.addEventListener("blur", () => setTimeout(() => { if (inp.value.trim()) add(inp.value); hideS(); }, 150));
    box.addEventListener("click", (e) => { if (e.target === box) inp.focus(); });
    to.forEach((e) => add(e));
    if (to.length) setTimeout(() => (subject ? $("#cbody", m.el) : $("#csub", m.el)).focus(), 100);
    $("#mailto", m.el).onclick = (e) => {
      e.preventDefault(); if (inp.value.trim()) add(inp.value);
      location.href = `mailto:${rcp.map(encodeURIComponent).join(",")}?subject=${encodeURIComponent($("#csub", m.el).value)}&body=${encodeURIComponent($("#cbody", m.el).value)}`;
    };
    $("#cf", m.el).addEventListener("submit", async (e) => {
      e.preventDefault(); if (inp.value.trim()) add(inp.value);
      const btn = $("#csend", m.el); busy(btn, true, `Envoi via ${esc(prov.api)}…`);
      const r = await SU.Msg.send({ to: rcp, subject: $("#csub", m.el).value, body: $("#cbody", m.el).value });
      busy(btn, false);
      if (!r.ok) { $("#cerr", m.el).innerHTML = `<div class="alert err">${esc(r.err)}</div>`; return; }
      m.close(); toast(`Message envoyé via ${esc(SU.PROVIDERS[r.msg.via].api)}`);
      if ($("#mx")) { mxState.folder = "sent"; mxState.sel = r.msg.id; folders(); list(); read(r.msg.id); }
    });
  }

  /* ═════════ PROFIL ═════════ */
  function vProfil(v, q) {
    const ent = me.role === "entreprise", etu = me.role === "etudiant";
    const conn = me.mail && me.mail.connected ? me.mail.provider : null;
    const det = SU.detectProvider(me.email);
    const provCard = (k, logo, desc) => {
      const on = k === "relay" ? !conn : conn === k;
      const btn = k === "relay" ? (on ? `<span class="muted" style="font-size:13px;color:var(--slate)">Utilisé par défaut</span>` : `<button class="btn btn-quiet btn-sm" data-disc>Revenir au relais</button>`)
        : on ? `<button class="btn btn-quiet btn-sm" data-disc>Déconnecter</button>` : `<button class="btn ${det === k ? "btn-primary" : "btn-ghost"} btn-sm" data-conn="${k}">Connecter ${SU.PROVIDERS[k].name.split(" ")[0]}</button>`;
      return `<div class="pv ${on ? "on" : ""}"><div class="logo">${logo}</div><b>${SU.PROVIDERS[k].name}</b><p>${desc}</p><div class="st"><i></i>${on ? (k === "relay" ? "Actif" : "Connecté le " + fmt(me.mail.connectedAt)) : "Non connecté"}</div>${btn}</div>`;
    };
    const G = '<svg width="20" height="20" viewBox="0 0 24 24"><path fill="#4285F4" d="M22 12.2c0-.7-.1-1.4-.2-2H12v3.8h5.6a4.8 4.8 0 0 1-2.1 3.1v2.6h3.4c2-1.8 3.1-4.5 3.1-7.5z"/><path fill="#34A853" d="M12 22c2.8 0 5.2-.9 6.9-2.5l-3.4-2.6c-.9.6-2.1 1-3.5 1-2.7 0-5-1.8-5.8-4.3H2.7v2.7A10 10 0 0 0 12 22z"/><path fill="#FBBC05" d="M6.2 13.6a6 6 0 0 1 0-3.8V7.1H2.7a10 10 0 0 0 0 9z"/><path fill="#EA4335" d="M12 5.9c1.5 0 2.9.5 4 1.6l3-3A10 10 0 0 0 2.7 7.1l3.5 2.7C7 7.7 9.3 5.9 12 5.9z"/></svg>';
    const O = '<svg width="20" height="20" viewBox="0 0 24 24"><rect x="2" y="2" width="9.5" height="9.5" fill="#F25022"/><rect x="12.5" y="2" width="9.5" height="9.5" fill="#7FBA00"/><rect x="2" y="12.5" width="9.5" height="9.5" fill="#00A4EF"/><rect x="12.5" y="12.5" width="9.5" height="9.5" fill="#FFB900"/></svg>';
    v.innerHTML = `
      ${me.mustChangePw ? `<div class="alert warn" style="margin-bottom:20px">${ic("key")}<span>Mot de passe temporaire : choisissez un nouveau mot de passe ci-dessous.</span></div>` : ""}
      <div class="ph"><div><span class="eyebrow">Mon compte</span><h1>Mon profil</h1></div></div>
      <section class="card"><div class="ident">${avatar(me, "lg")}<div><h2>${esc(SU.name(me))}</h2><div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px">${tagRole(me.role)}${tagStat(me.statut)}${me.suId ? `<span class="tag plain">${esc(me.suId)}</span>` : ""}</div></div></div></section>
      <div class="pgrid sect">
        <section class="card"><div class="card-h"><h2>Informations</h2></div>
          <form id="pf" style="display:grid;gap:16px" novalidate>
            ${ent ? `<div class="field"><label for="pOrg">Raison sociale</label><input class="input" id="pOrg" value="${esc(me.org)}"></div>` : ""}
            <div class="grid2"><div class="field"><label for="pPre">Prénom</label><input class="input" id="pPre" value="${esc(me.prenom)}"></div><div class="field"><label for="pNom">Nom</label><input class="input" id="pNom" value="${esc(me.nom)}"></div></div>
            <div id="pLoc"></div>
            ${ent ? `<div class="field"><label for="pAdr">Adresse du siège</label><input class="input" id="pAdr" value="${esc(me.adresse || "")}" placeholder="Avenue, numéro, commune"><span class="hint">Proposée par défaut comme lieu des entretiens et convocations.</span></div>` : ""}
            ${etu ? `<div id="pUni"></div><div class="grid2"><div id="pLvl"></div><div id="pFil"></div></div>` : ""}
            <div class="field"><label for="pEmail">Adresse e-mail</label><input class="input" id="pEmail" type="email" value="${esc(me.email)}"><span class="hint">Identifiant de connexion et adresse d’envoi de vos messages. La modifier déconnecte votre boîte mail.</span></div>
            <div class="field"><label for="pTel">Téléphone</label><input class="input" id="pTel" type="tel" value="${esc(me.tel)}" placeholder="+243"></div>
            <div id="pErr"></div>
            <div><button class="btn btn-primary">Enregistrer</button></div>
          </form></section>
        <section class="card" id="securite"><div class="card-h"><h2>Sécurité</h2></div>
          <form id="sf" style="display:grid;gap:16px" novalidate>
            <div class="field"><label for="sOld">Mot de passe actuel</label><input class="input" id="sOld" type="password" autocomplete="current-password"></div>
            <div class="field"><label for="sNew">Nouveau mot de passe</label><input class="input" id="sNew" type="password" autocomplete="new-password"><span class="hint">8 caractères minimum, avec au moins une lettre et un chiffre.</span></div>
            <div class="field"><label for="sNew2">Confirmer</label><input class="input" id="sNew2" type="password" autocomplete="new-password"></div>
            <div id="sErr"></div>
            <div><button class="btn btn-ghost">Changer le mot de passe</button></div>
          </form>
          <div class="info" style="margin-top:20px"><span>Compte créé</span><b>${fmtLong(me.createdAt)}</b><span>Dernière connexion</span><b>${fmtLong(me.lastLogin)}</b></div>
        </section>
      </div>
      ${ent ? `<div id="pStage"></div>` : ""}
      <section class="card sect" id="mail"><div class="card-h"><h2>Messagerie e-mail</h2></div>
        <p style="margin:0;color:var(--steel);font-size:15px;max-width:70ch;line-height:1.5">Vos messages STEP-Up partent de <b style="font-weight:400;color:var(--ink)">${esc(me.email)}</b>. Connectez votre boîte pour les envoyer directement via l’API de votre fournisseur ; sinon, le relais STEP-Up les envoie pour vous avec votre adresse en réponse.</p>
        <div class="prov" style="margin-top:20px">
          ${provCard("gmail", G, "Envoi par l’API Gmail (autorisation OAuth « gmail.send »). Comptes Gmail et Google Workspace.")}
          ${provCard("outlook", O, "Envoi par Microsoft Graph (autorisation « Mail.Send »). Outlook.com et Microsoft 365.")}
          ${provCard("relay", `<svg class="ico" viewBox="0 0 24 24" style="color:var(--indigo)">${P.send}</svg>`, "Pour toute autre adresse. Le serveur STEP-Up envoie, les réponses arrivent dans votre boîte.")}
        </div>
      </section>`;
    stagger(v, ".ph,.card");
    const s = q.get("s"); if (s && $("#" + s)) setTimeout(() => $("#" + s).scrollIntoView({ behavior: RM ? "auto" : "smooth", block: "start" }), 250);
    const RF = window.SURef;
    const cLoc = RF.CountryCitySelect($("#pLoc"), { country: me.pays || "CD", city: me.ville || "", labels: { country: ent ? "Pays du siège" : "Pays de résidence", city: "Ville" } });
    const cUni = etu ? RF.UniversityAutocomplete($("#pUni"), { value: me.university_id || null }) : null;
    const cLvl = etu ? RF.IncrementalSelect($("#pLvl"), { label: "Niveau d’étude", value: me.niveau || null, items: SU.Ref.levels().map((l) => ({ value: l.id, label: l.label, hint: l.hint, keys: l.keys })) }) : null;
    const cFil = etu ? RF.AssistedInput($("#pFil"), { label: "Filière", value: me.filiere || null, source: () => SU.Ref.fields().map((f) => f.name) }) : null;
    if (ent && window.StageUI) window.StageUI.companyAvailability($("#pStage"), jctx()); // « Ouvert aux demandes de stage académique »

    $("#pf").addEventListener("submit", async (e) => {
      e.preventDefault();
      const patch = { prenom: $("#pPre").value.trim(), nom: $("#pNom").value.trim(), email: $("#pEmail").value.trim(), tel: $("#pTel").value.trim() };
      const lc = cLoc.get(); if (lc.country) patch.pays = lc.country; if (lc.city) patch.ville = SU.Ref.addCity(lc.country, lc.city) || lc.city;
      if (ent) { patch.org = $("#pOrg").value.trim(); patch.adresse = $("#pAdr").value.trim(); }
      if (etu) {
        const ux = cUni.get();
        if (ux.other) { if (cUni.validate()) { $("#pErr").innerHTML = `<div class="alert err">Complétez l’établissement ajouté.</div>`; return; } const r = cUni.commit(me.id); if (!r.ok) { $("#pErr").innerHTML = `<div class="alert err">${esc(r.err)}</div>`; return; } patch.university_id = r.id; }
        else if (ux.university_id) patch.university_id = ux.university_id;
        if (patch.university_id) patch.univ = (SU.Ref.university(patch.university_id) || {}).name || me.univ;
        if (cLvl.get()) patch.niveau = cLvl.get();
        if (cFil.get()) patch.filiere = SU.Ref.addField(cFil.get()).name;
      }
      if (!patch.prenom || !patch.nom) { $("#pErr").innerHTML = `<div class="alert err">Prénom et nom sont obligatoires.</div>`; return; }
      if (patch.email.toLowerCase() !== me.email && !(await confirmBox("Changer d’adresse e-mail ?", "Vous vous connecterez désormais avec la nouvelle adresse et votre boîte mail sera déconnectée.", "Changer"))) return;
      const r = SU.updateUser(me.id, patch);
      if (!r.ok) { $("#pErr").innerHTML = `<div class="alert err">${esc(r.err)}</div>`; return; }
      toast("Profil enregistré"); render();
    });
    $("#sf").addEventListener("submit", async (e) => {
      e.preventDefault(); const b = e.submitter || $("#sf button");
      if ($("#sNew").value !== $("#sNew2").value) { $("#sErr").innerHTML = `<div class="alert err">Les mots de passe ne correspondent pas.</div>`; return; }
      busy(b, true, "Enregistrement…"); const r = await SU.changePassword($("#sOld").value, $("#sNew").value); busy(b, false);
      if (!r.ok) { $("#sErr").innerHTML = `<div class="alert err">${esc(r.err)}</div>`; return; }
      toast("Mot de passe modifié"); render();
    });
    $$("[data-conn]", v).forEach((b) => b.onclick = () => oauth(b.dataset.conn));
    $$("[data-disc]", v).forEach((b) => b.onclick = async () => {
      if (await confirmBox("Déconnecter la boîte mail ?", "Vos messages seront envoyés par le relais STEP-Up. L’autorisation sera révoquée côté serveur.", "Déconnecter")) { SU.Mail.disconnect(); toast("Boîte mail déconnectée"); render(); }
    });
  }
  function oauth(k) {
    const p = SU.PROVIDERS[k], host = k === "gmail" ? "accounts.google.com" : "login.microsoftonline.com";
    const m = modal(`<h3>Connecter ${esc(p.name)}</h3>
      <p>STEP-Up va vous rediriger vers <b style="font-weight:400;color:var(--ink)">${host}</b> pour autoriser l’envoi de messages depuis votre adresse.</p>
      <div class="consent"><b style="font-weight:400">${esc(me.email)}</b><ul style="padding-left:18px;margin:12px 0 0">
        <li>Envoyer des e-mails en votre nom <code>${p.scope}</code></li>
        <li>STEP-Up ne lit pas votre boîte de réception</li>
        <li>Vous pouvez révoquer l’accès à tout moment</li></ul></div>
      <p style="font-size:13px;color:var(--slate)">Prototype : l’autorisation est simulée. En production, l’adresse du compte autorisé doit correspondre à ${esc(me.email)}.</p>
      <div class="actions"><button class="btn btn-quiet" data-close>Annuler</button><button class="btn btn-primary" id="auth">Autoriser ${HA}</button></div>`);
    $("#auth", m.el).onclick = async (e) => {
      const b = e.currentTarget; busy(b, true, "Autorisation…");
      const r = await SU.Mail.connect(k);
      if (r.redirect) return;
      m.close(); toast(`${p.name} connecté : envoi via ${p.api}`); render();
    };
  }

  /* ═════════ MON CV (étudiant) ═════════ */
  function vCV(v) {
    if (!window.CVEditor) { v.innerHTML = `<div class="alert err">Module CV non chargé.</div>`; return; }
    window.CVEditor.mount(v, { SU, toast, modal, confirmBox });
  }

  /* ═════════ ADMIN · VUE D'ENSEMBLE ═════════ */
  function vAdmin(v) {
    const U = SU.db.users, by = (k, val) => U.filter((u) => u[k] === val).length;
    const pend = U.filter((u) => u.statut === "en_attente"), mailConn = U.filter((u) => u.mail && u.mail.connected).length;
    const max = Math.max(...Object.keys(SU.ROLES).map((r) => by("role", r)), 1);
    v.innerHTML = `
      <div class="ph"><div><span class="eyebrow">Super administrateur</span><h1>Vue d’ensemble</h1><p>Gestion des comptes, des accès et de la messagerie.</p></div>
        <div style="display:flex;gap:8px"><a class="btn btn-ghost" href="#/admin/journal">${ic("pulse")}Journal</a><button class="btn btn-primary" id="addU">${ic("plus")}Nouvel utilisateur</button></div></div>
      <div class="cards">
        <a class="card" href="#/admin/utilisateurs"><div class="ci">${ic("users")}</div><div class="n" data-count="${U.length}">0</div><div class="l">utilisateurs</div></a>
        <a class="card" href="#/admin/utilisateurs?statut=actif"><div class="ci">${ic("check")}</div><div class="n" data-count="${by("statut", "actif")}">0</div><div class="l">comptes actifs</div></a>
        <a class="card" href="#/admin/utilisateurs?statut=en_attente"><div class="ci">${ic("pause")}</div><div class="n" data-count="${pend.length}">0</div><div class="l">en attente de validation</div></a>
        <a class="card" href="#/admin/utilisateurs?statut=suspendu"><div class="ci">${ic("x")}</div><div class="n" data-count="${by("statut", "suspendu")}">0</div><div class="l">comptes suspendus</div></a>
      </div>
      <div class="two">
        <section class="card"><div class="card-h"><h2>À valider</h2><span class="tag plain">${pend.length}</span></div>
          ${pend.length ? pend.map((u) => `<div class="pend">${avatar(u)}<div style="min-width:0"><b>${esc(SU.name(u))}</b><small>${esc(SU.ROLES[u.role])} · ${esc(u.email)} · inscrit ${fmt(u.createdAt)}</small></div><div style="display:flex;gap:6px"><button class="btn btn-quiet btn-sm" data-ref="${u.id}">Refuser</button><button class="btn btn-primary btn-sm" data-ok="${u.id}">Valider</button></div></div>`).join("") : `<div class="empty">${ic("check")}<div>Aucun compte en attente.</div></div>`}
        </section>
        <section class="card"><div class="card-h"><h2>Répartition par rôle</h2></div>
          <div class="bars">${Object.entries(SU.ROLES).map(([k, l], i) => `<div class="r"><span>${l}</span><div class="tr"><i style="width:${by("role", k) / max * 100}%;animation-delay:${i * 90}ms"></i></div><b>${by("role", k)}</b></div>`).join("")}</div>
          <div class="card-h" style="margin:28px 0 12px"><h2>Boîtes mail connectées</h2><b style="font-weight:300;font-size:20px">${mailConn}/${U.length}</b></div>
          <div class="bars"><div class="r"><span>Gmail API</span><div class="tr"><i style="width:${U.filter((u) => u.mail?.connected && u.mail.provider === "gmail").length / U.length * 100}%"></i></div><b>${U.filter((u) => u.mail?.connected && u.mail.provider === "gmail").length}</b></div>
          <div class="r"><span>Microsoft Graph</span><div class="tr"><i style="width:${U.filter((u) => u.mail?.connected && u.mail.provider === "outlook").length / U.length * 100}%"></i></div><b>${U.filter((u) => u.mail?.connected && u.mail.provider === "outlook").length}</b></div>
          <div class="r"><span>Relais STEP-Up</span><div class="tr"><i style="width:${(U.length - mailConn) / U.length * 100}%"></i></div><b>${U.length - mailConn}</b></div></div>
        </section>
      </div>
      <section class="card sect"><div class="card-h"><h2>Activité récente</h2><a class="lnk" href="#/admin/journal">Tout le journal ${HA}</a></div>
        <ul class="feed">${SU.db.audit.slice(0, 6).map((a) => `<li><div><b style="font-weight:400">${esc(a.action)}</b> · ${esc(a.target)}<small>${esc(a.actor)}${a.detail ? " · " + esc(a.detail) : ""}</small></div><time>${fmt(a.at)}</time></li>`).join("")}</ul></section>`;
    stagger(v, ".ph,.cards>.card,.two>.card,.sect");
    countUp(v);
    $("#addU").onclick = () => userDrawer(null);
    $$("[data-ok]", v).forEach((b) => b.onclick = () => { SU.setStatus([b.dataset.ok], "actif"); notify(b.dataset.ok, "validé"); toast("Compte validé"); render(); });
    $$("[data-ref]", v).forEach((b) => b.onclick = async () => { if (await confirmBox("Refuser ce compte ?", "Le compte sera suspendu. Vous pourrez le réactiver plus tard depuis la liste des utilisateurs.", "Refuser", true)) { SU.setStatus([b.dataset.ref], "suspendu"); toast("Compte refusé"); render(); } });
  }
  async function notify(id, what) {
    const u = SU.user(id); if (!u) return;
    await SU.Msg.send({ to: [u.email], subject: "Votre compte STEP-Up a été " + what, body: `Bonjour ${u.prenom},\n\nVotre compte STEP-Up a été ${what}. Vous pouvez désormais vous connecter.\n\nL’équipe STEP-Up` });
  }

  /* ═════════ ADMIN · UTILISATEURS ═════════ */
  const US = { q: "", role: "", statut: "", sort: "createdAt", dir: -1, page: 0, sel: new Set() };
  const PER = 8;
  function vUsers(v, q) {
    if (q.get("statut") !== null) { US.statut = q.get("statut"); US.page = 0; }
    v.innerHTML = `
      <div class="ph"><div><span class="eyebrow">Super administrateur</span><h1>Utilisateurs</h1><p>Créer, modifier, valider, suspendre ou supprimer tous les comptes.</p></div>
        <div style="display:flex;gap:8px"><button class="btn btn-ghost" id="exp">${ic("dl")}Exporter CSV</button><button class="btn btn-primary" id="addU">${ic("plus")}Nouvel utilisateur</button></div></div>
      <div class="tools">
        <div class="search">${ic("search")}<input class="input" id="uq" placeholder="Nom, e-mail, organisation, identifiant" value="${esc(US.q)}"></div>
        <select class="input" id="ur" aria-label="Filtrer par rôle"><option value="">Tous les rôles</option>${Object.entries(SU.ROLES).map(([k, l]) => `<option value="${k}" ${US.role === k ? "selected" : ""}>${l}</option>`).join("")}</select>
        <select class="input" id="us" aria-label="Filtrer par statut"><option value="">Tous les statuts</option>${Object.entries(SU.STATUTS).map(([k, l]) => `<option value="${k}" ${US.statut === k ? "selected" : ""}>${l}</option>`).join("")}</select>
      </div>
      <div id="bulk"></div>
      <div class="tbl-wrap"><table class="tbl users"><thead><tr>
        <th style="width:40px"><label class="check"><input type="checkbox" id="all" aria-label="Tout sélectionner"></label></th>
        <th data-sort="name">Utilisateur <span class="ar">↑</span></th><th data-sort="role">Rôle <span class="ar">↑</span></th><th data-sort="statut">Statut <span class="ar">↑</span></th>
        <th>Identifiant</th><th>Boîte mail</th><th data-sort="lastLogin">Dernière connexion <span class="ar">↑</span></th><th data-sort="createdAt">Inscription <span class="ar">↑</span></th><th style="width:48px"></th>
      </tr></thead><tbody id="tb"></tbody></table></div>
      <div class="pager" id="pager"></div>`;
    stagger(v, ".ph,.tools");
    $("#uq").addEventListener("input", (e) => { US.q = e.target.value; US.page = 0; table(); });
    $("#ur").onchange = (e) => { US.role = e.target.value; US.page = 0; table(); };
    $("#us").onchange = (e) => { US.statut = e.target.value; US.page = 0; table(); };
    $$("th[data-sort]", v).forEach((th) => th.onclick = () => { const k = th.dataset.sort; US.dir = US.sort === k ? -US.dir : 1; US.sort = k; table(); });
    $("#all").onchange = (e) => { filtered().slice(US.page * PER, US.page * PER + PER).forEach((u) => e.target.checked ? US.sel.add(u.id) : US.sel.delete(u.id)); table(); };
    $("#addU").onclick = () => userDrawer(null);
    $("#exp").onclick = () => {
      const L = filtered();
      download("stepup-utilisateurs.csv", [["Prénom", "Nom", "E-mail", "Téléphone", "Rôle", "Statut", "Organisation", "Université", "Identifiant", "Boîte mail", "Inscription", "Dernière connexion"],
        ...L.map((u) => [u.prenom, u.nom, u.email, u.tel, SU.ROLES[u.role], SU.STATUTS[u.statut], u.org, u.univ, u.suId, u.mail?.connected ? SU.PROVIDERS[u.mail.provider].api : "Relais", u.createdAt, u.lastLogin || ""])]);
      SU.audit("Export CSV", "Utilisateurs", L.length + " lignes"); toast(`${L.length} utilisateurs exportés`);
    };
    table();
  }
  function filtered() {
    const q = US.q.trim().toLowerCase();
    const key = { name: (u) => SU.name(u).toLowerCase(), role: (u) => u.role, statut: (u) => u.statut, lastLogin: (u) => u.lastLogin || "", createdAt: (u) => u.createdAt }[US.sort];
    return SU.db.users.filter((u) => (!US.role || u.role === US.role) && (!US.statut || u.statut === US.statut) &&
      (!q || [SU.name(u), u.prenom, u.nom, u.email, u.org, u.univ, u.suId].join(" ").toLowerCase().includes(q)))
      .sort((a, b) => key(a) < key(b) ? -US.dir : key(a) > key(b) ? US.dir : 0);
  }
  function table() {
    const L = filtered(), pages = Math.max(1, Math.ceil(L.length / PER)); US.page = Math.min(US.page, pages - 1);
    const rows = L.slice(US.page * PER, US.page * PER + PER), myId = me.id;
    [...US.sel].forEach((id) => { if (!SU.user(id)) US.sel.delete(id); });
    $$("th[data-sort]").forEach((th) => { th.classList.toggle("sorted", th.dataset.sort === US.sort); th.classList.toggle("desc", th.dataset.sort === US.sort && US.dir < 0); });
    $("#tb").innerHTML = rows.length ? rows.map((u, i) => `<tr class="${US.sel.has(u.id) ? "sel" : ""}" style="animation-delay:${i * 35}ms">
      <td><label class="check"><input type="checkbox" data-sel="${u.id}" ${US.sel.has(u.id) ? "checked" : ""} aria-label="Sélectionner ${esc(SU.name(u))}"></label></td>
      <td><div class="who" data-edit="${u.id}">${avatar(u)}<div><b>${esc(SU.name(u))}${u.id === myId ? ' <span class="tag plain" style="padding:1px 8px">Vous</span>' : ""}</b><small>${esc(u.email)}</small></div></div></td>
      <td>${tagRole(u.role)}</td><td>${tagStat(u.statut)}</td>
      <td class="mono">${esc(u.suId || (u.role === "entreprise" ? u.org : "—"))}</td>
      <td><span class="mailst ${u.mail?.connected ? "on" : ""}"><i></i>${u.mail?.connected ? SU.PROVIDERS[u.mail.provider].api : "Relais"}</span></td>
      <td class="muted">${fmt(u.lastLogin)}</td><td class="muted">${fmt(u.createdAt)}</td>
      <td><button class="icon-btn" data-menu="${u.id}" aria-label="Actions">${ic("dots")}</button></td></tr>`).join("")
      : `<tr><td colspan="9"><div class="empty">${ic("search")}<div>Aucun utilisateur ne correspond.</div></div></td></tr>`;
    $("#all").checked = rows.length > 0 && rows.every((u) => US.sel.has(u.id));
    $("#pager").innerHTML = `<span>${L.length} utilisateur${L.length > 1 ? "s" : ""} · page ${US.page + 1} / ${pages}</span><div><button class="btn btn-quiet btn-sm" id="pp" ${US.page === 0 ? "disabled" : ""}>Précédent</button><button class="btn btn-quiet btn-sm" id="pn" ${US.page >= pages - 1 ? "disabled" : ""}>Suivant</button></div>`;
    $("#pp").onclick = () => { US.page--; table(); }; $("#pn").onclick = () => { US.page++; table(); };
    $$("[data-sel]").forEach((c) => c.onchange = () => { c.checked ? US.sel.add(c.dataset.sel) : US.sel.delete(c.dataset.sel); table(); });
    $$("[data-edit]").forEach((c) => c.onclick = () => userDrawer(SU.user(c.dataset.edit)));
    $$("[data-menu]").forEach((b) => b.onclick = (e) => { e.stopPropagation(); rowMenu(b, SU.user(b.dataset.menu)); });
    bulkBar();
  }
  function bulkBar() {
    const n = US.sel.size, b = $("#bulk");
    if (!n) { b.innerHTML = ""; return; }
    b.innerHTML = `<div class="bulk"><span>${n} sélectionné${n > 1 ? "s" : ""}</span><span style="flex:1"></span>
      <button class="btn btn-quiet" data-b="actif">${ic("play")}Activer</button><button class="btn btn-quiet" data-b="suspendu">${ic("pause")}Suspendre</button>
      <button class="btn btn-quiet" data-b="mail">${ic("mail")}Écrire</button><button class="btn btn-quiet" data-b="del" style="color:#ff9aa8">${ic("trash")}Supprimer</button>
      <button class="btn btn-quiet" data-b="clear" aria-label="Désélectionner">${ic("x")}</button></div>`;
    $$("[data-b]", b).forEach((x) => x.onclick = async () => {
      const ids = [...US.sel], k = x.dataset.b;
      if (k === "clear") { US.sel.clear(); table(); return; }
      if (k === "mail") { compose({ to: ids.map((id) => SU.user(id).email) }); return; }
      if (k === "del") {
        if (!(await confirmBox(`Supprimer ${ids.length} compte${ids.length > 1 ? "s" : ""} ?`, "Les comptes et leurs accès seront supprimés définitivement. Cette action est irréversible.", "Supprimer", true))) return;
        const r = SU.deleteUsers(ids); US.sel.clear(); toast(`${r.n} compte${r.n > 1 ? "s" : ""} supprimé${r.n > 1 ? "s" : ""}` + (r.skipped ? ` · ${r.skipped} ignoré${r.skipped > 1 ? "s" : ""} (votre compte ou dernier admin)` : ""), r.skipped ? "err" : ""); table(); return;
      }
      if (k === "suspendu" && !(await confirmBox(`Suspendre ${ids.length} compte${ids.length > 1 ? "s" : ""} ?`, "Les utilisateurs concernés ne pourront plus se connecter.", "Suspendre", true))) return;
      const r = SU.setStatus(ids, k); US.sel.clear();
      toast(`${r.n} compte${r.n > 1 ? "s" : ""} ${k === "actif" ? "activé" : "suspendu"}${r.n > 1 ? "s" : ""}` + (r.skipped ? ` · ${r.skipped} ignoré${r.skipped > 1 ? "s" : ""}` : ""), r.skipped ? "err" : ""); table();
    });
  }
  function rowMenu(btn, u) {
    const self = u.id === me.id, items = [{ icon: "pen", label: "Modifier", run: () => userDrawer(u) }, { icon: "mail", label: "Envoyer un message", run: () => compose({ to: [u.email] }) }, "-"];
    if (u.statut === "en_attente") items.push({ icon: "check", label: "Valider le compte", run: () => { SU.setStatus([u.id], "actif"); notify(u.id, "validé"); toast("Compte validé"); table(); } });
    if (u.statut === "suspendu") items.push({ icon: "play", label: "Réactiver", run: () => { SU.setStatus([u.id], "actif"); toast("Compte réactivé"); table(); } });
    if (u.statut !== "suspendu" && !self) items.push({ icon: "pause", label: "Suspendre", run: async () => { if (await confirmBox("Suspendre " + esc(SU.name(u)) + " ?", "L’utilisateur ne pourra plus se connecter jusqu’à réactivation.", "Suspendre", true)) { const r = SU.setStatus([u.id], "suspendu"); toast(r.n ? "Compte suspendu" : "Impossible : dernier super administrateur", r.n ? "" : "err"); table(); } } });
    items.push({ icon: "key", label: "Réinitialiser le mot de passe", run: () => resetPw(u) });
    if (!self && u.statut === "actif") items.push({ icon: "login", label: "Se connecter en tant que", run: async () => { if (await confirmBox("Ouvrir la session de " + esc(SU.name(u)) + " ?", "Vous verrez l’espace exactement comme cet utilisateur. L’action est enregistrée dans le journal.", "Continuer")) { const r = SU.impersonate(u.id); if (r.ok) { location.hash = "#/tableau"; render(); toast("Session ouverte en tant que " + esc(SU.name(u))); } else toast(r.err, "err"); } } });
    if (!self) items.push("-", { icon: "trash", label: "Supprimer", danger: true, run: () => delUser(u) });
    menu(btn, items);
  }
  async function delUser(u, after) {
    if (!(await confirmBox("Supprimer " + esc(SU.name(u)) + " ?", `Le compte <b style="font-weight:400">${esc(u.email)}</b> sera supprimé définitivement. Cette action est irréversible.`, "Supprimer", true))) return false;
    const r = SU.deleteUsers([u.id]);
    if (!r.n) { toast("Suppression impossible : votre compte ou le dernier super administrateur.", "err"); return false; }
    toast("Compte supprimé"); if ($("#tb")) table(); else render(); if (after) after(); return true;
  }
  async function resetPw(u) {
    if (!(await confirmBox("Réinitialiser le mot de passe ?", `Un mot de passe temporaire sera généré pour ${esc(SU.name(u))}, qui devra le changer à sa prochaine connexion.`, "Réinitialiser"))) return;
    const r = await SU.resetPassword(u.id); showTemp(u, r.temp, "Mot de passe réinitialisé");
  }
  function showTemp(u, temp, title) {
    const m = modal(`<h3>${title}</h3><p>Mot de passe temporaire de <b style="font-weight:400;color:var(--ink)">${esc(SU.name(u))}</b> (${esc(u.email)}) :</p>
      <div class="code"><span id="tmp">${esc(temp)}</span><button class="btn btn-ghost btn-sm" id="cp">Copier</button></div>
      <p style="font-size:13px">Transmettez-le par un canal sûr. Une notification a été envoyée à l’utilisateur ; il devra choisir un nouveau mot de passe à la connexion. Ce code ne sera plus affiché.</p>
      <div class="actions"><button class="btn btn-primary" data-close>Terminé</button></div>`);
    $("#cp", m.el).onclick = async (e) => { try { await navigator.clipboard.writeText(temp); e.target.textContent = "Copié"; } catch (_) { e.target.textContent = "Sélectionnez le texte"; } };
  }
  function userDrawer(u) {
    const isNew = !u; u = u || { prenom: "", nom: "", email: "", tel: "", role: "etudiant", statut: "actif", org: "", univ: "", suId: "" };
    const self = u.id === me.id;
    const body = `
      ${isNew ? "" : `<div style="display:flex;gap:14px;align-items:center">${avatar(u, "lg")}<div><b style="font-weight:400;font-size:18px">${esc(SU.name(u))}</b><div style="margin-top:6px;display:flex;gap:6px">${tagRole(u.role)}${tagStat(u.statut)}</div></div></div>`}
      <div class="grid2"><div class="field"><label for="dPre">Prénom</label><input class="input" id="dPre" value="${esc(u.prenom)}"></div><div class="field"><label for="dNom">Nom</label><input class="input" id="dNom" value="${esc(u.nom)}"></div></div>
      <div class="field"><label for="dEmail">Adresse e-mail</label><input class="input" id="dEmail" type="email" value="${esc(u.email)}"><span class="hint">Identifiant de connexion et adresse d’envoi de la messagerie.</span></div>
      <div class="field"><label for="dTel">Téléphone</label><input class="input" id="dTel" type="tel" value="${esc(u.tel)}" placeholder="+243"></div>
      <div class="grid2">
        <div class="field"><label for="dRole">Rôle</label><select class="input" id="dRole">${Object.entries(SU.ROLES).map(([k, l]) => `<option value="${k}" ${u.role === k ? "selected" : ""}>${l}</option>`).join("")}</select></div>
        <div class="field"><label for="dStat">Statut</label><select class="input" id="dStat" ${self ? "disabled" : ""}>${Object.entries(SU.STATUTS).map(([k, l]) => `<option value="${k}" ${u.statut === k ? "selected" : ""}>${l}</option>`).join("")}</select></div>
      </div>
      <div class="field" data-for="entreprise coordination superadmin"><label for="dOrg">Organisation</label><input class="input" id="dOrg" value="${esc(u.org)}"></div>
      <div class="field" data-for="etudiant"><label for="dUniv">Université ou institut</label><input class="input" id="dUniv" value="${esc(u.univ)}"></div>
      <div data-for="universite" id="dUniRef"></div>
      <div class="field" data-for="etudiant"><label for="dSu">Identifiant STEP-Up</label><input class="input" id="dSu" value="${esc(u.suId)}" placeholder="${SU.nextSuId()}"><span class="hint">Format SU-C1-027-0001. ${isNew ? "Laissez vide pour l’attribuer plus tard, ou " : ""}<button type="button" class="lnk" style="font-size:12px" id="genSu">générer ${SU.nextSuId()}</button></span></div>
      ${isNew ? `<div class="alert info">${ic("key")}<span>Un mot de passe temporaire sera généré et affiché après la création.</span></div>`
        : `<div class="info"><span>Inscription</span><b>${fmtLong(u.createdAt)}</b><span>Dernière connexion</span><b>${fmtLong(u.lastLogin)}</b><span>Boîte mail</span><b>${u.mail?.connected ? SU.PROVIDERS[u.mail.provider].api + " · connectée" : "Relais STEP-Up"}</b><span>Messages</span><b>${SU.db.messages.filter((m) => m.from === u.email || m.to.includes(u.email)).length}</b></div>
          <div class="danger-zone"><h4>Zone sensible</h4>
            <div class="row"><span>Générer un mot de passe temporaire</span><button class="btn btn-ghost btn-sm" id="dReset">${ic("key")}Réinitialiser</button></div>
            ${self ? "" : `<div class="row"><span>Supprimer définitivement ce compte</span><button class="btn btn-danger btn-sm" id="dDel">${ic("trash")}Supprimer</button></div>`}</div>`}
      <div id="dErr"></div>`;
    const d = drawer(isNew ? "Nouvel utilisateur" : "Modifier le compte", body, `<button class="btn btn-quiet" data-close>Annuler</button><button class="btn btn-primary" id="dSave">${isNew ? "Créer le compte" : "Enregistrer"}</button>`);
    const el = d.el;
    const sync = () => { const r = $("#dRole", el).value; $$("[data-for]", el).forEach((f) => f.hidden = !f.dataset.for.split(" ").includes(r)); };
    // Compte Université / Institut : rattaché à un établissement validé du référentiel
    const uniRef = window.SURef.IncrementalSelect($("#dUniRef", el), { label: "Établissement rattaché (référentiel)", required: true, requiredMsg: "Choisissez l’établissement.", value: u.university_id || null,
      items: SU.Ref.universities().filter((x) => x.status === "validee").map((x) => ({ value: x.id, label: x.name, hint: [x.sigle, x.city].filter(Boolean).join(" · "), keys: x.sigle })) });
    $("#dRole", el).onchange = sync; sync();
    $("#genSu", el).onclick = () => { $("#dSu", el).value = SU.nextSuId(); };
    if (!isNew) {
      $("#dReset", el).onclick = () => resetPw(u);
      const del = $("#dDel", el); if (del) del.onclick = () => delUser(u, d.close);
    }
    $("#dSave", el).onclick = async (e) => {
      const b = e.currentTarget, err = (t) => $("#dErr", el).innerHTML = `<div class="alert err">${esc(t)}</div>`;
      const data = { prenom: $("#dPre", el).value.trim(), nom: $("#dNom", el).value.trim(), email: $("#dEmail", el).value.trim(), tel: $("#dTel", el).value.trim(), role: $("#dRole", el).value, statut: $("#dStat", el).value, org: $("#dOrg", el).value.trim(), univ: $("#dUniv", el).value.trim(), suId: $("#dSu", el).value.trim().toUpperCase() };
      if (!data.prenom || !data.nom) return err("Prénom et nom sont obligatoires.");
      if (data.role !== "etudiant") { data.univ = data.univ || u.univ; data.suId = u.suId || ""; }
      if (data.role === "universite") { if (uniRef.validate()) return err("Choisissez l’établissement rattaché."); data.university_id = uniRef.get(); data.org = (SU.Ref.university(data.university_id) || {}).name || data.org; }
      if (data.suId && !/^SU-C\d+-\d{3}-\d{4}$/.test(data.suId)) return err("Identifiant au format SU-C1-027-0001.");
      if (data.suId && SU.db.users.some((x) => x.suId === data.suId && x.id !== u.id)) return err("Cet identifiant est déjà attribué.");
      if (data.role === "superadmin" && u.role !== "superadmin" && !(await confirmBox("Donner les droits de super administrateur ?", "Cette personne aura un contrôle total sur tous les comptes.", "Confirmer"))) return;
      if (self) delete data.statut;
      busy(b, true, isNew ? "Création…" : "Enregistrement…");
      const r = isNew ? await SU.createUser(data) : SU.updateUser(u.id, data);
      busy(b, false);
      if (!r.ok) return err(r.err);
      d.close();
      if (isNew) showTemp(r.user, r.temp, "Compte créé");
      else toast("Compte mis à jour");
      if (self) render(); else if ($("#tb")) table(); else render();
    };
  }

  /* ═════════ ADMIN · JOURNAL ═════════ */
  function vAudit(v) {
    let q = "", act = "";
    const actions = [...new Set(SU.db.audit.map((a) => a.action))].sort();
    v.innerHTML = `<div class="ph"><div><span class="eyebrow">Super administrateur</span><h1>Journal d’audit</h1><p>Toutes les actions sensibles : connexions en tant que, rôles, statuts, mots de passe, messagerie.</p></div><button class="btn btn-ghost" id="exp">${ic("dl")}Exporter CSV</button></div>
      <div class="tools"><div class="search">${ic("search")}<input class="input" id="aq" placeholder="Rechercher"></div><select class="input" id="aa"><option value="">Toutes les actions</option>${actions.map((a) => `<option>${esc(a)}</option>`).join("")}</select></div>
      <div class="tbl-wrap"><table class="tbl"><thead><tr><th>Date</th><th>Auteur</th><th>Action</th><th>Cible</th><th>Détail</th></tr></thead><tbody id="ab"></tbody></table></div>`;
    stagger(v, ".ph,.tools");
    const L = () => SU.db.audit.filter((a) => (!act || a.action === act) && (!q || [a.actor, a.action, a.target, a.detail].join(" ").toLowerCase().includes(q)));
    const draw = () => { const R = L(); $("#ab").innerHTML = R.length ? R.slice(0, 200).map((a, i) => `<tr style="animation-delay:${Math.min(i, 15) * 25}ms"><td class="muted" style="white-space:nowrap">${fmtLong(a.at)}</td><td>${esc(a.actor)}</td><td><span class="tag role">${esc(a.action)}</span></td><td>${esc(a.target)}</td><td class="muted">${esc(a.detail)}</td></tr>`).join("") : `<tr><td colspan="5"><div class="empty">Aucune entrée.</div></td></tr>`; };
    $("#aq").oninput = (e) => { q = e.target.value.toLowerCase(); draw(); };
    $("#aa").onchange = (e) => { act = e.target.value; draw(); };
    $("#exp").onclick = () => { const R = L(); download("stepup-journal.csv", [["Date", "Auteur", "Action", "Cible", "Détail"], ...R.map((a) => [a.at, a.actor, a.action, a.target, a.detail])]); toast(`${R.length} entrées exportées`); };
    draw();
  }

  /* ═════════ ADMIN · PARAMÈTRES ═════════ */
  function vSettings(v) {
    const S = SU.db.settings;
    v.innerHTML = `<div class="ph"><div><span class="eyebrow">Super administrateur</span><h1>Paramètres</h1></div></div>
      <section class="card"><div class="card-h"><h2>Inscriptions</h2></div>
        <div class="switch"><div><b>Inscriptions ouvertes</b><small>Les étudiants et entreprises peuvent créer un compte depuis la page de connexion.</small></div><input type="checkbox" class="tg" id="s1" ${S.inscriptions ? "checked" : ""} aria-label="Inscriptions ouvertes"></div>
        <div class="switch"><div><b>Validation des comptes entreprise</b><small>Les nouveaux comptes entreprise restent « en attente » jusqu’à validation.</small></div><input type="checkbox" class="tg" id="s2" ${S.validationEntreprises ? "checked" : ""} aria-label="Validation des entreprises"></div>
      </section>
      <section class="card sect"><div class="card-h"><h2>API de messagerie</h2><span class="tag ${SU.CONFIG.apiBase ? "actif" : "en_attente"}">${SU.CONFIG.apiBase ? "Serveur connecté" : "Mode démonstration"}</span></div>
        <p style="margin:0 0 16px;color:var(--steel);font-size:15px;line-height:1.5;max-width:75ch">Chaque utilisateur envoie depuis l’adresse saisie à la création de son compte. Les jetons OAuth sont conservés côté serveur ; le navigateur n’appelle que les routes ci-dessous. Renseignez <code style="color:var(--indigo)">CONFIG.apiBase</code> dans <code style="color:var(--indigo)">js/store.js</code> pour activer les envois réels.</p>
        <div class="endpoints">GET  ${esc(SU.CONFIG.apiBase || "{apiBase}")}/mail/oauth/gmail/start     → consentement Google (scope gmail.send)
GET  ${esc(SU.CONFIG.apiBase || "{apiBase}")}/mail/oauth/outlook/start   → consentement Microsoft (scope Mail.Send)
POST ${esc(SU.CONFIG.apiBase || "{apiBase}")}/mail/send                  { via, from, to[], subject, text }
     via = gmail   → POST https://gmail.googleapis.com/gmail/v1/users/me/messages/send
     via = outlook → POST https://graph.microsoft.com/v1.0/me/sendMail
     via = relay   → SMTP STEP-Up, Reply-To: adresse de l’utilisateur</div>
      </section>
      <section class="card sect"><div class="card-h"><h2>Données de démonstration</h2></div>
        <div class="danger-zone"><div class="row"><span>Remettre tous les comptes, messages et le journal à l’état initial. Vous serez déconnecté.</span><button class="btn btn-danger btn-sm" id="reset">Réinitialiser</button></div></div>
      </section>`;
    stagger(v, ".ph,.card");
    $("#s1").onchange = (e) => { S.inscriptions = e.target.checked; SU.save(); SU.audit("Paramètre modifié", "Inscriptions", e.target.checked ? "Ouvertes" : "Fermées"); toast("Paramètre enregistré"); };
    $("#s2").onchange = (e) => { S.validationEntreprises = e.target.checked; SU.save(); SU.audit("Paramètre modifié", "Validation entreprises", e.target.checked ? "Activée" : "Désactivée"); toast("Paramètre enregistré"); };
    $("#reset").onclick = async () => { if (await confirmBox("Réinitialiser les données ?", "Tous les comptes créés, messages et entrées du journal seront effacés. Cette action est irréversible.", "Réinitialiser", true)) { await SU.resetDemo(); location.replace("connexion.html"); } };
  }

  render();
})();
