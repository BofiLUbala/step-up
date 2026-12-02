/* ─────────────────────────────────────────────────────────────
   STEP-Up · Stages académiques, cotations et messagerie maître de stage
     Étudiant      : StageUI.studentPanel / codeField / printLetter
     Université    : StageUI.uniHome, uniCodes, uniCotations
     Entreprise    : StageUI.entInterns
     Les deux      : StageUI.threads (messagerie Université ↔ maître de stage)
   ───────────────────────────────────────────────────────────── */
(function () {
  const day = (s) => (s ? new Date((s.length === 10 ? s + "T12:00" : s)).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" }) : "—");
  const ST_TONE = { active: "ok", validated_and_locked: "info", revoked: "err", expired: "neutral" };
  const COT_TONE = { a_faire: "warn", brouillon: "neutral", transmitted_locked: "info", unlocked: "warn" };
  const MEN_TONE = (t) => (t >= 14 ? "ok" : t >= 10 ? "info" : "err");
  const lockIco = '<svg class="ico" viewBox="0 0 24 24"><rect x="5" y="11" width="14" height="10" rx="1"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>';
  const unlockIco = '<svg class="ico" viewBox="0 0 24 24"><rect x="5" y="11" width="14" height="10" rx="1"/><path d="M8 11V7a4 4 0 0 1 7.5-2"/></svg>';
  function csv(name, rows) {
    // Anti-injection de formules (Excel/LibreOffice) : une cellule commençant par = + - @ tab ou CR est préfixée d'une apostrophe.
    const csvCell = (c) => { let s = String(c ?? ""); if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; return s.replace(/"/g, '""'); };
    const s = rows.map((r) => r.map((c) => `"${csvCell(c)}"`).join(";")).join("\r\n");
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob(["﻿" + s], { type: "text/csv;charset=utf-8" })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  /* ═════ Lettre officielle (A4, impression / PDF) ═════ */
  function letterHTML(c, esc) {
    const s = c.student || {}, u = c.university || {}, L = c.letter;
    return `<article class="lsa">
      <header><div><b>${esc(u.name || "")}</b>${u.sigle ? `<span>${esc(u.sigle)}</span>` : ""}<small>${esc([u.address && u.address.avenue, u.address && u.address.numero, u.address && u.address.commune, u.city].filter(Boolean).join(", "))}</small></div>
        <div class="lsa-ref">Coordination des stages<br>Réf. ${esc(L.ref)}</div></header>
      <h1>Lettre d’autorisation de stage académique</h1>
      <p>Nous, Coordination des stages de ${esc(u.name || "l’établissement")}, certifions que <b>${esc(s.prenom || "")} ${esc((s.nom || "").toUpperCase())}</b>${s.suId ? ` (identifiant STEP-Up ${esc(s.suId)})` : ""}, étudiant(e) régulièrement inscrit(e) en <b>${esc(L.promotion || "—")}</b>, ${esc(L.faculte || s.filiere || "")}, est autorisé(e) à effectuer un <b>stage académique</b>${L.duree ? ` d’une durée de ${esc(L.duree)}` : ""}, du <b>${day(L.debut)}</b> au <b>${day(L.fin)}</b>, dans le cadre de la validation de son cursus.</p>
      ${L.objet ? `<p>Objet du stage : ${esc(L.objet)}.</p>` : ""}
      ${(c.companies || []).length ? `<p>Cette autorisation est valable <b>uniquement</b> auprès des structures d’accueil suivantes :</p><ol class="lsa-co">${c.companies.map((x) => `<li><b>${esc(x.name)}</b>${x.adresse || x.ville ? ` — ${esc(x.adresse || x.ville)}` : ""}</li>`).join("")}</ol>` : ""}
      <p>Encadreur académique : <b>${esc(L.encadreur)}</b>.</p>
      <div class="lsa-code"><span>Code d’autorisation</span><b>${esc(c.code)}</b><small>${(c.companies || []).length ? `Valable uniquement auprès des ${c.companies.length} structures ci-dessus` : "Valable pour 2 structures d’accueil au maximum"} · définitivement verrouillé dès qu’une structure valide le stage · vérifiable sur STEP-Up</small></div>
      <p>Le présent code vaut lettre officielle de stage académique. Nous remercions la structure d’accueil de bien vouloir encadrer l’étudiant(e) et de transmettre sa cotation de fin de stage à l’établissement par la plateforme STEP-Up.</p>
      <footer><div>Fait à ${esc(u.city || "Kinshasa")}, le ${day(c.created_at)}</div><div class="sig">Pour la Coordination de l’établissement<br><b>${esc(L.signataire)}</b><i>Signature et cachet</i></div></footer>
      <div class="lsa-foot">Document généré par la plateforme STEP-Up · ${esc(c.code)}</div></article>`;
  }
  function printLetter(ctx, id) {
    const c = ctx.SU.Stage.letterFor(id); if (!c) return ctx.toast("Lettre indisponible", "err");
    let root = document.getElementById("cvPrint"); if (!root) { root = document.createElement("div"); root.id = "cvPrint"; document.body.appendChild(root); }
    root.innerHTML = letterHTML(c, ctx.esc);
    const t = document.title; document.title = `Lettre de stage académique - ${c.code}`; document.body.classList.add("cv-printing");
    const done = () => { document.body.classList.remove("cv-printing"); document.title = t; removeEventListener("afterprint", done); };
    addEventListener("afterprint", done); setTimeout(() => print(), 80);
  }
  function showLetter(ctx, id) {
    const c = ctx.SU.Stage.letterFor(id); if (!c) return;
    const m = ctx.modal(`<div class="lsa-prev">${letterHTML(c, ctx.esc)}</div><div class="actions"><button type="button" class="btn btn-quiet" data-close>Fermer</button><button type="button" class="btn btn-primary" id="lp">${ctx.ic("dl")}Télécharger en PDF</button></div>`, { cls: "lsa-modal" });
    m.el.querySelector("#lp").onclick = () => printLetter(ctx, id);
  }

  /* ═════ ÉTUDIANT : panneau « Mon code de stage » + champ à vérification incrémentale ═════ */
  function studentPanel(ctx) {
    const { SU, esc, ic } = ctx, L = SU.Stage.mine();
    if (!L.length) return `<div class="scode empty-c">${ic("key")}<div><b>Stage académique</b><span>Pour postuler à une offre de stage académique, demandez votre code d’autorisation à la Coordination des stages de votre établissement. Il vaut lettre officielle de stage.</span></div></div>`;
    return L.map((c) => `<div class="scode st-${c.status}"><div class="scode-l">${c.status === "validated_and_locked" ? lockIco : ic("key")}<div><span>Code d’autorisation de stage académique · ${esc(c.university.sigle || c.university.name)}</span><b class="mono">${esc(c.code)}</b>
        <small>Du ${day(c.letter.debut)} au ${day(c.letter.fin)} · encadreur : ${esc(c.letter.encadreur)}</small></div></div>
      <div class="scode-r"><span class="tag tn-${ST_TONE[c.status]}">${SU.Stage.CODE_ST[c.status]}</span><div class="uses" title="Utilisations">${[...Array(c.max_uses)].map((_, i) => `<i class="${i < c.current_uses ? "on" : ""}"></i>`).join("")}<em>${c.current_uses}/${c.max_uses} entreprises</em></div>
        <div class="acts"><button type="button" class="btn btn-ghost btn-sm" data-letter="${c.id}">${ic("dl")}Lettre de stage (PDF)</button>${c.status === "active" ? `<button type="button" class="btn btn-quiet btn-sm" data-copy="${esc(c.code)}">Copier le code</button>` : ""}</div></div></div>`).join("");
  }
  function bindStudentPanel(root, ctx) {
    root.querySelectorAll("[data-letter]").forEach((b) => b.onclick = () => showLetter(ctx, b.dataset.letter));
    root.querySelectorAll("[data-copy]").forEach((b) => b.onclick = async () => { try { await navigator.clipboard.writeText(b.dataset.copy); ctx.toast("Code copié"); } catch (_) { ctx.toast(b.dataset.copy); } });
  }
  function codeField(el, ctx, offer) {
    const { SU, esc, ic } = ctx;
    const mine = SU.Stage.mine().filter((c) => c.status === "active");
    el.innerHTML = `<div class="field cf"><label for="scIn">Code d’autorisation de stage académique <span class="cb-req">*</span></label>
      <div class="cf-box"><input class="input mono" id="scIn" autocomplete="off" spellcheck="false" placeholder="SA-SIGLE-27XXXXXX-X" maxlength="24" aria-describedby="scSt"><span class="cf-ic" aria-hidden="true"></span></div>
      <span class="cf-st" id="scSt" role="status">Le code remis par votre établissement vaut lettre de stage : l’étape Coordination est validée automatiquement.</span>
      ${mine.length ? `<button type="button" class="lnk" id="scUse" style="font-size:12px;justify-self:start">Utiliser mon code ${esc(mine[0].code)}</button>` : ""}</div>`;
    const inp = el.querySelector("#scIn"), st = el.querySelector("#scSt"), box = el.querySelector(".cf"); let state = "empty";
    function check() {
      const pos = inp.selectionStart, before = inp.value; inp.value = before.toUpperCase().replace(/[^A-Z0-9-]/g, ""); inp.setSelectionRange(pos, pos);
      const v = SU.Stage.verify(inp.value, offer.entreprise_id); state = v.state;
      const partial = inp.value && /^S?A?-?/.test(inp.value) && v.state === "format" && inp.value.length < 18;
      box.className = "field cf " + (v.state === "ok" ? "ok" : !inp.value || partial ? "" : "bad");
      st.textContent = !inp.value ? "Le code remis par votre établissement vaut lettre de stage : l’étape Coordination est validée automatiquement." : partial ? "Saisie en cours…" : v.msg;
    }
    inp.addEventListener("input", check);
    const u = el.querySelector("#scUse"); if (u) u.onclick = () => { inp.value = mine[0].code; check(); };
    return { get: () => inp.value.trim(), ok: () => state === "ok", focus: () => inp.focus() };
  }

  /* ═════ UNIVERSITÉ · tableau de bord ═════ */
  function uniHome(v, q, ctx) {
    const { SU, esc, ic } = ctx, me = SU.current(), uni = SU.Ref.university(me.university_id) || {};
    const students = SU.Stage.students(), codes = SU.Stage.list(), rec = SU.Interns.received(), rect = SU.Interns.rectifications().filter((r) => r.status === "en_attente"), on = SU.Interns.ongoing();
    const toVal = rec.filter((x) => !(x.cotation.univ && x.cotation.univ.status === "validee"));
    v.innerHTML = `<div class="ph"><div><span class="eyebrow">Université / Institut · Coordination des stages</span><h1>${esc(uni.name || me.org)}</h1><p>${esc(uni.sigle || "")}${uni.city ? " · " + esc(uni.city) : ""} · codes d’autorisation, suivi des stages, cotations et échanges avec les maîtres de stage.</p></div>
      <a class="btn btn-primary" href="#/universite/codes">${ic("key")}Générer un code de stage</a></div>
      <div class="cards">${[["Étudiants rattachés", students.length, "users", "#/universite/codes"], ["Demandes d’autorisation à valider", SU.Requests.pendingCount(), "key", "#/universite/codes"], ["Cotations à valider", toVal.length, "check", "#/universite/cotations"], ["Rectifications en attente", rect.length, "pen", "#/universite/cotations?tab=rect"]]
        .map(([l, n, i, h]) => `<a class="card" href="${h}"><div class="ci">${ic(i)}</div><div class="n" data-count="${n}">0</div><div class="l">${l}</div></a>`).join("")}</div>
      <div class="two"><section class="card"><div class="card-h"><h2>Stages de vos étudiants</h2><a class="lnk" href="#/stages/messages">Messagerie maîtres de stage</a></div>
        ${on.length ? `<div class="mlist">${on.map((it) => `<a href="#/universite/cotations?id=${it.id}"><span class="av">${esc((it.student.prenom || "?")[0] + (it.student.nom || "")[0])}</span><div style="min-width:0"><b>${esc(it.student.name)}</b><small>${esc(it.entreprise.name)} · ${esc(it.intitule)}</small></div><span class="tag tn-${COT_TONE[it.cotation.status]}">${SU.Interns.COT_ST[it.cotation.status]}</span></a>`).join("")}</div>` : `<div class="empty">Aucun stage pour le moment.</div>`}</section>
        <section class="card"><div class="card-h"><h2>Derniers lots reçus</h2></div>${SU.Interns.batches().slice(0, 5).map((b) => `<div class="lot-row"><b>${esc(b.ref)}</b><span>${esc(b.entreprise)} · ${b.count} cotation${b.count > 1 ? "s" : ""}</span><time>${ctx.fmt(b.sent_at)}</time></div>`).join("") || `<div class="empty">Aucun lot reçu.</div>`}</section></div>`;
    v.querySelectorAll("[data-count]").forEach((el) => { const to = +el.dataset.count, t0 = performance.now(); const f = (t) => { const p = Math.min(1, (t - t0) / 900); el.textContent = Math.round(to * (1 - Math.pow(1 - p, 4))); if (p < 1) requestAnimationFrame(f); }; requestAnimationFrame(f); });
  }

  /* ═════ UNIVERSITÉ · codes d'autorisation ═════ */
  /* sélecteur d'entreprise disponible pour le stage académique (badges « Ouvert aux demandes » / « Offre active ») */
  function companyPicker(el, ctx, o) {
    const { SU } = ctx;
    return window.SURef.IncrementalSelect(el, Object.assign({ required: true, requiredMsg: "Choisissez une entreprise.", strictMsg: "Choisissez une entreprise dans la liste.", placeholder: "Rechercher une entreprise…",
      items: () => SU.Companies.available().filter((c) => !o.exclude || c.id !== o.exclude()).map((c) => ({ value: c.id, label: c.name, hint: [c.ville, c.capacity ? `${c.capacity} place${c.capacity > 1 ? "s" : ""}` : "", (c.fields || []).slice(0, 3).join(", ")].filter(Boolean).join(" · "), badge: c.badges.join(" · "), keys: c.ville })),
    }, o));
  }
  const RESP = { en_attente: ["En attente de réponse", "neutral"], validee: ["Stage validé", "ok"], declinee: ["Déclinée", "err"], cloturee: ["Clôturée (validé ailleurs)", "neutral"] };

  function uniCodes(v, q, ctx) {
    const { SU, esc, ic } = ctx, R = SU.Requests; let tab = q.get("tab") || "demandes";
    v.innerHTML = `<div class="ph"><div><span class="eyebrow">Département des stages</span><h1>Codes de stage académique</h1><p>Les étudiants demandent leur code en choisissant 2 entreprises. Vous validez : le code, limité à ces 2 entreprises, et la lettre officielle sont générés et envoyés en une seule opération. Le code est verrouillé dès que l’une des deux valide le stage.</p></div></div>
      <div class="jtabs" role="tablist" id="ut"></div><div id="ubox"></div>`;
    function tabs() { const n = R.pendingCount(); v.querySelector("#ut").innerHTML = [["demandes", "Demandes d’autorisation", n, true], ["codes", "Étudiants et codes", SU.Stage.list().length]].map(([k, l, c, hot]) => `<button type="button" role="tab" data-t="${k}" aria-selected="${tab === k}">${l}<em class="${hot && c && tab !== k ? "hot" : ""}">${c}</em></button>`).join(""); v.querySelectorAll("#ut [data-t]").forEach((b) => b.onclick = () => { tab = b.dataset.t; render(); }); }
    function render() { tabs(); const box = v.querySelector("#ubox"); if (tab === "demandes") requestsTab(box); else codesTab(box, q, ctx); }
    function requestsTab(box) {
      const L = R.forUniversity();
      const coLine = (c, i) => `<div class="rq-co ${c.available ? "" : "off"}"><span class="rk">${i}</span><div><b>${esc(c.name)}</b><small>${esc(c.ville || "")}${c.badges.map((b) => ` <em class="cb-badge ok">${esc(b)}</em>`).join("")}${c.available ? "" : ` <em class="cb-badge">Plus disponible</em>`}</small></div>${c.response ? `<span class="tag tn-${RESP[c.response][1]}">${RESP[c.response][0]}</span>` : ""}</div>`;
      box.innerHTML = L.length ? L.map((r, i) => `<article class="rq req st-${r.status}" style="animation-delay:${i * 40}ms"><div class="rq-h"><div><b>${esc(r.student.name)}</b><span>${esc(r.student.filiere || "—")} · ${esc((SU.Ref.level(r.student.niveau) || {}).label || "")}${r.student.suId ? " · " + esc(r.student.suId) : ""} · demande du ${ctx.fmtLong(r.created_at)}</span></div><span class="tag tn-${r.status === "approved" ? "ok" : r.status === "rejected" ? "err" : "warn"}">${esc(r.status_label)}</span></div>
          <div class="req-g"><div><span class="lbl2">Entreprises choisies</span>${coLine(r.company_1, 1)}${coLine(r.company_2, 2)}</div>
            <div><span class="lbl2">Période souhaitée</span><p class="per">du <b>${day(r.desired_period.debut)}</b> au <b>${day(r.desired_period.fin)}</b><br><small>Année académique ${esc(r.academic_year)}</small></p>${r.motivation ? `<span class="lbl2">Motivation</span><p class="per">${esc(r.motivation)}</p>` : ""}</div></div>
          ${r.status === "pending_department" ? `<div class="acts"><button type="button" class="btn btn-primary btn-sm" data-ok="${r.id}">${ic("key")}Valider &amp; générer le code</button><button type="button" class="btn btn-quiet btn-sm" data-no="${r.id}" style="color:var(--err)">Refuser</button></div>`
            : r.status === "approved" ? `<div class="acts"><span class="mono code-chip">${esc(r.generated_code)}</span><span class="muted" style="font-size:13px">Validée par ${esc(r.validated_by || "")} le ${ctx.fmtLong(r.validated_at)}</span><button type="button" class="btn btn-ghost btn-sm" data-letter="${r.code_id}">${ic("dl")}Lettre</button></div>`
            : `<p class="muted" style="font-size:13px;margin:0">Refusée le ${ctx.fmtLong(r.validated_at)} · ${esc(r.rejection_reason)}</p>`}</article>`).join("") : `<div class="empty">${ic("inbox")}<div>Aucune demande d’autorisation de stage pour le moment.</div></div>`;
      box.querySelectorAll("[data-letter]").forEach((b) => b.onclick = () => showLetter(ctx, b.dataset.letter));
      box.querySelectorAll("[data-no]").forEach((b) => b.onclick = () => {
        const m = ctx.modal(`<h3>Refuser la demande ?</h3><p>L’étudiant est prévenu par e-mail et pourra déposer une nouvelle demande.</p><div class="field" style="margin-top:12px"><label for="rjM">Motif <span class="cb-req">*</span></label><textarea class="input" id="rjM" rows="3" style="min-height:70px"></textarea>
          <div class="presets">${["Inscription non à jour pour l’année académique.", "Période incompatible avec le calendrier académique.", "Entreprises sans lien avec la filière : proposez d’autres structures."].map((p) => `<button type="button" data-p="${esc(p)}">${esc(p)}</button>`).join("")}</div></div><div id="rjE"></div>
          <div class="actions"><button type="button" class="btn btn-quiet" data-close>Annuler</button><button type="button" class="btn btn-danger" id="rjOk">Refuser</button></div>`);
        m.el.querySelectorAll("[data-p]").forEach((p) => p.onclick = () => (m.el.querySelector("#rjM").value = p.dataset.p));
        m.el.querySelector("#rjOk").onclick = () => { const r = R.reject(b.dataset.no, m.el.querySelector("#rjM").value); if (!r.ok) { m.el.querySelector("#rjE").innerHTML = `<div class="alert err" style="margin-top:10px">${esc(r.err)}</div>`; return; } m.close(); ctx.toast("Demande refusée · étudiant prévenu"); ctx.refreshChrome(); render(); };
      });
      box.querySelectorAll("[data-ok]").forEach((b) => b.onclick = () => approve(R.forUniversity().find((x) => x.id === b.dataset.ok)));
    }
    function approve(r) {
      const months = Math.max(1, Math.round((new Date(r.desired_period.fin) - new Date(r.desired_period.debut)) / (30.4 * 864e5)));
      const d = ctx.drawer("Valider & générer le code", `<div class="offer-mini"><b>${esc(r.student.name)}</b><span>${esc(r.student.filiere || "")} · ${esc(r.company_1.name)} / ${esc(r.company_2.name)}</span></div>
        <div class="grid2"><div class="field"><label for="aD">Début du stage</label><input class="input" type="date" id="aD" value="${r.desired_period.debut}"></div><div class="field"><label for="aF">Fin du stage</label><input class="input" type="date" id="aF" value="${r.desired_period.fin}"></div></div>
        <div class="grid2"><div class="field"><label for="aDu">Durée (texte de la lettre)</label><input class="input" id="aDu" value="${months} mois"></div><div class="field"><label for="aP">Promotion</label><input class="input" id="aP" value="${esc((SU.Ref.level(r.student.niveau) || {}).label || "")}"></div></div>
        <div class="field"><label for="aFa">Faculté / département</label><input class="input" id="aFa" value="${esc(r.student.filiere ? "Filière " + r.student.filiere : "")}"></div>
        <div class="field"><label for="aE">Encadreur académique <span class="cb-req">*</span></label><input class="input" id="aE" placeholder="Ex. Prof. Kabasele"></div>
        <div class="field"><label for="aO">Objet du stage <span style="color:var(--smoke)">(facultatif)</span></label><input class="input" id="aO"></div>
        <div class="alert info">${ic("key")}<span>En une seule opération : code unique valable <b>uniquement</b> chez ${esc(r.company_1.name)} et ${esc(r.company_2.name)}, lettre officielle générée avec le code et les 2 entreprises, e-mail à l’étudiant et téléchargement débloqué sur son tableau de bord. Les 2 entreprises sont informées.</span></div><div id="aErr"></div>`,
        `<button type="button" class="btn btn-quiet" data-close>Annuler</button><button type="button" class="btn btn-primary" id="aOk">${ic("check")}Valider &amp; générer</button>`);
      const el = d.el, g = (x) => el.querySelector(x).value;
      el.querySelector("#aOk").onclick = () => {
        const res = R.approve(r.id, { debut: g("#aD"), fin: g("#aF"), duree: g("#aDu"), promotion: g("#aP"), faculte: g("#aFa"), encadreur: g("#aE"), objet: g("#aO") });
        if (!res.ok) { el.querySelector("#aErr").innerHTML = `<div class="alert err">${esc(res.err)}</div>`; return; }
        d.close(); ctx.toast(`Code ${res.code.code} généré · lettre envoyée à l’étudiant`); ctx.refreshChrome(); render(); setTimeout(() => showLetter(ctx, res.code.id), 400);
      };
    }
    render();
  }
  function codesTab(v, q, ctx) {
    const { SU, esc, ic } = ctx; let qs = "";
    v.innerHTML = `<div class="jtools"><div class="search">${ic("search")}<input class="input" id="uq" placeholder="Étudiant, filière, code"></div><span class="hint" id="uh"></span></div>
      <div class="tbl-wrap"><table class="tbl"><thead><tr><th>Étudiant</th><th>Filière</th><th>Code</th><th>Utilisations</th><th>Statut</th><th></th></tr></thead><tbody id="ub"></tbody></table></div>`;
    v.querySelector("#uq").oninput = (e) => { qs = e.target.value.toLowerCase(); draw(); };
    function draw() {
      const S = SU.Stage.students().filter((s) => !qs || [s.name, s.filiere, ...s.codes.map((c) => c.code)].join(" ").toLowerCase().includes(qs));
      v.querySelector("#uh").textContent = `${S.length} étudiant${S.length > 1 ? "s" : ""} rattaché${S.length > 1 ? "s" : ""}`;
      v.querySelector("#ub").innerHTML = S.length ? S.map((s, i) => {
        const c = s.codes.find((x) => x.status === "active") || s.codes[0];
        return `<tr style="animation-delay:${i * 30}ms"><td><b style="font-weight:400">${esc(s.name)}</b><span class="t2">${esc(s.email)}${s.suId ? " · " + esc(s.suId) : ""}</span></td><td>${esc(s.filiere || "—")}<span class="t2">${esc((SU.Ref.level(s.niveau) || {}).label || "")}</span></td>
          <td>${c ? `<span class="mono">${esc(c.code)}</span><span class="t2">du ${day(c.letter.debut)} au ${day(c.letter.fin)}</span>` : `<span class="muted">Aucun code</span>`}</td>
          <td>${c ? `<div class="uses">${[...Array(c.max_uses)].map((_, k) => `<i class="${k < c.current_uses ? "on" : ""}"></i>`).join("")}<em>${c.current_uses}/${c.max_uses}</em></div>${c.uses_detail.length ? `<span class="t2">${c.uses_detail.map((x) => esc(x.entreprise) + " (" + esc(x.statut) + ")").join(" · ")}</span>` : ""}` : "—"}</td>
          <td>${c ? `<span class="tag tn-${ST_TONE[c.status]}">${SU.Stage.CODE_ST[c.status]}</span>` : ""}</td>
          <td style="white-space:nowrap">${c ? `<button type="button" class="btn btn-quiet btn-sm" data-letter="${c.id}">Lettre</button>` : ""}${c && c.status === "active" ? `<button type="button" class="btn btn-quiet btn-sm" data-rev="${c.id}" style="color:var(--err)">Révoquer</button>` : `<button type="button" class="btn btn-primary btn-sm" data-gen="${s.id}">${c ? "Nouveau code" : "Générer"}</button>`}</td></tr>`;
      }).join("") : `<tr><td colspan="6"><div class="empty">Aucun étudiant de votre établissement n’est inscrit sur STEP-Up.</div></td></tr>`;
      v.querySelectorAll("[data-letter]").forEach((b) => b.onclick = () => showLetter(ctx, b.dataset.letter));
      v.querySelectorAll("[data-gen]").forEach((b) => b.onclick = () => gen(SU.Stage.students().find((s) => s.id === b.dataset.gen)));
      v.querySelectorAll("[data-rev]").forEach((b) => b.onclick = () => {
        const m = ctx.modal(`<h3>Révoquer ce code ?</h3><p>Il ne pourra plus être utilisé pour postuler. Les candidatures déjà envoyées restent en cours. L’étudiant est prévenu.</p><div class="field" style="margin-top:12px"><label for="rvM">Motif <span class="cb-req">*</span></label><textarea class="input" id="rvM" rows="3" style="min-height:70px"></textarea></div><div id="rvE"></div>
          <div class="actions"><button type="button" class="btn btn-quiet" data-close>Annuler</button><button type="button" class="btn btn-danger" id="rvOk">Révoquer</button></div>`);
        m.el.querySelector("#rvOk").onclick = () => { const r = SU.Stage.revoke(b.dataset.rev, m.el.querySelector("#rvM").value); if (!r.ok) { m.el.querySelector("#rvE").innerHTML = `<div class="alert err" style="margin-top:10px">${esc(r.err)}</div>`; return; } m.close(); ctx.toast("Code révoqué · étudiant prévenu"); draw(); };
      });
    }
    function gen(s) {
      const start = new Date(Date.now() + 14 * 864e5).toISOString().slice(0, 10), end = new Date(Date.now() + 75 * 864e5).toISOString().slice(0, 10);
      const d = ctx.drawer("Générer un code de stage académique", `<div class="offer-mini"><b>${esc(s.name)}</b><span>${esc(s.email)} · ${esc(s.filiere || "")}</span></div>
        <div class="grid2"><div class="field"><label for="gD">Début du stage <span class="cb-req">*</span></label><input class="input" type="date" id="gD" value="${start}"></div><div class="field"><label for="gF">Fin du stage <span class="cb-req">*</span></label><input class="input" type="date" id="gF" value="${end}"></div></div>
        <div class="grid2"><div class="field"><label for="gDu">Durée (texte de la lettre)</label><input class="input" id="gDu" value="deux mois"></div><div class="field"><label for="gP">Promotion</label><input class="input" id="gP" placeholder="Ex. L3 Gestion financière"></div></div>
        <div class="field"><label for="gFa">Faculté / département</label><input class="input" id="gFa" value="${esc(s.filiere ? "Filière " + s.filiere : "")}"></div>
        <div class="field"><label for="gE">Encadreur académique <span class="cb-req">*</span></label><input class="input" id="gE" placeholder="Ex. Prof. Kabasele"></div>
        <div class="field"><label for="gO">Objet du stage <span style="color:var(--smoke)">(facultatif)</span></label><input class="input" id="gO"></div>
        <div class="grid2"><div id="gC1"></div><div id="gC2"></div></div>
        <div class="alert info">${ic("key")}<span>Le code n’est valable qu’auprès des 2 entreprises choisies. Il est envoyé par e-mail à l’étudiant avec la lettre officielle et expire à la fin du stage.</span></div><div id="gErr"></div>`,
        `<button type="button" class="btn btn-quiet" data-close>Annuler</button><button type="button" class="btn btn-primary" id="gOk">${ic("send")}Générer et envoyer</button>`);
      const el = d.el, g = (x) => el.querySelector(x).value;
      const p1 = companyPicker(el.querySelector("#gC1"), ctx, { label: "Entreprise n° 1", exclude: () => p2 && p2.get() });
      const p2 = companyPicker(el.querySelector("#gC2"), ctx, { label: "Entreprise n° 2", exclude: () => p1.get() });
      el.querySelector("#gOk").onclick = () => {
        if (p1.validate() || p2.validate()) return;
        const r = SU.Stage.generate(s.id, { debut: g("#gD"), fin: g("#gF"), duree: g("#gDu"), promotion: g("#gP"), faculte: g("#gFa"), encadreur: g("#gE"), objet: g("#gO"), companies: [p1.get(), p2.get()] });
        if (!r.ok) { el.querySelector("#gErr").innerHTML = `<div class="alert err">${esc(r.err)}</div>`; return; }
        d.close(); draw(); ctx.toast("Code généré · envoyé par e-mail à l’étudiant"); setTimeout(() => showLetter(ctx, r.code.id), 400);
      };
    }
    draw();
  }

  /* ═════ UNIVERSITÉ · réception par lot, validation groupée, rectifications ═════ */
  function uniCotations(v, q, ctx) {
    const { SU, esc, ic } = ctx, I = SU.Interns;
    let tab = q.get("tab") || "recues", f = { q: "", ent: "", lot: "", st: "" }; const sel = new Set();
    v.innerHTML = `<div class="ph"><div><span class="eyebrow">Coordination de l’établissement</span><h1>Cotations de stage reçues</h1><p>Les cotations arrivent par lots depuis les entreprises. Une cotation transmise est verrouillée : toute correction passe par une demande de rectification.</p></div></div>
      <div class="jtabs" role="tablist" id="ct"></div><div id="cb"></div>`;
    function tabs() {
      const rec = I.received(), rq = I.rectifications().filter((r) => r.status === "en_attente").length, toVal = rec.filter((x) => !(x.cotation.univ && x.cotation.univ.status === "validee")).length;
      v.querySelector("#ct").innerHTML = [["recues", "Cotations", toVal], ["lots", "Lots reçus", I.batches().length], ["rect", "Rectifications", rq]].map(([k, l, n]) => `<button type="button" role="tab" data-t="${k}" aria-selected="${tab === k}">${l}<em class="${k !== "lots" && n && tab !== k ? "hot" : ""}">${n}</em></button>`).join("");
      v.querySelectorAll("#ct [data-t]").forEach((b) => b.onclick = () => { tab = b.dataset.t; draw(); });
    }
    function draw() {
      tabs(); const box = v.querySelector("#cb");
      if (tab === "recues") {
        const all = I.received(), ents = [...new Set(all.map((x) => x.entreprise.name))], lots = [...new Set(all.map((x) => x.batch && x.batch.ref).filter(Boolean))];
        const L = all.filter((x) => (!f.q || [x.student.name, x.entreprise.name, x.intitule].join(" ").toLowerCase().includes(f.q)) && (!f.ent || x.entreprise.name === f.ent) && (!f.lot || (x.batch && x.batch.ref) === f.lot)
          && (!f.st || (f.st === "valider" ? !(x.cotation.univ && x.cotation.univ.status === "validee") && x.cotation.status === "transmitted_locked" : f.st === "validee" ? x.cotation.univ && x.cotation.univ.status === "validee" : x.cotation.status === "unlocked")));
        [...sel].forEach((id) => { if (!L.some((x) => x.id === id)) sel.delete(id); });
        box.innerHTML = `<div class="jtools"><div class="search">${ic("search")}<input class="input" id="fq" placeholder="Étudiant, entreprise, stage" value="${esc(f.q)}"></div>
            <select class="input" id="fe"><option value="">Toutes les entreprises</option>${ents.map((e) => `<option ${f.ent === e ? "selected" : ""}>${esc(e)}</option>`).join("")}</select>
            <select class="input" id="fl"><option value="">Tous les lots</option>${lots.map((e) => `<option ${f.lot === e ? "selected" : ""}>${esc(e)}</option>`).join("")}</select>
            <select class="input" id="fs"><option value="">Tous les statuts</option><option value="valider" ${f.st === "valider" ? "selected" : ""}>À valider</option><option value="validee" ${f.st === "validee" ? "selected" : ""}>Validées</option><option value="unlocked" ${f.st === "unlocked" ? "selected" : ""}>En rectification</option></select>
            <button type="button" class="btn btn-ghost btn-sm" id="exp">${ic("dl")}Exporter CSV</button></div>
          ${sel.size ? `<div class="bulk"><span>${sel.size} sélectionnée${sel.size > 1 ? "s" : ""}</span><span style="flex:1"></span><button type="button" class="btn btn-primary" id="bv">${ic("check")}Valider académiquement</button><button type="button" class="btn btn-quiet" id="bx">Désélectionner</button></div>` : ""}
          <div class="tbl-wrap"><table class="tbl"><thead><tr><th style="width:40px"><label class="check"><input type="checkbox" id="all" aria-label="Tout sélectionner"></label></th><th>Étudiant</th><th>Entreprise · stage</th><th>Lot</th><th>Note /20</th><th>Mention</th><th>Statut</th><th></th></tr></thead>
          <tbody>${L.length ? L.map((x, i) => { const c = x.cotation, val = c.univ && c.univ.status === "validee"; return `<tr style="animation-delay:${i * 30}ms" class="${sel.has(x.id) ? "sel" : ""}">
            <td><label class="check"><input type="checkbox" data-sel="${x.id}" ${sel.has(x.id) ? "checked" : ""} ${val || c.status !== "transmitted_locked" ? "disabled" : ""}></label></td>
            <td><b style="font-weight:400">${esc(x.student.name)}</b><span class="t2">${esc(x.student.filiere || "")}</span></td><td>${esc(x.entreprise.name)}<span class="t2">${esc(x.intitule)} · ${day(x.debut)} → ${day(x.fin)}</span></td>
            <td class="mono">${esc(x.batch ? x.batch.ref : "—")}</td><td><b class="note">${c.total}</b>${c.version > 1 ? `<span class="t2">v${c.version} (rectifiée)</span>` : ""}</td><td><span class="tag tn-${MEN_TONE(c.total)}">${esc(c.mention)}</span></td>
            <td>${c.status === "unlocked" ? `<span class="tag tn-warn">${unlockIco}En rectification</span>` : val ? `<span class="tag tn-ok">${lockIco}Validée</span>` : `<span class="tag tn-info">${lockIco}À valider</span>`}${x.pending_rect ? `<span class="t2" style="color:var(--warn)">Demande de rectification</span>` : ""}</td>
            <td><button type="button" class="btn btn-quiet btn-sm" data-open="${x.id}">Détail</button></td></tr>`; }).join("") : `<tr><td colspan="8"><div class="empty">${ic("inbox")}<div>Aucune cotation ne correspond.</div></div></td></tr>`}</tbody></table></div>`;
        const rd = () => draw();
        box.querySelector("#fq").oninput = (e) => { f.q = e.target.value.toLowerCase(); const p = e.target.selectionStart; rd(); const n = v.querySelector("#fq"); n.focus(); n.setSelectionRange(p, p); };
        box.querySelector("#fe").onchange = (e) => { f.ent = e.target.value; rd(); }; box.querySelector("#fl").onchange = (e) => { f.lot = e.target.value; rd(); }; box.querySelector("#fs").onchange = (e) => { f.st = e.target.value; rd(); };
        const selectable = L.filter((x) => x.cotation.status === "transmitted_locked" && !(x.cotation.univ && x.cotation.univ.status === "validee"));
        box.querySelector("#all").checked = selectable.length > 0 && selectable.every((x) => sel.has(x.id));
        box.querySelector("#all").onchange = (e) => { selectable.forEach((x) => (e.target.checked ? sel.add(x.id) : sel.delete(x.id))); rd(); };
        box.querySelectorAll("[data-sel]").forEach((c) => c.onchange = () => { c.checked ? sel.add(c.dataset.sel) : sel.delete(c.dataset.sel); rd(); });
        const bv = box.querySelector("#bv"); if (bv) bv.onclick = async () => { if (!(await ctx.confirmBox(`Valider ${sel.size} cotation${sel.size > 1 ? "s" : ""} ?`, "La validation académique est enregistrée dans le journal et chaque étudiant est prévenu.", "Valider"))) return; const r = I.validate([...sel]); sel.clear(); ctx.toast(`${r.n} cotation${r.n > 1 ? "s" : ""} validée${r.n > 1 ? "s" : ""}`); ctx.refreshChrome(); rd(); };
        const bx = box.querySelector("#bx"); if (bx) bx.onclick = () => { sel.clear(); rd(); };
        box.querySelector("#exp").onclick = () => { csv("stepup-cotations.csv", [["Étudiant", "Filière", "Entreprise", "Stage", "Début", "Fin", "Lot", "Savoir-être /8", "Compétences /8", "Initiative /4", "Total /20", "Mention", "Recommandation RH", "Version", "Statut", "Validée le"], ...L.map((x) => { const c = x.cotation; return [x.student.name, x.student.filiere, x.entreprise.name, x.intitule, x.debut, x.fin, x.batch ? x.batch.ref : "", c.scores.savoir_etre, c.scores.competences, c.scores.initiative, c.total, c.mention, I.RECO[c.recommandation] || "", c.version, c.univ && c.univ.status === "validee" ? "Validée" : c.status === "unlocked" ? "En rectification" : "À valider", c.univ && c.univ.validated_at ? c.univ.validated_at : ""]; })]); ctx.toast(`${L.length} ligne${L.length > 1 ? "s" : ""} exportée${L.length > 1 ? "s" : ""}`); };
        box.querySelectorAll("[data-open]").forEach((b) => b.onclick = () => detail(b.dataset.open));
      } else if (tab === "lots") {
        const B = I.batches(), R = I.received();
        box.innerHTML = B.length ? `<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Lot</th><th>Entreprise</th><th>Envoyé</th><th>Cotations</th><th>Validées</th><th></th></tr></thead><tbody>${B.map((b) => { const its = R.filter((x) => b.internship_ids.includes(x.id)), nv = its.filter((x) => x.cotation.univ && x.cotation.univ.status === "validee").length; return `<tr><td class="mono">${esc(b.ref)}</td><td>${esc(b.entreprise)}<span class="t2">par ${esc(b.sent_by)}</span></td><td class="muted">${ctx.fmtLong(b.sent_at)}</td><td>${b.count}</td><td>${nv}/${its.length}</td>
          <td style="white-space:nowrap"><button type="button" class="btn btn-quiet btn-sm" data-flot="${esc(b.ref)}">Voir</button>${nv < its.length ? `<button type="button" class="btn btn-primary btn-sm" data-vlot="${b.id}">Valider le lot</button>` : ""}</td></tr>`; }).join("")}</tbody></table></div>` : `<div class="empty">Aucun lot reçu.</div>`;
        box.querySelectorAll("[data-flot]").forEach((b) => b.onclick = () => { f.lot = b.dataset.flot; tab = "recues"; draw(); });
        box.querySelectorAll("[data-vlot]").forEach((b) => b.onclick = async () => { const lot = B.find((x) => x.id === b.dataset.vlot); if (!(await ctx.confirmBox(`Valider le lot ${lot.ref} ?`, "Toutes les cotations verrouillées du lot sont validées académiquement.", "Valider le lot"))) return; const r = I.validate(lot.internship_ids); ctx.toast(`${r.n} cotation${r.n > 1 ? "s" : ""} validée${r.n > 1 ? "s" : ""}${r.skipped ? ` · ${r.skipped} ignorée(s)` : ""}`); ctx.refreshChrome(); draw(); });
      } else {
        const RQ = I.rectifications();
        box.innerHTML = RQ.length ? RQ.map((r) => { const it = r.internship, ST = { en_attente: ["En attente", "warn"], approuvee: ["Approuvée · déverrouillée", "info"], refusee: ["Refusée", "err"], appliquee: ["Appliquée · reverrouillée", "ok"], expiree: ["Expirée · reverrouillée", "neutral"] }[r.status];
          return `<article class="rq"><div class="rq-h"><div><b>${esc(it.student.name)}</b><span>${esc(it.entreprise.name)} · ${esc(it.intitule)} · demandée par ${esc(r.requested_by)} le ${ctx.fmtLong(r.at)}</span></div><span class="tag tn-${ST[1]}">${ST[0]}</span></div>
            <div class="rq-cmp"><div><span>Note transmise</span><b>${r.current.total}/20</b><small>${I.CRIT.map((c) => `${c.label.split(" /")[0]} ${r.current.scores[c.id]}`).join(" · ")}</small></div><i>→</i><div class="new"><span>Note proposée</span><b>${r.proposed.total}/20</b><small>${esc(r.proposed.mention)} · ${I.CRIT.map((c) => `${c.label.split(" /")[0]} ${r.proposed.scores[c.id]}`).join(" · ")}</small></div></div>
            <p><b style="font-weight:400">${esc(I.RECT_MOTIFS[r.motif])}</b> — ${esc(r.justification)}</p>
            ${r.status === "en_attente" ? `<div class="acts"><select class="input" data-h="${r.id}" style="width:auto;height:36px" aria-label="Durée du déverrouillage"><option value="24">Déverrouiller 24 h</option><option value="48" selected>Déverrouiller 48 h</option><option value="72">Déverrouiller 72 h</option></select><button type="button" class="btn btn-primary btn-sm" data-ok="${r.id}">${unlockIco}Approuver</button><button type="button" class="btn btn-danger btn-sm" data-no="${r.id}">Refuser</button></div>`
              : `<p class="muted" style="font-size:13px">${r.decided_by ? `Décision de ${esc(r.decided_by)} le ${ctx.fmtLong(r.decided_at)}${r.decision_note ? " · " + esc(r.decision_note) : ""}` : ""}${r.unlock_until && r.status === "approuvee" ? ` · déverrouillée jusqu’au ${ctx.fmtLong(r.unlock_until)}` : ""}</p>`}</article>`; }).join("") : `<div class="empty">${ic("check")}<div>Aucune demande de rectification.</div></div>`;
        box.querySelectorAll("[data-ok]").forEach((b) => b.onclick = async () => { const h = +box.querySelector(`[data-h="${b.dataset.ok}"]`).value; if (!(await ctx.confirmBox("Approuver la rectification ?", `La cotation est déverrouillée ${h} h pour le maître de stage. Elle sera reverrouillée automatiquement à la retransmission ou à l’expiration du délai. Toutes les étapes sont journalisées.`, "Approuver"))) return; const r = I.decideRectification(b.dataset.ok, true, "", h); ctx.toast(r.ok ? "Approuvée · cotation déverrouillée temporairement" : r.err, r.ok ? "" : "err"); ctx.refreshChrome(); draw(); });
        box.querySelectorAll("[data-no]").forEach((b) => b.onclick = () => { const m = ctx.modal(`<h3>Refuser la rectification ?</h3><p>La cotation reste verrouillée. Le maître de stage reçoit votre motif.</p><div class="field" style="margin-top:12px"><label for="nm">Motif <span class="cb-req">*</span></label><textarea class="input" id="nm" rows="3" style="min-height:70px"></textarea></div><div id="ne"></div><div class="actions"><button type="button" class="btn btn-quiet" data-close>Annuler</button><button type="button" class="btn btn-danger" id="nok">Refuser</button></div>`);
          m.el.querySelector("#nok").onclick = () => { const r = I.decideRectification(b.dataset.no, false, m.el.querySelector("#nm").value); if (!r.ok) { m.el.querySelector("#ne").innerHTML = `<div class="alert err" style="margin-top:10px">${esc(r.err)}</div>`; return; } m.close(); ctx.toast("Rectification refusée"); ctx.refreshChrome(); draw(); }; });
      }
    }
    function detail(id) {
      const x = I.received().concat(I.ongoing()).find((y) => y.id === id); if (!x) return;
      ctx.drawer(`Cotation · ${esc(x.student.name)}`, cotationSummary(x, ctx) + auditTrail(x, ctx), `<a class="btn btn-quiet" href="#/stages/messages">${ic("mail")}Écrire au maître de stage</a><button type="button" class="btn btn-primary" data-close>Fermer</button>`).el.classList.add("wide");
    }
    draw();
    if (q.get("id")) detail(q.get("id"));
  }
  function cotationSummary(x, ctx) {
    const { esc, SU } = ctx, I = SU.Interns, c = x.cotation;
    if (c.total == null) return `<div class="empty">Cotation pas encore saisie par le maître de stage.</div>`;
    return `<div class="offer-mini"><b>${esc(x.intitule)}</b><span>${esc(x.entreprise.name)} · ${day(x.debut)} → ${day(x.fin)} · maître de stage : ${esc(x.maitre.nom)}</span></div>
      <div class="cot-big"><div><span>Note</span><b>${c.total}<small>/20</small></b></div><div><span>Mention</span><b class="men">${esc(c.mention)}</b></div><div><span>Recommandation RH</span><b class="men">${esc(I.RECO[c.recommandation] || "—")}</b></div></div>
      <div class="cbar">${I.CRIT.map((k) => `<div><span>${esc(k.label)}</span><div class="bar2"><i style="width:${((c.scores[k.id] || 0) / k.max) * 100}%"></i></div><b>${c.scores[k.id] ?? "—"}/${k.max}</b></div>`).join("")}</div>
      <div class="fv"><section><h5>Appréciations</h5><dl><div><dt>Points forts</dt><dd>${esc(c.appreciations.points_forts) || "—"}</dd></div><div><dt>Axes d’amélioration</dt><dd>${esc(c.appreciations.axes) || "—"}</dd></div></dl><p style="margin:10px 0 0">${esc(c.appreciations.commentaire)}</p></section></div>`;
  }
  function auditTrail(x, ctx) {
    const { esc } = ctx;
    return x.audit.length ? `<div class="blk" style="margin-top:16px"><h5>Journal d’audit de la cotation</h5><ol class="tline">${x.audit.map((a) => `<li class="r-${a.role}"><b>${esc(a.action)}</b><span>${esc(a.actor)} · ${ctx.fmtLong(a.at)}</span>${a.before && a.after && a.before.total != null && a.after.total != null && a.before.total !== a.after.total ? `<p>${a.before.total}/20 → ${a.after.total}/20</p>` : ""}${a.motif ? `<p>${esc(a.motif)}</p>` : ""}</li>`).join("")}</ol></div>` : "";
  }

  /* ═════ ENTREPRISE · stagiaires, cotation /20, envoi par lot, rectification ═════ */
  function entInterns(v, q, ctx) {
    const { SU, esc, ic } = ctx, I = SU.Interns; const sel = new Set();
    v.innerHTML = `<div class="ph"><div><span class="eyebrow">Maître de stage</span><h1>Stagiaires et cotations</h1><p>Évaluez chaque stagiaire sur 20 (savoir-être /8, compétences /8, initiative /4), puis envoyez les cotations par lot à leur établissement. Une cotation transmise est verrouillée.</p></div><a class="btn btn-ghost" href="#/stages/messages">${ic("mail")}Messagerie établissements</a></div><div id="eauth"></div><div id="eb"></div>`;
    function draw() {
      companyAuthorizations(v.querySelector("#eauth"), ctx, draw);
      const L = I.mine();
      [...sel].forEach((id) => { const x = L.find((y) => y.id === id); if (!x || x.cotation.status !== "brouillon") sel.delete(id); });
      v.querySelector("#eb").innerHTML = `${sel.size ? `<div class="bulk"><span>${sel.size} cotation${sel.size > 1 ? "s" : ""} prête${sel.size > 1 ? "s" : ""}</span><span style="flex:1"></span><button type="button" class="btn btn-primary" id="send">${ic("send")}Envoyer le lot à l’établissement</button><button type="button" class="btn btn-quiet" id="clr">Désélectionner</button></div>` : ""}
        <div class="tbl-wrap"><table class="tbl"><thead><tr><th style="width:40px"></th><th>Stagiaire</th><th>Établissement</th><th>Stage</th><th>Cotation</th><th>Statut</th><th></th></tr></thead><tbody>${L.length ? L.map((x, i) => { const c = x.cotation, pr = x.pending_rect, ap = x.rectifications.find((r) => r.status === "approuvee"); return `<tr style="animation-delay:${i * 30}ms" class="${sel.has(x.id) ? "sel" : ""}">
          <td><label class="check"><input type="checkbox" data-sel="${x.id}" ${sel.has(x.id) ? "checked" : ""} ${c.status !== "brouillon" ? "disabled" : ""} aria-label="Ajouter au lot"></label></td>
          <td><b style="font-weight:400">${esc(x.student.name)}</b><span class="t2">${esc(x.student.filiere || "")}</span></td><td>${esc(x.university.sigle || x.university.name || "—")}</td>
          <td>${esc(x.intitule)}<span class="t2">${day(x.debut)} → ${day(x.fin)} · ${esc(SU.Jobs.CONTRATS[x.type] || "")}</span></td>
          <td>${c.total != null ? `<b class="note">${c.total}</b>/20<span class="t2">${esc(c.mention)}</span>` : `<span class="muted">—</span>`}</td>
          <td><span class="tag tn-${COT_TONE[c.status]}">${c.status === "transmitted_locked" ? lockIco : c.status === "unlocked" ? unlockIco : ""}${I.COT_ST[c.status]}</span>${pr ? `<span class="t2" style="color:var(--warn)">Rectification demandée</span>` : ""}${c.status === "unlocked" && c.unlock_until ? `<span class="t2" style="color:var(--warn)">jusqu’au ${ctx.fmtLong(c.unlock_until)}</span>` : ""}${c.univ && c.univ.status === "validee" ? `<span class="t2" style="color:var(--ok)">Validée par l’établissement</span>` : ""}${x.batch ? `<span class="t2">${esc(x.batch.ref)}</span>` : ""}</td>
          <td style="white-space:nowrap">${c.status === "transmitted_locked" ? `<button type="button" class="btn btn-quiet btn-sm" data-view="${x.id}">Voir</button>${!pr && !ap ? `<button type="button" class="btn btn-ghost btn-sm" data-rect="${x.id}">Demander une rectification</button>` : ""}` : `<button type="button" class="btn ${c.status === "a_faire" || c.status === "unlocked" ? "btn-primary" : "btn-ghost"} btn-sm" data-cot="${x.id}">${c.status === "a_faire" ? "Coter" : c.status === "unlocked" ? "Rectifier" : "Modifier"}</button>`}</td></tr>`; }).join("") : `<tr><td colspan="7"><div class="empty">${ic("users")}<div>Aucun stagiaire. Les stages apparaissent ici quand vous retenez un candidat sur une offre de stage.</div></div></td></tr>`}</tbody></table></div>
        <p class="caption" style="font-size:12px;color:var(--slate);margin-top:10px">Mentions : ≥ 18 la plus grande distinction · ≥ 16 grande distinction · ≥ 14 distinction · ≥ 10 satisfaction · &lt; 10 ajourné.</p>`;
      v.querySelectorAll("[data-sel]").forEach((c) => c.onchange = () => { c.checked ? sel.add(c.dataset.sel) : sel.delete(c.dataset.sel); draw(); });
      const s = v.querySelector("#send"); if (s) s.onclick = async () => { const L2 = I.mine().filter((x) => sel.has(x.id)); if (!(await ctx.confirmBox(`Envoyer ${L2.length} cotation${L2.length > 1 ? "s" : ""} ?`, `Un lot est créé par établissement (${[...new Set(L2.map((x) => x.university.sigle || x.university.name))].join(", ")}). Les cotations envoyées sont verrouillées : toute correction passera par une demande de rectification.`, "Envoyer le lot"))) return; const r = I.sendBatch([...sel]); if (!r.ok) return ctx.toast(r.err, "err"); sel.clear(); ctx.toast(`Lot${r.refs.length > 1 ? "s" : ""} envoyé${r.refs.length > 1 ? "s" : ""} : ${r.refs.join(", ")}`); ctx.refreshChrome(); draw(); };
      const cl = v.querySelector("#clr"); if (cl) cl.onclick = () => { sel.clear(); draw(); };
      v.querySelectorAll("[data-cot]").forEach((b) => b.onclick = () => form(b.dataset.cot));
      v.querySelectorAll("[data-view]").forEach((b) => b.onclick = () => { const x = I.mine().find((y) => y.id === b.dataset.view); ctx.drawer(`Cotation · ${esc(x.student.name)}`, `<div class="alert info">${lockIco}<span>Cotation transmise dans le lot ${esc(x.batch ? x.batch.ref : "")} et verrouillée${x.cotation.univ && x.cotation.univ.status === "validee" ? " · validée par l’établissement" : ""}.</span></div>` + cotationSummary(x, ctx) + auditTrail(x, ctx), `<button type="button" class="btn btn-primary" data-close>Fermer</button>`).el.classList.add("wide"); });
      v.querySelectorAll("[data-rect]").forEach((b) => b.onclick = () => rect(b.dataset.rect));
    }
    function gridHTML(sc) {
      return `<div class="cgrid">${I.CRIT.map((k) => `<div class="crit"><div class="crit-h"><b>${esc(k.label)}</b><span><input type="number" class="input" min="0" max="${k.max}" step="0.5" data-s="${k.id}" value="${sc[k.id] ?? ""}" aria-label="${esc(k.label)} sur ${k.max}"> / ${k.max}</span></div><input type="range" min="0" max="${k.max}" step="0.5" data-r="${k.id}" value="${sc[k.id] ?? 0}" tabindex="-1" aria-hidden="true"></div>`).join("")}</div>
        <div class="cot-live"><div><span>Total</span><b id="ct">—</b><small>/20</small></div><div><span>Mention automatique</span><b id="cm">—</b></div></div>`;
    }
    function bindGrid(el) {
      const read = () => Object.fromEntries(I.CRIT.map((k) => [k.id, el.querySelector(`[data-s="${k.id}"]`).value]));
      const upd = () => { const sc = read(), filled = I.CRIT.every((k) => sc[k.id] !== ""), t = I.totalOf(sc); el.querySelector("#ct").textContent = filled ? t : "—"; el.querySelector("#cm").textContent = filled ? I.MENTION(t) : "—"; el.querySelector("#cm").className = filled ? "men t-" + MEN_TONE(t) : ""; };
      I.CRIT.forEach((k) => { const n = el.querySelector(`[data-s="${k.id}"]`), r = el.querySelector(`[data-r="${k.id}"]`); n.oninput = () => { if (+n.value > k.max) n.value = k.max; if (n.value !== "" && +n.value < 0) n.value = 0; r.value = n.value || 0; upd(); }; r.oninput = () => { n.value = r.value; upd(); }; });
      upd(); return read;
    }
    function form(id) {
      const x = I.mine().find((y) => y.id === id), c = x.cotation, unlocked = c.status === "unlocked";
      const ap = x.rectifications.find((r) => r.status === "approuvee"), sc = unlocked && ap ? ap.proposed.scores : c.scores;
      const d = ctx.drawer(`${unlocked ? "Rectifier" : "Coter"} · ${esc(x.student.name)}`, `${unlocked ? `<div class="alert warn">${unlockIco}<span>Déverrouillée par ${esc(ap ? ap.decided_by : "l’établissement")} jusqu’au ${ctx.fmtLong(c.unlock_until)}. La note proposée est pré-remplie ; à l’enregistrement, la cotation est retransmise et reverrouillée automatiquement.</span></div>` : ""}
        <div class="offer-mini"><b>${esc(x.intitule)}</b><span>${esc(x.university.name || "")} · ${day(x.debut)} → ${day(x.fin)} · maître de stage : ${esc(x.maitre.nom)}</span></div>
        <div class="blk"><h5>Évaluation structurée sur 20</h5>${gridHTML(sc)}</div>
        <div class="field"><label for="pf">Points forts</label><textarea class="input" id="pf" rows="2" style="min-height:60px">${esc(c.appreciations.points_forts)}</textarea></div>
        <div class="field"><label for="pa">Axes d’amélioration</label><textarea class="input" id="pa" rows="2" style="min-height:60px">${esc(c.appreciations.axes)}</textarea></div>
        <div class="field"><label for="pc">Appréciation générale <span class="cb-req">*</span></label><textarea class="input" id="pc" rows="3" style="min-height:80px">${esc(c.appreciations.commentaire)}</textarea></div>
        <div class="field"><label for="pr">Recommandation RH</label><select class="input" id="pr"><option value="">—</option>${Object.entries(I.RECO).map(([k, l]) => `<option value="${k}" ${c.recommandation === k ? "selected" : ""}>${l}</option>`).join("")}</select></div><div id="fe"></div>`,
        `<button type="button" class="btn btn-quiet" data-close>Annuler</button><button type="button" class="btn btn-primary" id="fs">${unlocked ? lockIco + "Enregistrer, retransmettre et reverrouiller" : "Enregistrer la cotation"}</button>`);
      d.el.classList.add("wide"); const read = bindGrid(d.el);
      d.el.querySelector("#fs").onclick = () => {
        const r = I.saveCotation(id, { scores: read(), appreciations: { points_forts: d.el.querySelector("#pf").value, axes: d.el.querySelector("#pa").value, commentaire: d.el.querySelector("#pc").value }, recommandation: d.el.querySelector("#pr").value });
        if (!r.ok) { d.el.querySelector("#fe").innerHTML = `<div class="alert err">${esc(r.err)}</div>`; return; }
        d.close(); ctx.toast(r.relocked ? "Cotation rectifiée · retransmise et reverrouillée" : "Cotation enregistrée · cochez-la pour l’envoyer dans un lot"); if (!r.relocked) sel.add(id); ctx.refreshChrome(); draw();
      };
    }
    function rect(id) {
      const x = I.mine().find((y) => y.id === id), c = x.cotation;
      const m = ctx.modal(`<h3>Demande de rectification</h3><p>${esc(x.student.name)} · note transmise <b style="font-weight:400">${c.total}/20 (${esc(c.mention)})</b>. La cotation reste verrouillée jusqu’à la décision de la Coordination de l’établissement.</p>
        <div style="display:grid;gap:14px;margin-top:14px"><div class="field"><label for="rm">Motif <span class="cb-req">*</span></label><select class="input" id="rm"><option value="">—</option>${Object.entries(I.RECT_MOTIFS).map(([k, l]) => `<option value="${k}">${l}</option>`).join("")}</select></div>
          <div class="field"><label for="rj">Justification <span class="cb-req">*</span></label><textarea class="input" id="rj" rows="3" style="min-height:80px" placeholder="Expliquez précisément l’erreur ou l’élément nouveau (30 caractères minimum)."></textarea></div>
          <div class="blk"><h5>Nouvelle note proposée</h5>${gridHTML(c.scores)}</div><div id="re"></div></div>
        <div class="actions"><button type="button" class="btn btn-quiet" data-close>Annuler</button><button type="button" class="btn btn-primary" id="rok">Envoyer la demande</button></div>`, { cls: "cot-modal" });
      const read = bindGrid(m.el);
      m.el.querySelector("#rok").onclick = () => { const r = I.requestRectification(id, { motif: m.el.querySelector("#rm").value, justification: m.el.querySelector("#rj").value, proposed: read() }); if (!r.ok) { m.el.querySelector("#re").innerHTML = `<div class="alert err">${esc(r.err)}</div>`; return; } m.close(); ctx.toast("Demande envoyée à l’établissement"); draw(); };
    }
    draw();
  }

  /* ═════ MESSAGERIE Université ↔ Maître de stage (individuel par étudiant + groupe) ═════ */
  function threads(v, q, ctx) {
    const { SU, esc, ic } = ctx, T = SU.Threads, me = SU.current(), uniSide = me.role === "universite";
    let cur = q.get("t") || null, filter = "all";
    v.className = "view flush";
    v.innerHTML = `<div class="thx"><aside class="thx-l"><div class="thx-h"><b>${uniSide ? "Maîtres de stage" : "Établissements"}</b><div class="stseg" id="tf"><button type="button" data-f="all" aria-pressed="true">Tous</button><button type="button" data-f="groupe" aria-pressed="false">Groupes</button><button type="button" data-f="individuel" aria-pressed="false">Par étudiant</button></div></div><div id="tl"></div></aside><section class="thx-r" id="tr"></section></div>`;
    v.querySelectorAll("#tf [data-f]").forEach((b) => b.onclick = () => { filter = b.dataset.f; v.querySelectorAll("#tf [data-f]").forEach((x) => x.setAttribute("aria-pressed", String(x === b))); list(); });
    const other = (t) => (uniSide ? t.entreprise : t.university_sigle || t.university);
    function list() {
      const L = T.list().filter((t) => filter === "all" || t.type === filter);
      if (!cur && L.length) cur = L[0].id;
      v.querySelector("#tl").innerHTML = L.length ? L.map((t) => `<button type="button" class="thi ${t.id === cur ? "on" : ""} ${t.unread ? "unr" : ""}" data-t="${t.id}"><span class="av ${t.type === "groupe" ? "grp" : ""}">${t.type === "groupe" ? ic("users") : esc((t.student || "?").split(" ").map((w) => w[0]).join("").slice(0, 2))}</span>
          <div><b>${t.type === "groupe" ? `${esc(other(t))} · groupe` : esc(t.student)}</b><small>${t.type === "groupe" ? `${t.members.length} stagiaire${t.members.length > 1 ? "s" : ""} : ${esc(t.members.join(", "))}` : `${esc(other(t))} · ${esc(t.stage || "")}`}</small><small class="last">${t.last ? esc(t.last.from_name + " : " + t.last.body.slice(0, 60)) : "Aucun message"}</small></div>${t.unread ? `<em>${t.unread}</em>` : ""}</button>`).join("") : `<div class="empty">Aucun fil. Les fils apparaissent avec les stages de vos étudiants.</div>`;
      v.querySelectorAll("#tl [data-t]").forEach((b) => b.onclick = () => { cur = b.dataset.t; list(); conv(); });
    }
    function conv() {
      const t = T.list().find((x) => x.id === cur), box = v.querySelector("#tr");
      if (!t) { box.innerHTML = `<div class="empty" style="padding-top:20vh">${ic("mail")}<div>Sélectionnez un fil.</div></div>`; return; }
      T.markRead(t.id);
      box.innerHTML = `<header class="thx-ch"><div><b>${t.type === "groupe" ? `Groupe · ${esc(other(t))}` : esc(t.student)}</b><span>${t.type === "groupe" ? `${uniSide ? "Tous vos étudiants en stage chez" : "Tous les stagiaires de"} ${esc(uniSide ? t.entreprise : t.university)} : ${esc(t.members.join(", "))}` : `${esc(t.stage || "")} · ${esc(uniSide ? t.entreprise : t.university)}`}</span></div><span class="tag ${t.type === "groupe" ? "role" : "plain"}">${t.type === "groupe" ? "Groupe" : "Individuel"}</span></header>
        <div class="thx-m" id="tm">${t.messages.length ? t.messages.map((m) => `<div class="bub ${m.from === me.id ? "me" : ""}"><span>${esc(m.from_name)} · ${ctx.fmtLong(m.at)}</span><p>${esc(m.body)}</p></div>`).join("") : `<div class="empty">Démarrez l’échange : ${t.type === "groupe" ? "message à propos de l’ensemble des stagiaires." : "message à propos de ce stagiaire."}</div>`}</div>
        <form class="thx-f" id="tfm"><textarea class="input" id="tx" rows="2" placeholder="Votre message… (Entrée pour envoyer, Maj+Entrée pour un saut de ligne)"></textarea><button class="btn btn-primary">${ic("send")}Envoyer</button></form>`;
      const tm = box.querySelector("#tm"); tm.scrollTop = tm.scrollHeight;
      const tx = box.querySelector("#tx");
      tx.addEventListener("keydown", (e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); box.querySelector("#tfm").requestSubmit(); } });
      box.querySelector("#tfm").onsubmit = (e) => { e.preventDefault(); const r = T.send(t.id, tx.value); if (!r.ok) return ctx.toast(r.err, "err"); list(); conv(); setTimeout(() => v.querySelector("#tx").focus(), 30); };
      ctx.refreshChrome();
    }
    list(); conv();
  }

  /* ═════ ÉTUDIANT · « Mon stage académique » : demande de code + suivi en temps réel ═════ */
  function studentStage(v, q, ctx) {
    const { SU, esc, ic } = ctx, R = SU.Requests;
    v.innerHTML = `<div class="ph"><div><span class="eyebrow">Espace étudiant</span><h1>Mon stage académique</h1><p>Choisissez 2 entreprises qui accueillent des stagiaires académiques, puis soumettez votre demande au Département des stages de votre établissement. Une fois validée, vous recevez votre code d’autorisation et votre lettre officielle.</p></div></div><div id="ss"></div>`;
    function render() {
      const box = v.querySelector("#ss"), ctxR = R.context(), L = R.mine(), last = L[0];
      const showForm = ctxR.can_request;
      box.innerHTML = `${last ? track(last) : ""}
        ${showForm ? form(ctxR) : !last || last.status !== "pending_department" ? `<div class="alert ${ctxR.block.includes("actif") ? "info" : "warn"}">${ic("key")}<span>${esc(ctxR.block)}</span></div>` : ""}
        ${L.length > 1 ? `<details class="ag-past"><summary>Demandes précédentes (${L.length - 1})</summary>${L.slice(1).map((r) => `<div class="lot-row"><b>${esc(day(r.created_at))}</b><span>${esc(r.company_1.name)} / ${esc(r.company_2.name)} · ${esc(r.status_label)}${r.rejection_reason ? " · " + esc(r.rejection_reason) : ""}</span><time></time></div>`).join("")}</details>` : ""}`;
      box.querySelectorAll("[data-letter]").forEach((b) => b.onclick = () => showLetter(ctx, b.dataset.letter));
      box.querySelectorAll("[data-copy]").forEach((b) => b.onclick = async () => { try { await navigator.clipboard.writeText(b.dataset.copy); ctx.toast("Code copié"); } catch (_) { ctx.toast(b.dataset.copy); } });
      if (showForm) bindForm(box);
    }
    function track(r) {
      const st = r.status, steps = [["Demande envoyée", true], ["Validation du Département des stages", st !== "pending_department"], ["Code généré · lettre disponible", st === "approved"]];
      const co = (c, i) => `<div class="rq-co"><span class="rk">${i}</span><div><b>${esc(c.name)}</b><small>${esc(c.ville || "")}</small></div>${c.response ? `<span class="tag tn-${RESP[c.response][1]}">${RESP[c.response][0]}</span>` : ""}</div>`;
      return `<section class="card trk st-${st}"><div class="card-h"><h2>Suivi de ma demande</h2><span class="tag tn-${st === "approved" ? "ok" : st === "rejected" ? "err" : "warn"}"><i class="live"></i>${esc(r.status_label)}</span></div>
        <ol class="stp stp3">${steps.map(([l, done], k) => `<li class="${st === "rejected" && k === 1 ? "bad" : done ? "done" : k === 1 && st === "pending_department" ? "cur" : ""}">${l}</li>`).join("")}</ol>
        <div class="req-g" style="margin-top:16px"><div><span class="lbl2">Entreprises demandées</span>${co(r.company_1, 1)}${co(r.company_2, 2)}</div><div><span class="lbl2">Période souhaitée</span><p class="per">du <b>${day(r.desired_period.debut)}</b> au <b>${day(r.desired_period.fin)}</b> · ${esc(r.academic_year)}</p><p class="per"><small>Envoyée le ${ctx.fmtLong(r.created_at)}</small></p></div></div>
        ${st === "pending_department" ? `<div class="alert info" style="margin-top:14px">${ic("pulse")}<span>Votre demande est en attente de validation par le Département des stages de ${esc(r.university.name || "votre établissement")}. Cette page se met à jour automatiquement dès qu’il répond.</span></div>` : ""}
        ${st === "rejected" ? `<div class="alert err" style="margin-top:14px">${ic("x")}<span>Demande refusée : ${esc(r.rejection_reason)}. Vous pouvez déposer une nouvelle demande ci-dessous.</span></div>` : ""}
        ${st === "approved" && r.code ? `<div class="scode st-${r.code.status}" style="margin:16px 0 0"><div class="scode-l">${r.code.status === "validated_and_locked" ? lockIco : ic("key")}<div><span>Code d’autorisation · valable uniquement chez ces 2 entreprises</span><b class="mono">${esc(r.code.code)}</b><small>Validé par ${esc(r.validated_by || "")} le ${ctx.fmtLong(r.validated_at)}</small></div></div>
          <div class="scode-r"><span class="tag tn-${ST_TONE[r.code.status]}">${ctx.SU.Stage.CODE_ST[r.code.status]}</span><div class="acts"><button type="button" class="btn btn-primary btn-sm" data-letter="${r.code.id}">${ic("dl")}Télécharger la lettre d’autorisation</button>${r.code.status === "active" ? `<button type="button" class="btn btn-quiet btn-sm" data-copy="${esc(r.code.code)}">Copier le code</button>` : ""}</div></div></div>
          <p class="muted" style="font-size:13px;margin:10px 0 0">Présentez ce code et la lettre aux deux entreprises, ou postulez à leurs offres « Stage académique ». Le code est verrouillé dès que l’une d’elles valide votre stage.</p>` : ""}</section>`;
    }
    function form(c) {
      const yr = new Date().getFullYear(), years = [`${yr - 1}-${yr}`, `${yr}-${yr + 1}`, `${yr + 1}-${yr + 2}`];
      const d0 = new Date(Date.now() + 30 * 864e5).toISOString().slice(0, 10), d1 = new Date(Date.now() + 90 * 864e5).toISOString().slice(0, 10), min = new Date(Date.now() + 864e5).toISOString().slice(0, 10);
      return `<section class="card sect"><div class="card-h"><h2>Demande de code d’autorisation de stage académique</h2></div>
        <div class="ro"><div><span>Université / Institut</span><b>${esc(c.university.name)}${c.university.sigle ? " (" + esc(c.university.sigle) + ")" : ""}</b></div><div><span>Filière</span><b>${esc(c.filiere || "—")}</b></div><div><span>Niveau d’étude</span><b>${esc(c.niveau || "—")}</b></div></div>
        <p class="muted" style="font-size:12px;margin:6px 0 16px">Informations de votre profil, en lecture seule. <a class="lnk" style="font-size:12px" href="#/profil">Les corriger</a></p>
        <div class="grid2"><div id="sc1"></div><div id="sc2"></div></div>
        <p class="muted" style="font-size:12px;margin:6px 0 0">Seules les entreprises actives ouvertes aux demandes de stage académique ou ayant une offre « Stage académique » publiée sont proposées.</p>
        <div class="grid2" style="margin-top:16px"><div class="field"><label for="sY">Année académique</label><select class="input" id="sY">${years.map((y, i) => `<option ${i === 1 ? "selected" : ""}>${y}</option>`).join("")}</select></div><div></div>
          <div class="field"><label for="sD">Période souhaitée · début <span class="cb-req">*</span></label><input class="input" type="date" id="sD" min="${min}" value="${d0}"></div>
          <div class="field"><label for="sF">Période souhaitée · fin <span class="cb-req">*</span></label><input class="input" type="date" id="sF" min="${min}" value="${d1}"></div></div>
        <div class="dur-chips" id="sDur">${[[1, "1 mois"], [2, "2 mois"], [3, "3 mois"]].map(([m, l]) => `<button type="button" data-m="${m}">${l}</button>`).join("")}<span class="muted" id="sDl" style="font-size:12px"></span></div>
        <div class="field" style="margin-top:14px"><label for="sM">Message au Département des stages <span style="color:var(--smoke)">(facultatif)</span></label><textarea class="input" id="sM" rows="2" style="min-height:60px" placeholder="Objectif du stage, contraintes de calendrier…"></textarea></div>
        <div id="sErr"></div>
        <div style="margin-top:16px"><button type="button" class="btn btn-primary" id="sGo">${ic("send")}Soumettre ma demande au Département des stages</button></div></section>`;
    }
    function bindForm(box) {
      let p2 = null;
      const p1 = companyPicker(box.querySelector("#sc1"), ctx, { label: "Entreprise · choix n° 1", exclude: () => p2 && p2.get(), onChange: () => p2 && p2.refresh() });
      p2 = companyPicker(box.querySelector("#sc2"), ctx, { label: "Entreprise · choix n° 2", exclude: () => p1.get(), onChange: () => p1.refresh() });
      const D = box.querySelector("#sD"), F = box.querySelector("#sF"), dl = box.querySelector("#sDl");
      const dur = () => { if (D.value && F.value && F.value > D.value) { const n = Math.round((new Date(F.value) - new Date(D.value)) / 864e5); dl.textContent = `${n} jours (≈ ${Math.round(n / 7)} semaines)`; } else dl.textContent = "La fin doit être après le début."; };
      D.oninput = F.oninput = dur; dur();
      box.querySelectorAll("#sDur [data-m]").forEach((b) => b.onclick = () => { const d = new Date((D.value || new Date().toISOString().slice(0, 10)) + "T12:00"); d.setMonth(d.getMonth() + +b.dataset.m); F.value = d.toISOString().slice(0, 10); dur(); });
      box.querySelector("#sGo").onclick = async () => {
        const e1 = p1.validate(), e2 = p2.validate(); if (e1 || e2) return;
        if (p1.get() === p2.get()) { p2.setError("Choisissez une entreprise différente du choix n° 1."); return; }
        if (!(await ctx.confirmBox("Soumettre votre demande ?", "Elle sera examinée par le Département des stages de votre établissement. Vous serez prévenu(e) par e-mail.", "Soumettre"))) return;
        const r = R.create({ company_choice_1_id: p1.get(), company_choice_2_id: p2.get(), academic_year: box.querySelector("#sY").value, debut: D.value, fin: F.value, motivation: box.querySelector("#sM").value });
        if (!r.ok) { box.querySelector("#sErr").innerHTML = `<div class="alert err" style="margin-top:12px">${esc(r.err)}</div>`; return; }
        ctx.toast("Demande envoyée au Département des stages"); ctx.refreshChrome(); render(); scrollTo({ top: 0, behavior: "smooth" });
      };
    }
    render();
  }

  /* ═════ ENTREPRISE · « Ouvert aux demandes de stage académique » (profil) ═════ */
  function companyAvailability(el, ctx) {
    const { SU, esc, ic } = ctx; let a = SU.Companies.availability();
    el.innerHTML = `<section class="card sect" id="stageAca"><div class="card-h"><h2>Stage académique</h2><span class="sv-st" id="avSt" role="status"></span></div>
      <div class="switch" style="border-top:0;padding-top:0"><div><b>Ouvert à la réception des demandes de stage académique des étudiants</b><small>Votre entreprise apparaît dans la recherche des étudiants avec le badge « Ouvert aux demandes de stage », même sans offre publiée.</small></div><input type="checkbox" class="tg" id="avT" ${a.open ? "checked" : ""} aria-label="Ouvert aux demandes de stage académique"></div>
      <div class="av-more" id="avM" ${a.open ? "" : "hidden"}><div class="grid2"><div class="field"><label for="avC">Nombre de places disponibles <span style="color:var(--smoke)">(facultatif)</span></label><input class="input" type="number" min="1" max="200" id="avC" value="${a.capacity ?? ""}" placeholder="Ex. 3"></div><div></div></div><div id="avF"></div></div></section>`;
    const st = el.querySelector("#avSt"), m = el.querySelector("#avM");
    const save = (patch) => { const r = SU.Companies.setAvailability(patch); st.className = "sv-st " + (r.ok ? "ok" : "err"); st.textContent = r.ok ? "Enregistré à " + new Date().toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" }) : r.err; if (r.ok) a = r.academic; return r; };
    el.querySelector("#avT").onchange = (e) => { save({ open: e.target.checked }); m.hidden = !e.target.checked; ctx.toast(e.target.checked ? "Vous recevez désormais les demandes de stage académique" : "Demandes de stage académique fermées"); };
    let t = 0; el.querySelector("#avC").oninput = (e) => { clearTimeout(t); t = setTimeout(() => save({ capacity: e.target.value }), 500); };
    window.SURef.AssistedInput(el.querySelector("#avF"), { label: "Filières souhaitées (facultatif)", multiple: true, value: a.fields || [], source: () => SU.Ref.fields().map((f) => f.name), placeholder: "Ajouter une filière…", onChange: (v) => save({ fields: v }) });
  }

  /* ═════ ENTREPRISE · autorisations de stage académique reçues (validation directe du stage) ═════ */
  function companyAuthorizations(el, ctx, redraw) {
    const { SU, esc, ic } = ctx, L = SU.Stage.forCompany();
    if (!L.length) { el.innerHTML = ""; return; }
    const pending = L.filter((c) => c.status === "active" && !c.my_response).length;
    el.innerHTML = `<section class="card sect" style="margin-bottom:16px"><div class="card-h"><h2>Autorisations de stage académique</h2><span class="tag ${pending ? "tn-warn" : "plain"}">${pending} en attente de votre réponse</span></div>
      <p class="muted" style="font-size:13px;margin:-6px 0 12px">Les établissements autorisent ces étudiants à faire leur stage académique chez vous (votre entreprise fait partie de leurs 2 choix). Valider le stage verrouille définitivement le code.</p>
      ${L.map((c) => { const resp = c.status === "validated_and_locked" ? (c.locked_by_company === SU.current().id || c.my_response === "validee" ? "validee" : "cloturee") : c.my_response || "en_attente"; return `<div class="auth-row"><div><b>${esc(c.student.name)}</b><small>${esc(c.student.filiere || "")} · ${esc(c.university.sigle || c.university.name)} · du ${day(c.letter.debut)} au ${day(c.letter.fin)} · choix n° ${c.my_rank}</small><small class="mono">${esc(c.code)}</small></div>
        <span class="tag tn-${RESP[resp][1]}">${RESP[resp][0]}</span>
        <div class="acts"><button type="button" class="btn btn-quiet btn-sm" data-letter="${c.id}">Lettre</button>${c.status === "active" && !c.my_response ? `<button type="button" class="btn btn-primary btn-sm" data-val="${c.id}">${ic("check")}Valider le stage</button><button type="button" class="btn btn-quiet btn-sm" data-dec="${c.id}" style="color:var(--err)">Décliner</button>` : ""}</div></div>`; }).join("")}</section>`;
    el.querySelectorAll("[data-letter]").forEach((b) => b.onclick = () => showLetter(ctx, b.dataset.letter));
    el.querySelectorAll("[data-dec]").forEach((b) => b.onclick = () => {
      const m = ctx.modal(`<h3>Décliner ce stage ?</h3><p>L’étudiant et son établissement sont prévenus. Le code reste valable chez l’autre entreprise autorisée.</p><div class="field" style="margin-top:12px"><label for="dcM">Motif <span class="cb-req">*</span></label><textarea class="input" id="dcM" rows="3" style="min-height:70px"></textarea></div><div id="dcE"></div><div class="actions"><button type="button" class="btn btn-quiet" data-close>Annuler</button><button type="button" class="btn btn-danger" id="dcOk">Décliner</button></div>`);
      m.el.querySelector("#dcOk").onclick = () => { const r = SU.Stage.companyDecline(b.dataset.dec, m.el.querySelector("#dcM").value); if (!r.ok) { m.el.querySelector("#dcE").innerHTML = `<div class="alert err" style="margin-top:10px">${esc(r.err)}</div>`; return; } m.close(); ctx.toast("Stage décliné · étudiant prévenu"); redraw(); };
    });
    el.querySelectorAll("[data-val]").forEach((b) => b.onclick = () => {
      const c = L.find((x) => x.id === b.dataset.val), me = SU.current();
      const m = ctx.modal(`<h3>Valider le stage de ${esc(c.student.name)} ?</h3><p>Le code ${esc(c.code)} sera <b style="font-weight:400">définitivement verrouillé</b> : l’autre entreprise autorisée et l’établissement sont prévenus. Le stage apparaîtra dans vos stagiaires à coter.</p>
        <div style="display:grid;gap:12px;margin-top:12px"><div class="field"><label for="vI">Intitulé du stage</label><input class="input" id="vI" value="Stage académique · ${esc(c.student.filiere || "")}"></div>
        <div class="grid2"><div class="field"><label for="vD">Début</label><input class="input" type="date" id="vD" value="${c.letter.debut}"></div><div class="field"><label for="vF">Fin</label><input class="input" type="date" id="vF" value="${c.letter.fin}"></div></div>
        <div class="grid2"><div class="field"><label for="vM">Maître de stage <span class="cb-req">*</span></label><input class="input" id="vM" value="${esc(`${me.prenom} ${me.nom}`)}"></div><div class="field"><label for="vT">Téléphone</label><input class="input" id="vT" type="tel" value="${esc(me.tel || "")}"></div></div></div><div id="vE"></div>
        <div class="actions"><button type="button" class="btn btn-quiet" data-close>Annuler</button><button type="button" class="btn btn-primary" id="vOk">${lockIco}Valider et verrouiller le code</button></div>`);
      m.el.querySelector("#vOk").onclick = () => { const g = (x) => m.el.querySelector(x).value; const r = SU.Stage.companyValidate(c.id, { intitule: g("#vI"), debut: g("#vD"), fin: g("#vF"), maitre: g("#vM"), tel: g("#vT") }); if (!r.ok) { m.el.querySelector("#vE").innerHTML = `<div class="alert err" style="margin-top:10px">${esc(r.err)}</div>`; return; } m.close(); ctx.toast("Stage validé · code verrouillé"); ctx.refreshChrome(); redraw(); };
    });
  }

  window.StageUI = { studentStage, companyAvailability, companyAuthorizations, companyPicker, studentPanel, bindStudentPanel, codeField, printLetter, showLetter, letterHTML, uniHome, uniCodes, uniCotations, entInterns, threads };
})();
