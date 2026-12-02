/* ─────────────────────────────────────────────────────────────
   STEP-Up · écran « Sécurité & sessions » (super administrateur)
   Répond à quatre questions d'exploitation :
   · Est-ce sain ?        en ligne, connexions/inscriptions refusées (vs période précédente), verrous
   · Où est le problème ? identifiants refusés, motifs, appareils et navigateurs
   · Qu'est-ce qui a changé ? tendance sur la période choisie
   · Quoi faire ?         déverrouiller, activer/réactiver, suspendre, supprimer définitivement, révoquer une session
   Source : API Django (JWT) si elle est connectée, sinon journal local du navigateur.
   Les mots de passe saisis ne sont jamais enregistrés ni affichés.
   ───────────────────────────────────────────────────────────── */
(function () {
  const ROLE = { etudiant: "Étudiant", entreprise: "Entreprise", universite: "Université / Institut", coordination: "Coordination", superadmin: "Super administrateur" };
  const ST = { actif: "Actif", en_attente: "En attente", suspendu: "Suspendu" };
  let hours = 24, kindF = "", q = "", timer = 0;

  /* ── Données : API (serveur) ou journal local, ramenées au même format ── */
  async function load(SU) {
    const Api = window.SUApi;
    // Après un rechargement, le jeton d'accès (mémoire) est perdu : on le renouvelle via le cookie avant de conclure « mode local ».
    if (Api && !Api.connected && (await Api.available())) await Api.refresh();
    if (Api && Api.connected) {
      const r = await Api.security(hours);
      if (r.ok) {
        const d = r.data, flagged = new Map(d.accounts.map((a) => [a.id, a]));
        const locked = (a) => !!(a && a.locked_until && new Date(a.locked_until) > new Date());
        return {
          source: "api",
          summary: { online: d.summary.online, loginFails: d.summary.login_failed, loginFailsPrev: d.summary.login_failed_prev,
            signupFails: d.summary.signup_failed, signupFailsPrev: d.summary.signup_failed_prev, locked: d.summary.locked,
            suspended: d.summary.suspended, pending: d.summary.pending },
          events: d.events.map((e) => { const a = flagged.get(e.user_id); return { at: e.at, kind: e.kind === "signup_failed" ? "signup" : "login", email: e.email, reason: e.reason,
            device: e.device, browser: e.browser, os: e.os, ip: e.ip, account: e.user_id ? { id: e.user_id, statut: a ? a.statut : "actif", locked: locked(a), email: e.email } : null }; }),
          sessions: d.sessions.map((s) => ({ sid: s.sid, name: s.user, email: s.email, role: s.role, startedAt: s.started_at, lastSeen: s.last_seen, endedAt: s.ended_at,
            endReason: s.end_reason, online: s.online, durationMin: s.duration_minutes, device: s.device, browser: s.browser, os: s.os, ip: s.ip })),
          accounts: d.accounts.map((a) => ({ id: a.id, email: a.email, name: a.name, role: a.role, statut: a.statut, locked: locked(a) })),
        };
      }
    }
    const o = SU.Security.overview(hours);
    const lockedU = (u) => !!(u && u.lock && u.lock.until > Date.now());
    return {
      source: "local",
      summary: o.summary,
      events: o.events.filter((e) => e.kind !== "login_ok").map((e) => ({ at: e.at, kind: e.kind === "signup_fail" ? "signup" : "login", email: e.email, reason: e.reason,
        device: e.device, browser: e.browser, os: e.os, ip: null,
        account: e.account ? { id: e.account.id, statut: e.account.statut, locked: lockedU(e.account), email: e.account.email } : null })),
      sessions: o.sessions.map((s) => ({ sid: s.id, name: s.user ? SU.name(s.user) : "Compte supprimé", email: s.user ? s.user.email : "", role: s.user ? s.user.role : "",
        startedAt: s.startedAt, lastSeen: s.lastSeen, endedAt: s.endedAt, endReason: s.endReason, online: s.online, durationMin: s.durationMin,
        device: s.device, browser: s.browser, os: s.os, ip: null })),
      accounts: o.accounts.map((u) => ({ id: u.id, email: u.email, name: SU.name(u), role: u.role, statut: u.statut, locked: lockedU(u) })),
    };
  }

  /* ── Actions : vérifiées par le serveur en mode API, puis reportées sur la copie locale (par e-mail) ── */
  async function act(SU, source, kind, target) {
    const Api = window.SUApi, local = SU.byEmail(target.email || "");
    if (source === "api") {
      const map = {
        unlock: ["POST", `/auth/admin/users/${target.id}/unlock/`],
        activate: ["PATCH", `/auth/admin/users/${target.id}/`, { statut: "actif" }],
        suspend: ["PATCH", `/auth/admin/users/${target.id}/`, { statut: "suspendu" }],
        delete: ["DELETE", `/auth/admin/users/${target.id}/`],
        revoke: ["POST", `/auth/admin/sessions/${target.sid}/revoke/`],
      }[kind];
      const r = await Api.send(...map);
      if (!r.ok) return { ok: false, err: r.err || "Action refusée par le serveur." };
      if (!local) return { ok: true };
    }
    const id = local ? local.id : target.id;
    try {
      if (kind === "unlock") SU.Security.unlock(id);
      if (kind === "activate") { SU.setStatus([id], "actif"); SU.Security.unlock(id); }
      if (kind === "suspend") { const r = SU.setStatus([id], "suspendu"); if (source === "local" && !r.n) return { ok: false, err: "Action impossible sur ce compte (vous-même ou dernier super administrateur)." }; }
      if (kind === "delete") { const r = SU.deleteUsers([id]); if (source === "local" && !r.n) return { ok: false, err: "Suppression impossible (vous-même ou dernier super administrateur)." }; }
      if (kind === "revoke" && source === "local") { const r = SU.Security.revoke(target.sid); if (!r.ok) return r; }
    } catch (e) { if (source === "local") return { ok: false, err: e.message }; }
    return { ok: true };
  }

  /* ── Présentation ── */
  function ago(d) {
    const m = Math.round((Date.now() - new Date(d).getTime()) / 60000);
    return m < 1 ? "à l’instant" : m < 60 ? `il y a ${m} min` : m < 1440 ? `il y a ${Math.round(m / 60)} h` : `il y a ${Math.round(m / 1440)} j`;
  }
  const dur = (min) => (min < 60 ? `${min} min` : `${Math.floor(min / 60)} h ${String(min % 60).padStart(2, "0")}`);
  const when = (d) => new Date(d).toLocaleString(document.documentElement.lang === "en" ? "en-GB" : "fr-FR", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" });
  function trend(cur, prev) {
    if (!cur && !prev) return `<span class="d"><b class="flat">0</b><span>vs période précédente</span></span>`;
    const diff = cur - prev, cls = diff > 0 ? "down" : diff < 0 ? "up" : "flat"; // davantage d'échecs = signal négatif
    return `<span class="d"><b class="${cls}">${diff > 0 ? "+" : ""}${diff}</b><span>vs période précédente</span></span>`;
  }

  async function page(v, qs, ctx) {
    const { SU, esc, toast, confirmBox } = ctx;
    v.innerHTML = `<div class="ph"><div><span class="eyebrow">Administration</span><h1>Sécurité &amp; sessions</h1>
      <p>Qui est en ligne, qui échoue à se connecter ou à s’inscrire, et les actions à mener sur chaque compte. Les mots de passe saisis ne sont jamais enregistrés.</p></div></div>
      <div id="secBody" class="sec" aria-live="polite"><p class="sec-empty">Chargement…</p></div>`;
    const body = v.querySelector("#secBody");

    async function render() {
      if (!v.isConnected || !body.isConnected) { clearInterval(timer); return; }
      const d = await load(SU);
      const s = d.summary, needle = q.trim().toLowerCase();
      const ev = d.events.filter((e) => (!kindF || e.kind === kindF) && (!needle || (e.email || "").includes(needle)));
      const sessions = d.sessions.filter((x) => !needle || `${x.email} ${x.name}`.toLowerCase().includes(needle));
      const online = sessions.filter((x) => x.online);
      const btn = (act, label, a, cls = "btn-quiet") => `<button type="button" class="btn ${cls} btn-sm" data-act="${act}" data-id="${esc(a.id)}" data-email="${esc(a.email)}">${label}</button>`;
      const fixBtns = (a) => [a.locked ? btn("unlock", "Déverrouiller", a) : "", a.statut === "suspendu" ? btn("activate", "Réactiver", a, "btn-ghost") : "",
        a.statut === "en_attente" ? btn("activate", "Activer", a, "btn-ghost") : ""].join("");
      body.innerHTML = `
        <div class="ind-bar"><h2><i aria-hidden="true"></i>Surveillance des accès</h2>
          <span class="ind-seg" role="group" aria-label="Période">${[[24, "24 h"], [168, "7 jours"], [720, "30 jours"]].map(([h, l]) => `<button type="button" data-h="${h}" aria-pressed="${h === hours}">${l}</button>`).join("")}</span>
          <input class="input sec-q" type="search" id="secQ" placeholder="Filtrer par e-mail ou nom" aria-label="Filtrer par e-mail ou nom" value="${esc(q)}">
          <span class="sec-src ${d.source}">${d.source === "api" ? "Source : API Django (serveur)" : "Source : mode local (ce navigateur)"}</span>
          <button type="button" class="btn btn-quiet btn-sm" id="secRef">Actualiser</button>
          <button type="button" class="btn btn-quiet btn-sm" id="secCsv">Exporter CSV</button></div>
        <div class="ind-kpis">
          <div class="kpi good"><span class="l">En ligne maintenant</span><span class="v">${s.online}</span><span class="d"><span>activité depuis moins de 2 min</span></span></div>
          <div class="kpi ${s.loginFails ? "bad" : "good"}"><span class="l">Connexions échouées</span><span class="v">${s.loginFails}</span>${trend(s.loginFails, s.loginFailsPrev)}</div>
          <div class="kpi ${s.signupFails ? "warn" : "good"}"><span class="l">Inscriptions échouées</span><span class="v">${s.signupFails}</span>${trend(s.signupFails, s.signupFailsPrev)}</div>
          <div class="kpi ${d.accounts.length ? "warn" : "good"}"><span class="l">Comptes à traiter</span><span class="v">${d.accounts.length}</span>
            <span class="d"><span>${s.locked} verrouillé(s) · ${s.suspended} suspendu(s) · ${s.pending} en attente</span></span></div>
        </div>

        <section class="card sec-card"><div class="card-h"><h2>Sessions <small>${online.length} en ligne · ${sessions.length} sur la période</small></h2></div>
          ${sessions.length ? `<div class="sec-scroll"><table class="tbl sec-tbl"><thead><tr><th>Utilisateur</th><th>Appareil · système · navigateur</th><th>Début</th><th>Dernière activité</th><th>Durée</th><th>État</th><th><span class="sr">Actions</span></th></tr></thead><tbody>
            ${sessions.map((x) => `<tr><td><b>${esc(x.name)}</b><small>${esc(x.email)}${x.role ? " · " + esc(ROLE[x.role] || x.role) : ""}</small></td>
              <td>${esc(x.device)} · ${esc(x.os)} · ${esc(x.browser)}${x.ip ? `<small>IP ${esc(x.ip)}</small>` : ""}</td>
              <td class="mono">${esc(when(x.startedAt))}</td><td class="mono">${esc(ago(x.lastSeen))}</td><td class="mono">${esc(dur(x.durationMin))}</td>
              <td>${x.online ? `<span class="sec-dot on">En ligne</span>` : x.endedAt ? `<span class="sec-dot off">Terminée</span><small>${esc(x.endReason || "")}</small>` : `<span class="sec-dot idle">Inactive</span>`}</td>
              <td>${!x.endedAt ? `<button type="button" class="btn btn-quiet btn-sm" data-act="revoke" data-sid="${esc(x.sid)}" data-email="${esc(x.email)}">Révoquer</button>` : ""}</td></tr>`).join("")}
          </tbody></table></div>` : `<p class="sec-empty">Aucune session sur la période.</p>`}
        </section>

        <section class="card sec-card"><div class="card-h"><h2>Tentatives échouées <small>${ev.length} sur la période</small></h2>
            <span class="ind-seg" role="group" aria-label="Type de tentative">${[["", "Toutes"], ["login", "Connexion"], ["signup", "Inscription"]].map(([k, l]) => `<button type="button" data-k="${k}" aria-pressed="${k === kindF}">${l}</button>`).join("")}</span></div>
          ${ev.length ? `<div class="sec-scroll"><table class="tbl sec-tbl"><thead><tr><th>Date</th><th>Type</th><th>Identifiant saisi</th><th>Motif du refus</th><th>Appareil · navigateur</th><th>Compte</th></tr></thead><tbody>
            ${ev.map((e) => `<tr><td class="mono">${esc(when(e.at))}</td><td><span class="pill ${e.kind}">${e.kind === "signup" ? "Inscription" : "Connexion"}</span></td>
              <td><b>${esc(e.email || "—")}</b></td><td>${esc(e.reason)}</td>
              <td>${esc(e.device)} · ${esc(e.os)} · ${esc(e.browser)}${e.ip ? `<small>IP ${esc(e.ip)}</small>` : ""}</td>
              <td class="sec-acts">${e.account ? fixBtns(e.account) || `<span class="muted">Compte actif</span>` : `<span class="muted">Aucun compte</span>`}</td></tr>`).join("")}
          </tbody></table></div>` : `<p class="sec-empty">Aucune tentative échouée sur la période.</p>`}
        </section>

        <section class="card sec-card"><div class="card-h"><h2>Comptes à traiter <small>suspendus, en attente ou verrouillés</small></h2></div>
          ${d.accounts.length ? `<div class="sec-scroll"><table class="tbl sec-tbl"><thead><tr><th>Compte</th><th>Rôle</th><th>État</th><th>Actions</th></tr></thead><tbody>
            ${d.accounts.map((a) => `<tr><td><b>${esc(a.name)}</b><small>${esc(a.email)}</small></td><td>${esc(ROLE[a.role] || a.role)}</td>
              <td><span class="pill st-${esc(a.statut)}">${esc(ST[a.statut] || a.statut)}</span>${a.locked ? ` <span class="pill locked">Verrouillé</span>` : ""}</td>
              <td class="sec-acts">${fixBtns(a)}${a.statut === "actif" ? btn("suspend", "Suspendre", a) : ""}${btn("delete", "Supprimer définitivement", a, "btn-danger")}</td></tr>`).join("")}
          </tbody></table></div>` : `<p class="sec-empty">Aucun compte à traiter.</p>`}
        </section>`;

      body.querySelectorAll("[data-h]").forEach((b) => (b.onclick = () => { hours = +b.dataset.h; render(); }));
      body.querySelectorAll("[data-k]").forEach((b) => (b.onclick = () => { kindF = b.dataset.k; render(); }));
      const qi = body.querySelector("#secQ");
      qi.oninput = () => { q = qi.value; clearTimeout(qi._t); qi._t = setTimeout(async () => { await render(); const n = body.querySelector("#secQ"); n.focus(); n.setSelectionRange(n.value.length, n.value.length); }, 250); };
      body.querySelector("#secRef").onclick = render;
      body.querySelector("#secCsv").onclick = () => exportCsv(ev);
      body.querySelectorAll("[data-act]").forEach((b) => (b.onclick = async () => {
        const kind = b.dataset.act, target = { id: b.dataset.id, sid: b.dataset.sid, email: b.dataset.email };
        const label = { unlock: "Déverrouiller le compte", activate: "Activer le compte", suspend: "Suspendre le compte", delete: "Supprimer définitivement", revoke: "Révoquer la session" }[kind];
        const msg = kind === "delete" ? `Le compte ${esc(target.email)} et toutes ses données seront supprimés de la plateforme. Cette action est irréversible.`
          : kind === "revoke" ? `La personne connectée avec ${esc(target.email)} sera déconnectée immédiatement.`
          : kind === "suspend" ? `${esc(target.email)} ne pourra plus se connecter, et ses sessions ouvertes seront fermées.` : `Compte : ${esc(target.email)}.`;
        if (!(await confirmBox(label + " ?", msg, label, kind === "delete" || kind === "suspend" || kind === "revoke"))) return;
        b.disabled = true;
        const r = await act(SU, d.source, kind, target);
        if (!r.ok) { toast(r.err, "err"); b.disabled = false; return; }
        toast({ unlock: "Compte déverrouillé", activate: "Compte activé", suspend: "Compte suspendu", delete: "Compte supprimé définitivement", revoke: "Session révoquée" }[kind]);
        render();
      }));
    }
    function exportCsv(rows) {
      const cell = (c) => { let x = String(c ?? ""); if (/^[=+\-@\t\r]/.test(x)) x = "'" + x; return `"${x.replace(/"/g, '""')}"`; };
      const data = [["Date", "Type", "Identifiant saisi", "Motif", "Appareil", "Système", "Navigateur", "IP"],
        ...rows.map((e) => [e.at, e.kind === "signup" ? "Inscription" : "Connexion", e.email, e.reason, e.device, e.os, e.browser, e.ip || ""])];
      const a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob(["﻿" + data.map((r) => r.map(cell).join(";")).join("\r\n")], { type: "text/csv;charset=utf-8" }));
      a.download = `stepup-tentatives-${new Date().toISOString().slice(0, 10)}.csv`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    }
    await render();
    clearInterval(timer);
    timer = setInterval(() => { if (!document.hidden && !v.contains(document.activeElement)) render(); }, 30000); // actualisation auto
  }

  window.SecurityUI = { page };
})();
