/* ─────────────────────────────────────────────────────────────
   STEP-Up · couche « tableau de bord industriel » de l'espace connecté
   · Barre supérieure : voyant API/local, langue FR/EN, mode lecture, plein écran, panneau droit
   · Panneau droit (graphite) : état du système, alertes par rôle, actions rapides, activité
   · Tableaux de bord : KPI avec tendance et mini-courbes, filtre de période, courbes,
     entonnoir de recrutement, actualisation automatique, export CSV, impression, vue 3D
   Les données viennent de la couche locale (SU) ; si l'API Django est connectée,
   ses compteurs serveur sont affichés en plus.
   ───────────────────────────────────────────────────────────── */
(async function () {
  const SU = await window.SU.ready();
  const $ = (s, r = document) => r.querySelector(s);
  const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const t = (s) => (window.SUi18n ? window.SUi18n.t(s) : s);
  const LS = { get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : v; } catch (_) { return d; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch (_) {} } };
  const DAY = 864e5;
  const loc = () => (document.documentElement.lang === "en" ? "en-GB" : "fr-FR");
  const ICON = {
    book: '<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M8 7h7M8 11h7"/>',
    full: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
    panel: '<rect x="3" y="4" width="18" height="16" rx="1"/><path d="M15 4v16"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>',
  };
  const ico = (k) => `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">${ICON[k]}</svg>`;

  /* ── Mode lecture (persistant) ── */
  function setMode(m) {
    if (m === "reading") document.documentElement.setAttribute("data-mode", "reading"); else document.documentElement.removeAttribute("data-mode");
    LS.set("stepup.mode", m);
    const b = $("#indRead");
    if (b) { b.setAttribute("aria-pressed", m === "reading" ? "true" : "false"); b.title = t(m === "reading" ? "Quitter le mode lecture" : "Mode lecture"); }
    document.dispatchEvent(new CustomEvent("su:mode", { detail: m }));
  }
  setMode(LS.get("stepup.mode", "normal"));

  /* ── Outils de la barre supérieure ── */
  function mountTools() {
    const top = $(".top"); if (!top || $("#indTools")) return;
    const box = document.createElement("div");
    box.className = "ind-tools"; box.id = "indTools";
    box.innerHTML = `
      <span class="ind-lamp local" id="indLamp" role="status"><i></i><span>Mode local (navigateur)</span></span>
      <button type="button" class="tbtn" id="indLang" data-lang-btn aria-label="Langue">FR</button>
      <button type="button" class="tbtn" id="indRead" aria-pressed="false" title="Mode lecture">${ico("book")}<span class="lbl">Mode lecture</span></button>
      <button type="button" class="tbtn" id="indFull" title="Plein écran" aria-label="Plein écran">${ico("full")}</button>
      <button type="button" class="tbtn" id="indPanel" aria-pressed="true" title="Panneau de contrôle" aria-label="Panneau de contrôle" aria-controls="rp">${ico("panel")}</button>`;
    top.insertBefore(box, top.querySelector(".btn-ghost") || top.querySelector("#logout"));
    $("#indLang").onclick = () => window.SUi18n && window.SUi18n.toggle();
    $("#indRead").onclick = () => setMode(document.documentElement.getAttribute("data-mode") === "reading" ? "normal" : "reading");
    $("#indFull").onclick = () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen && document.documentElement.requestFullscreen().catch(() => {}));
    $("#indPanel").onclick = togglePanel;
    setMode(LS.get("stepup.mode", "normal"));
    if (window.SUi18n) window.SUi18n.set(window.SUi18n.lang);
  }

  /* ── Panneau droit ── */
  const narrow = () => matchMedia("(max-width:1280px)").matches;
  function panelOpen() { return narrow() ? document.body.classList.contains("rp-open") : !document.body.classList.contains("rp-closed"); }
  function togglePanel() {
    const b = document.body;
    if (narrow()) b.classList.toggle("rp-open");
    else { b.classList.toggle("rp-closed"); LS.set("stepup.rp", b.classList.contains("rp-closed") ? "closed" : "open"); }
    const p = $("#indPanel"); if (p) p.setAttribute("aria-pressed", panelOpen() ? "true" : "false");
  }
  function mountPanel() {
    if ($("#rp")) return;
    const shell = $(".shell"); if (!shell) return;
    const rp = document.createElement("aside");
    rp.className = "rp"; rp.id = "rp"; rp.setAttribute("aria-label", "Panneau de contrôle");
    shell.appendChild(rp);
    document.body.classList.add("has-rp");
    if (LS.get("stepup.rp", "open") === "closed") document.body.classList.add("rp-closed");
    const p = $("#indPanel"); if (p) p.setAttribute("aria-pressed", panelOpen() ? "true" : "false");
  }

  const me = () => SU.current();
  const pendingAccounts = () => SU.db.users.filter((u) => u.statut === "en_attente");
  function alertsFor(u) {
    const A = [], db = SU.db, unread = SU.Msg.unread(u);
    if (u.role === "superadmin") {
      const p = pendingAccounts().length; if (p) A.push(["hi", `Comptes en attente : ${p}`, "#/admin/utilisateurs?statut=en_attente"]);
      const un = (db.universities || []).filter((x) => x.status === "en_attente_validation").length; if (un) A.push(["", `Établissements à valider : ${un}`, "#/admin/referentiels"]);
      const locked = db.users.filter((x) => x.lock && x.lock.until > Date.now()).length; if (locked) A.push(["hi", `Comptes verrouillés (échecs de connexion) : ${locked}`, "#/admin/journal"]);
    }
    if (u.role === "coordination" || u.role === "superadmin") {
      const c = (db.applications || []).filter((a) => !a.withdrawn && a.coord.status === "a_examiner").length; if (c) A.push(["", `Candidatures à examiner : ${c}`, "#/coord/candidatures"]);
    }
    if (u.role === "entreprise") { const n = SU.Jobs.counts(); if (n) A.push(["", `Nouvelles candidatures reçues : ${n}`, "#/candidatures"]); }
    if (u.role === "universite") {
      const rq = (db.stageRequests || []).filter((r) => r.university_id === u.university_id && r.status === "pending_department").length;
      if (rq) A.push(["hi", `Demandes d’autorisation de stage : ${rq}`, "#/universite/codes"]);
      const rc = (db.rectifications || []).filter((r) => r.status === "en_attente" && (db.internships || []).some((i) => i.id === r.internship_id && i.university_id === u.university_id)).length;
      if (rc) A.push(["", `Rectifications en attente : ${rc}`, "#/universite/cotations"]);
    }
    if (u.role === "etudiant") {
      const comp = SU.Jobs.mine().filter((a) => !a.withdrawn && a.coord && a.coord.status === "complement").length;
      if (comp) A.push(["hi", `Candidatures à compléter : ${comp}`, "#/emplois"]);
    }
    if (u.mustChangePw) A.push(["hi", "Mot de passe temporaire à changer", "#/profil?s=securite"]);
    if (unread) A.push(["lo", `Messages non lus : ${unread}`, "#/messages"]);
    return A;
  }
  const QUICK = {
    superadmin: [["#/admin/utilisateurs", "Utilisateurs"], ["#/admin/journal", "Journal d’audit"], ["#/admin/referentiels", "Référentiels"], ["#/admin/parametres", "Paramètres"]],
    coordination: [["#/coord/candidatures", "Candidatures emploi"], ["#/coord/cohorte", "Sélection Cohorte 1"], ["#/actualites", "Publier une actualité"], ["#/agenda", "Agenda des rendez-vous"]],
    entreprise: [["#/offres", "Mes offres"], ["#/candidatures", "Candidatures reçues"], ["#/stagiaires", "Stagiaires et cotations"], ["#/agenda", "Agenda"]],
    universite: [["#/universite/codes", "Codes de stage"], ["#/universite/cotations", "Cotations reçues"], ["#/e-valve", "Publier un avis"], ["#/stages/messages", "Messagerie maîtres de stage"]],
    etudiant: [["#/emplois", "Offres et candidatures"], ["#/cv", "Mon CV"], ["#/stage-academique", "Mon stage académique"], ["#/agenda", "Mes rendez-vous"]],
  };
  function storageUse() {
    let bytes = 0;
    try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); bytes += (k.length + (localStorage.getItem(k) || "").length) * 2; } } catch (_) {}
    return { mb: bytes / 1048576, pct: Math.min(100, (bytes / (5 * 1048576)) * 100) }; // quota usuel ≈ 5 Mo
  }
  const hhmm = (d) => new Date(d).toLocaleTimeString(loc(), { hour: "2-digit", minute: "2-digit" });
  function renderPanel() {
    const rp = $("#rp"), u = me(); if (!rp || !u) return;
    const st = storageUse(), api = !!(window.SUApi && window.SUApi.connected), al = alertsFor(u);
    const feed = u.role === "superadmin" || u.role === "coordination"
      ? (SU.db.audit || []).slice(0, 6).map((a) => [a.at, `${a.action} · ${a.target}`])
      : SU.Msg.inbox(u).slice(0, 6).map((m) => [m.date, m.subject]);
    rp.innerHTML = `
      <div class="rp-h"><b>Panneau de contrôle</b><button type="button" class="icon-btn" id="rpClose" aria-label="Masquer le panneau">${ico("x")}</button></div>
      <section aria-labelledby="rpS"><h3 id="rpS">État du système</h3>
        <div class="stat"><span>Source</span><b>${api ? "API connectée" : "Mode local (navigateur)"}</b></div>
        <div class="stat"><span>Comptes</span><b>${SU.db.users.length}</b></div>
        <div class="stat"><span>Stockage utilisé</span><b>${st.mb.toFixed(2)} Mo</b></div>
        <div class="meter" role="meter" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(st.pct)}" aria-label="Stockage utilisé"><i style="width:${st.pct.toFixed(1)}%"></i></div>
        <div class="stat"><span>Dernière mise à jour</span><b>${hhmm(Date.now())}</b></div>
      </section>
      <section aria-labelledby="rpA"><h3 id="rpA">Alertes</h3>
        ${al.length ? al.map(([sev, txt, href]) => `<div class="alert-i"><i class="sev ${sev}" aria-hidden="true"></i><a href="${esc(href)}">${esc(txt)}</a></div>`).join("") : `<div class="empty-a">Aucune alerte</div>`}
      </section>
      <section aria-labelledby="rpQ"><h3 id="rpQ">Actions rapides</h3>
        <div class="qa">${(QUICK[u.role] || []).map(([h, l]) => `<a href="${h}">${esc(l)}</a>`).join("")}</div>
      </section>
      <section aria-labelledby="rpF"><h3 id="rpF">Activité en direct</h3>
        <ul class="rp-feed">${feed.length ? feed.map(([at, txt]) => `<li>${esc(txt)}<time>${esc(new Date(at).toLocaleString(loc(), { dateStyle: "short", timeStyle: "short" }))}</time></li>`).join("") : "<li>—</li>"}</ul>
      </section>`;
    $("#rpClose").onclick = togglePanel;
    const lamp = $("#indLamp");
    if (lamp) { lamp.classList.toggle("local", !api); lamp.querySelector("span").textContent = api ? "API connectée" : "Mode local (navigateur)"; }
  }

  /* ── Calculs du tableau de bord ── */
  const ts = (d) => (d ? new Date(d).getTime() : NaN);
  function series(dates, days) {
    const end = new Date(); end.setHours(23, 59, 59, 999);
    const start = end.getTime() - days * DAY + 1, out = new Array(days).fill(0);
    dates.forEach((d) => { const x = ts(d); if (x >= start && x <= end.getTime()) out[Math.min(days - 1, Math.floor((x - start) / DAY))]++; });
    return out;
  }
  function inWindow(dates, days, offset = 0) {
    const hi = Date.now() - offset * days * DAY, lo = hi - days * DAY;
    return dates.filter((d) => { const x = ts(d); return x > lo && x <= hi; }).length;
  }
  function delta(cur, prev) {
    if (!prev && !cur) return ["flat", "0 %"];
    if (!prev) return ["up", "+" + cur];
    const p = Math.round(((cur - prev) / prev) * 100);
    return [p > 0 ? "up" : p < 0 ? "down" : "flat", (p > 0 ? "+" : "") + p + " %"];
  }
  function spark(vals, color = "#1F5FBF") {
    const n = vals.length, max = Math.max(1, ...vals), w = 120, h = 30;
    const pts = vals.map((v, i) => `${((i / Math.max(1, n - 1)) * w).toFixed(1)},${(h - 3 - (v / max) * (h - 6)).toFixed(1)}`).join(" ");
    return `<svg class="spark" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-hidden="true"><polyline points="${pts}" fill="none" stroke="${color}" stroke-width="1.6" vector-effect="non-scaling-stroke"/></svg>`;
  }
  function lineChart(a, b, days, labels) {
    const W = 640, H = 190, P = { l: 30, r: 10, t: 10, b: 24 }, n = a.length;
    const max = Math.max(1, ...a, ...b), X = (i) => P.l + (i / Math.max(1, n - 1)) * (W - P.l - P.r), Y = (v) => H - P.b - (v / max) * (H - P.t - P.b);
    const path = (s) => s.map((v, i) => `${i ? "L" : "M"}${X(i).toFixed(1)},${Y(v).toFixed(1)}`).join("");
    const ticks = [...new Set([0, 0.25, 0.5, 0.75, 1].map((f) => Math.round(max * f)))];
    const grid = ticks.map((v) => { const y = Y(v).toFixed(1); return `<line x1="${P.l}" x2="${W - P.r}" y1="${y}" y2="${y}"/><text x="${P.l - 6}" y="${(+y + 4).toFixed(1)}" text-anchor="end">${v}</text>`; });
    const d0 = new Date(Date.now() - (days - 1) * DAY), fmt = (d) => d.toLocaleDateString(loc(), { day: "2-digit", month: "short" });
    const xl = [0, Math.floor((n - 1) / 2), n - 1].map((i) => `<text x="${X(i).toFixed(1)}" y="${H - 6}" text-anchor="${i === 0 ? "start" : i === n - 1 ? "end" : "middle"}">${fmt(new Date(d0.getTime() + i * DAY))}</text>`);
    const total = (s) => s.reduce((x, y) => x + y, 0);
    return `<svg class="ind-chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(labels.map((l, i) => `${t(l)} : ${total(i ? b : a)}`).join(" · "))}">
      <g class="grid axis">${grid.join("")}</g><g class="axis">${xl.join("")}</g>
      <path class="line" d="${path(a)}"/>${b.length ? `<path class="line2" d="${path(b)}"/>` : ""}</svg>
      <div class="ind-legend"><span><i style="background:var(--ind-blue)"></i>${esc(labels[0])}</span>${b.length ? `<span><i style="background:var(--ind-amber)"></i>${esc(labels[1])}</span>` : ""}</div>`;
  }
  function funnel(apps) {
    const dep = apps.length, tr_ = apps.filter((a) => a.coord && a.coord.status === "validee").length;
    const ent = apps.filter((a) => a.ent && ["entretien", "retenue"].includes(a.ent.status)).length;
    const ret = apps.filter((a) => a.ent && a.ent.status === "retenue").length;
    const rows = [["Déposées", dep], ["Transmises aux entreprises", tr_], ["Entretiens", ent], ["Retenues", ret]];
    const pct = (x, y) => (y ? Math.round((x / y) * 100) : 0) + " %";
    return { html: `<div class="funnel">${rows.map(([l, v]) => `<div class="row"><span>${l}</span><div class="bar" role="img" aria-label="${esc(t(l))} : ${v}"><i style="width:${dep ? (v / dep) * 100 : 0}%"></i></div><b>${v}</b></div>`).join("")}
      <div class="rate"><span><span>Taux de transmission</span> : <b>${pct(tr_, dep)}</b></span><span><span>Taux de succès</span> : <b>${pct(ret, dep)}</b></span></div></div>`,
      stages: rows.map((r) => r[1]), rates: { tr: pct(tr_, dep), ok: pct(ret, dep) } };
  }
  function avgDelay(apps) {
    const d = apps.filter((a) => a.coord && a.coord.reviewed_at && a.submitted_at).map((a) => (ts(a.coord.reviewed_at) - ts(a.submitted_at)) / DAY);
    return d.length ? (d.reduce((x, y) => x + y, 0) / d.length).toFixed(1) + " j" : "—";
  }
  function kpi(label, value, cls, cur, prev, sp, href) {
    const dl = cur === undefined ? null : delta(cur, prev), tag = href ? "a" : "div";
    return `<${tag} class="kpi ${cls || ""}"${href ? ` href="${href}"` : ""}><span class="l">${label}</span><span class="v">${value}</span>
      ${dl ? `<span class="d"><b class="${dl[0]}">${dl[1]}</b><span>vs période précédente</span></span>` : ""}${sp || ""}</${tag}>`;
  }

  function build(u, days) {
    const db = SU.db, apps = (db.applications || []).filter((a) => !a.withdrawn);
    const appDates = apps.map((a) => a.submitted_at), userDates = db.users.map((x) => x.createdAt);
    const K = []; let chart = "", chartTitle = "Candidatures sur la période", fun = null;
    if (u.role === "superadmin" || u.role === "coordination") {
      fun = funnel(apps);
      const sA = series(appDates, days), sU = series(userDates, days);
      if (u.role === "superadmin") K.push(kpi("Utilisateurs", db.users.length, "", inWindow(userDates, days), inWindow(userDates, days, 1), spark(sU), "#/admin/utilisateurs"),
        kpi("Comptes en attente", pendingAccounts().length, pendingAccounts().length ? "warn" : "good", undefined, undefined, "", "#/admin/utilisateurs?statut=en_attente"));
      else K.push(kpi("À examiner", apps.filter((a) => a.coord.status === "a_examiner").length, "warn", undefined, undefined, "", "#/coord/candidatures"),
        kpi("Délai moyen de traitement", avgDelay(apps), ""));
      K.push(kpi("Candidatures sur la période", inWindow(appDates, days), "", inWindow(appDates, days), inWindow(appDates, days, 1), spark(sA, "#F5A524")),
        kpi("Taux de transmission", fun.rates.tr, "good"));
      chart = u.role === "superadmin" ? lineChart(sA, sU, days, ["Candidatures sur la période", "Inscriptions sur la période"]) : lineChart(sA, [], days, ["Candidatures sur la période"]);
    } else if (u.role === "entreprise") {
      const mine = new Set((db.offres || []).filter((o) => o.entreprise_id === u.id).map((o) => o.id));
      const my = apps.filter((a) => mine.has(a.offer_id) && a.coord.status === "validee"), dates = my.map((a) => a.submitted_at);
      fun = funnel(my);
      const s = series(dates, days);
      K.push(kpi("Offres ouvertes", (db.offres || []).filter((o) => o.entreprise_id === u.id && o.statut === "publiee").length, "", undefined, undefined, "", "#/offres"),
        kpi("Candidatures reçues", my.length, "", inWindow(dates, days), inWindow(dates, days, 1), spark(s), "#/candidatures"),
        kpi("Entretiens", fun.stages[2], ""), kpi("Retenues", fun.stages[3], "good"));
      chart = lineChart(s, [], days, ["Candidatures reçues"]);
      chartTitle = "Candidatures reçues";
    } else if (u.role === "universite") {
      const codes = (db.stageCodes || []).filter((c) => c.university_id === u.university_id);
      const reqs = (db.stageRequests || []).filter((r) => r.university_id === u.university_id), dates = reqs.map((r) => r.created_at);
      const its = (db.internships || []).filter((i) => i.university_id === u.university_id);
      const toVal = its.filter((i) => i.cotation && i.cotation.status === "transmitted_locked" && !(i.cotation.univ && i.cotation.univ.status === "validee")).length;
      const rect = (db.rectifications || []).filter((r) => r.status === "en_attente" && its.some((i) => i.id === r.internship_id)).length;
      const s = series(dates, days);
      K.push(kpi("Codes de stage actifs", codes.filter((c) => c.status === "active").length, "", undefined, undefined, "", "#/universite/codes"),
        kpi("Demandes d’autorisation", reqs.filter((r) => r.status === "pending_department").length, "warn", inWindow(dates, days), inWindow(dates, days, 1), spark(s), "#/universite/codes"),
        kpi("Cotations à valider", toVal, toVal ? "warn" : "good", undefined, undefined, "", "#/universite/cotations"),
        kpi("Rectifications en attente", rect, rect ? "bad" : "good"));
      chart = lineChart(s, [], days, ["Demandes d’autorisation"]);
      chartTitle = "Demandes d’autorisation";
    } else {
      const my = apps.filter((a) => a.student_id === u.id), unread = SU.Msg.unread(u);
      fun = funnel(my);
      K.push(kpi("Mes candidatures", my.length, "", undefined, undefined, "", "#/emplois"), kpi("Transmises", fun.stages[1], ""),
        kpi("Entretiens", fun.stages[2], ""), kpi("Messages non lus", unread, unread ? "warn" : "good", undefined, undefined, "", "#/messages"));
    }
    return { K, chart, chartTitle, fun };
  }

  /* ── Montage sur l'écran d'accueil de chaque rôle ── */
  const HOME = new Set(["/admin", "/tableau", "/universite"]);
  const route = () => location.hash.replace(/^#/, "").split("?")[0] || "";
  let days = +LS.get("stepup.days", "30") || 30, auto = LS.get("stepup.auto", "1") === "1", autoTimer = 0, lastKpis = [];

  async function serverCard() {
    if (!(window.SUApi && window.SUApi.connected)) return "";
    const r = await window.SUApi.dashboard(days).catch(() => null);
    if (!r || !r.ok) return "";
    const d = r.data, rows = [["Messages non lus", d.unread_messages]];
    if (d.users) rows.push(["Utilisateurs", d.users.total]);
    if (d.applications) rows.push(["Candidatures", d.applications.total]);
    if (d.offers_open !== undefined) rows.push(["Offres ouvertes", d.offers_open]);
    return `<div class="ind-card"><h3>API Django · données serveur <small>JWT</small></h3>${rows.map(([l, v]) => `<div style="display:flex;justify-content:space-between;padding:6px 0;border-bottom:1px dashed var(--frost);font-size:13px"><span>${l}</span><b style="font-weight:400">${esc(v)}</b></div>`).join("")}</div>`;
  }

  async function renderDash() {
    const view = $("#view"), u = me();
    if (!view || !u || !HOME.has(route())) return;
    let host = $("#indDash", view);
    if (!host) {
      host = document.createElement("section"); host.id = "indDash"; host.className = "ind"; host.setAttribute("aria-label", "Indicateurs clés");
      const ph = view.querySelector(".ph"); if (ph) ph.after(host); else view.prepend(host);
    }
    const { K, chart, chartTitle, fun } = build(u, days);
    const show3d = u.role === "superadmin" || u.role === "coordination";
    host.innerHTML = `
      <div class="ind-bar"><h2><i aria-hidden="true"></i>Indicateurs clés</h2>
        <span class="ind-seg" role="group" aria-label="Période">${[7, 30, 90].map((d) => `<button type="button" data-days="${d}" aria-pressed="${d === days}">${d} jours</button>`).join("")}</span>
        <label><input type="checkbox" class="tg" id="indAuto" ${auto ? "checked" : ""}> Actualisation auto</label>
        <button type="button" class="btn btn-quiet btn-sm" id="indRef">Actualiser</button>
        <button type="button" class="btn btn-quiet btn-sm" id="indCsv">Exporter les KPI (CSV)</button>
        <button type="button" class="btn btn-quiet btn-sm" id="indPrint">Imprimer le rapport</button>
        <span class="upd"><span>Dernière mise à jour</span> <b id="indUpd">${hhmm(Date.now())}</b></span></div>
      <div class="ind-kpis">${K.join("")}</div>
      ${chart || fun || show3d ? `<div class="ind-grid">
        <div style="display:grid;gap:12px;min-width:0">
          ${chart ? `<div class="ind-card"><h3><span>${chartTitle}</span><small>${days} jours</small></h3>${chart}</div>` : ""}
          ${show3d ? `<div class="ind-3d" id="ind3d"><span class="ttl">Vue 3D · flux du programme</span></div>` : ""}
        </div>
        <div style="display:grid;gap:12px;align-content:start;min-width:0">
          ${fun ? `<div class="ind-card"><h3>Entonnoir de recrutement</h3>${fun.html}</div>` : ""}
          <div id="indSrv"></div>
        </div></div>` : ""}`;
    lastKpis = [...host.querySelectorAll(".kpi")].map((k) => [k.querySelector(".l").textContent, k.querySelector(".v").textContent]);
    host.querySelectorAll("[data-days]").forEach((b) => (b.onclick = () => { days = +b.dataset.days; LS.set("stepup.days", String(days)); renderDash(); }));
    $("#indAuto").onchange = (e) => { auto = e.target.checked; LS.set("stepup.auto", auto ? "1" : "0"); schedule(); };
    $("#indRef").onclick = () => { renderDash(); renderPanel(); };
    $("#indPrint").onclick = () => window.print();
    $("#indCsv").onclick = exportCsv;
    if (show3d && window.SUDash3D) window.SUDash3D.mount($("#ind3d"), threeData(fun));
    const srv = await serverCard(), box = $("#indSrv"); if (box) box.innerHTML = srv;
  }
  // Données de la vue 3D : 6 périodes × 4 étapes du pipeline
  function threeData(fun) {
    const apps = (SU.db.applications || []).filter((a) => !a.withdrawn), P = 6, span = Math.max(7, Math.round(days / P)), cols = [];
    for (let i = P - 1; i >= 0; i--) {
      const hi = Date.now() - i * span * DAY, lo = hi - span * DAY;
      const w = apps.filter((a) => { const x = ts(a.submitted_at); return x > lo && x <= hi; });
      cols.push([w.length, w.filter((a) => a.coord.status === "validee").length, w.filter((a) => a.ent && ["entretien", "retenue"].includes(a.ent.status)).length, w.filter((a) => a.ent && a.ent.status === "retenue").length]);
    }
    if (cols.every((c) => c.every((v) => !v)) && fun) cols[P - 1] = fun.stages.slice(); // aucune activité récente : état courant
    return { columns: cols, stages: ["Déposées", "Transmises", "Entretiens", "Retenues"].map(t) };
  }
  function exportCsv() {
    const cell = (c) => { let s = String(c ?? ""); if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; return `"${s.replace(/"/g, '""')}"`; };
    const rows = [["Indicateur", "Valeur", "Période (jours)", "Généré le"], ...lastKpis.map(([l, v]) => [l, v, days, new Date().toISOString()])];
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob(["﻿" + rows.map((r) => r.map(cell).join(";")).join("\r\n")], { type: "text/csv;charset=utf-8" }));
    a.download = `stepup-kpi-${new Date().toISOString().slice(0, 10)}.csv`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  function schedule() {
    clearInterval(autoTimer);
    if (auto) autoTimer = setInterval(() => { if (!document.hidden && HOME.has(route())) { renderDash(); renderPanel(); } }, 30000);
  }

  /* ── Démarrage et réactions ── */
  function heartbeat() {
    if (!SU.Security) return;
    if (!SU.current()) { location.href = "connexion.html"; return; } // session révoquée ou compte suspendu
    SU.Security.touch();
  }
  function boot() {
    if (!me()) return;
    heartbeat();
    setInterval(() => { if (!document.hidden) heartbeat(); }, 30000);
    document.addEventListener("visibilitychange", () => { if (!document.hidden) heartbeat(); });
    mountTools(); mountPanel(); renderPanel();
    const view = $("#view");
    if (view) new MutationObserver(() => { if (HOME.has(route()) && !$("#indDash", view)) renderDash(); }).observe(view, { childList: true });
    renderDash(); schedule();
  }
  window.addEventListener("hashchange", () => {
    renderPanel(); document.body.classList.remove("rp-open");
    if (window.SUDash3D && !HOME.has(route())) window.SUDash3D.unmount();
  });
  window.addEventListener("storage", (e) => { if (e.key === "stepup.db.v2") { renderPanel(); if (HOME.has(route())) renderDash(); } });
  document.addEventListener("su:lang", () => { renderPanel(); if (HOME.has(route())) renderDash(); });
  document.addEventListener("su:mode", (e) => window.SUDash3D && window.SUDash3D.pause(e.detail === "reading"));
  window.SUIndustrial = { refresh() { renderPanel(); renderDash(); } };
  // Jeton d'accès API : renouvelé depuis le cookie HttpOnly si la session a été ouverte via l'API
  if (window.SUApi && (await window.SUApi.available())) await window.SUApi.refresh();
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else setTimeout(boot, 0);
})();
