/* ─────────────────────────────────────────────────────────────
   STEP-Up · JobsUI — offres et candidatures
     JobsUI.student(v, q, ctx)    → postuler, suivre ses candidatures
     JobsUI.coord(v, q, ctx)      → examen et transmission (Coordination)
     JobsUI.entreprise(v, q, ctx) → traitement des candidatures reçues
   ctx = { SU, toast, modal, confirmBox, drawer, compose, avatar, esc, ic, fmt, fmtLong }
   ───────────────────────────────────────────────────────────── */
(function () {
  let CONTRATS = { CDI: "CDI", CDD: "CDD", STAGE_ACA: "Stage académique", STAGE_PRO: "Stage professionnel", PREMIER: "Premier emploi" };
  const STEPS = ["Envoyée", "Vérification Coordination", "Transmise", "Examen", "Entretien", "Décision"];
  const COORD_TONE = { a_examiner: "warn", complement: "info", validee: "ok", refusee: "err" };
  const ENT_TONE = { nouvelle: "info", examen: "warn", entretien: "info", retenue: "ok", non_retenue: "err" };
  const ENT_COLOR = { nouvelle: "#7389ff", examen: "#d9822b", entretien: "#533afd", retenue: "#0f7b4f", non_retenue: "#c0273b" };
  const day = (s) => new Date(s.length === 10 ? s + "T00:00" : s).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" });
  const since = (iso) => { const d = Math.floor((Date.now() - new Date(iso)) / 864e5); return d <= 0 ? "aujourd’hui" : d === 1 ? "hier" : `il y a ${d} j`; };
  const when = (iso) => new Date(iso).toLocaleString("fr-FR", { weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" });

  /* ── blocs partagés ── */
  function timeline(a, ctx) {
    return `<ol class="tline">${a.history.slice().reverse().map((h, i) => `<li class="r-${h.role}" style="animation-delay:${i * 50}ms"><b>${ctx.esc(h.action)}</b><span>${ctx.esc(h.actor)} · ${ctx.fmtLong(h.at)}</span>${h.detail ? `<p>${ctx.esc(h.detail)}</p>` : ""}</li>`).join("")}</ol>`;
  }
  function cvPanel(a, ctx) {
    const cv = ctx.SU.Jobs.cvFor(a.id);
    if (!cv || !cv.updated_at) return `<div class="empty">${ctx.ic("id")}<div>${ctx.esc(a.student ? a.student.prenom : "L’étudiant")} n’a pas encore complété son CV en ligne.</div></div>`;
    return `<div class="cvbox"><div class="cvfit"><div class="cvscale">${window.CVCore.render(cv, { photoSrc: ctx.SU.CV.photoSrc(cv.passport_photo_url), placeholder: false })}</div></div></div>
      <div style="display:flex;gap:8px;flex-wrap:wrap"><button type="button" class="btn btn-ghost btn-sm" data-cvprint>Imprimer / PDF</button>${cv.is_public ? `<a class="btn btn-quiet btn-sm" href="cv/${ctx.esc(cv.slug)}" target="_blank" rel="noopener">Page publique du CV</a>` : ""}<span style="font-size:12px;color:var(--slate);align-self:center">Mis à jour ${since(cv.updated_at)} · version ${cv.version || 0}</span></div>`;
  }
  function fitCV(root) {
    const box = root.querySelector(".cvfit"); if (!box || !box.offsetWidth) return;
    const sc = box.firstElementChild, s = box.clientWidth / 794;
    sc.style.transform = `scale(${s})`; box.style.height = sc.firstElementChild.offsetHeight * s + "px";
  }
  function printCV(a, ctx) {
    const cv = ctx.SU.Jobs.cvFor(a.id); if (!cv) return;
    let root = document.getElementById("cvPrint");
    if (!root) { root = document.createElement("div"); root.id = "cvPrint"; document.body.appendChild(root); }
    root.innerHTML = window.CVCore.render(cv, { photoSrc: ctx.SU.CV.photoSrc(cv.passport_photo_url), placeholder: false });
    const t = document.title; document.title = "CV - " + (cv.personal.full_name || ""); document.body.classList.add("cv-printing");
    const done = () => { document.body.classList.remove("cv-printing"); document.title = t; removeEventListener("afterprint", done); };
    addEventListener("afterprint", done); setTimeout(() => print(), 80);
  }
  /* tiroir à onglets : Dossier / CV / Historique */
  function tabbedDrawer(ctx, title, head, panels, foot) {
    const d = ctx.drawer(title, `${head}<div class="dtabs" role="tablist">${panels.map((p, i) => `<button type="button" role="tab" data-tab="${i}" aria-selected="${i === 0}">${p.label}</button>`).join("")}</div>${panels.map((p, i) => `<div class="dpanel" data-panel="${i}" ${i ? "hidden" : ""}>${p.html}</div>`).join("")}`, foot);
    d.el.classList.add("wide");
    d.el.querySelectorAll("[data-tab]").forEach((b) => b.addEventListener("click", () => {
      d.el.querySelectorAll("[data-tab]").forEach((x) => x.setAttribute("aria-selected", String(x === b)));
      d.el.querySelectorAll("[data-panel]").forEach((p) => (p.hidden = p.dataset.panel !== b.dataset.tab));
      fitCV(d.el);
    }));
    return d;
  }
  function candHead(a, ctx, tags) {
    const s = a.student || { name: "Compte supprimé", prenom: "", nom: "" };
    const fake = { role: "etudiant", prenom: s.prenom || "?", nom: s.nom || "" };
    return `<div class="cand-head">${ctx.avatar(fake, "lg")}<div><h4>${ctx.esc(s.name)}</h4><small>${ctx.esc([s.univ, s.suId].filter(Boolean).join(" · ") || "—")}</small><div class="tags">${tags}</div></div></div>`;
  }
  const place = (ctx, o) => { const c = ctx.SU.Ref.country(o.pays); return [o.ville || o.lieu, c && c.name].filter(Boolean).join(", "); };
  const offerMini = (a, ctx) => `<div class="offer-mini"><b>${ctx.esc(a.offer.titre)}</b><span>${ctx.esc(a.entreprise ? a.entreprise.name : "")} · ${ctx.esc(a.offer.ref)} · ${CONTRATS[a.offer.contrat] || a.offer.contrat} · ${ctx.esc(place(ctx, a.offer))} · jusqu’au ${day(a.offer.limite)}</span></div>`;

  /* ── rendez-vous : encart, .ics, modale calendrier ── */
  function rdvOf(ctx, a) { const id = a.ent && a.ent.appointment_id; return id ? ctx.SU.Agenda.mine().find((r) => r.id === id) : null; }
  function rdvBox(ctx, a, editable) {
    const r = rdvOf(ctx, a), esc = ctx.esc, ic = ctx.ic; if (!r) return "";
    const lieu = r.mode === "visio" ? `Visioconférence · <a href="${esc(r.lieu.lien)}" target="_blank" rel="noopener">${esc(r.lieu.lien)}</a>` : `${esc(r.lieu.adresse)}${r.lieu.salle ? " · " + esc(r.lieu.salle) : ""}<br>Contact sur place : ${esc(r.lieu.contact)}${r.lieu.contact_tel ? " · " + esc(r.lieu.contact_tel) : ""}`;
    return `<div class="iv-box ${r.kind === "convocation" ? "conv" : ""}">${ic("pulse")}<div style="flex:1"><b>${r.kind === "convocation" ? "Convocation" : "Entretien"} · ${esc(ctx.SU.Agenda.when(r))}</b>${lieu}
      <p style="margin:8px 0 0;white-space:pre-wrap;font-size:13px;color:var(--steel)">${esc(r.note)}</p>
      <div style="margin-top:10px;display:flex;gap:12px;flex-wrap:wrap">${editable ? `<button type="button" class="lnk" id="ivEdit">Modifier le rendez-vous</button>` : ""}<button type="button" class="lnk" data-ics="${r.id}">Ajouter à mon agenda (.ics)</button></div></div></div>`;
  }
  function downloadIcs(ctx, id) {
    const r = ctx.SU.Agenda.mine().find((x) => x.id === id); if (!r) return;
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([ctx.SU.Agenda.ics(r)], { type: "text/calendar;charset=utf-8" }));
    a.download = `stepup-${r.kind}-${r.date}.ics`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  const pad2 = (n) => String(n).padStart(2, "0");
  const toM = (t) => { const [h, m] = String(t).split(":").map(Number); return h * 60 + m; };
  const toT = (m) => pad2(Math.floor(m / 60)) + ":" + pad2(m % 60);
  const iso = (d) => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
  /* Modale calendrier : choix du jour, créneau début/fin vérifié en direct, lieu obligatoire, note de convocation */
  function bookModal(ctx, a, status, done) {
    const { SU, esc, ic } = ctx, J = SU.Jobs, conv = status === "retenue";
    const me = SU.current(), cur = rdvOf(ctx, a);
    const prev = cur && (cur.kind === (conv ? "convocation" : "entretien")) ? cur : null;
    const tomorrow = new Date(Date.now() + 864e5);
    let sel = prev ? prev.date : iso(tomorrow.getDay() === 0 ? new Date(Date.now() + 2 * 864e5) : tomorrow), view = new Date(sel + "T12:00");
    let start = prev ? prev.start : "10:00", end = prev ? prev.end : (conv ? "11:00" : "10:45"), mode = prev ? prev.mode : "site";
    const L = prev ? prev.lieu : { adresse: me.adresse || "", salle: "", contact: `${me.prenom} ${me.nom}`.trim(), contact_tel: me.tel || "", lien: "" };
    const tpl = conv
      ? `Félicitations, vous êtes retenu(e) pour le poste « ${a.offer.titre} ». Merci de vous présenter 15 minutes en avance à l’accueil avec une pièce d’identité, votre carte STEP-Up et vos diplômes originaux pour la finalisation de votre dossier.`
      : `Merci de vous présenter 10 minutes en avance avec une pièce d’identité et votre carte STEP-Up. L’entretien durera environ 45 minutes.`;
    const HOURS = []; for (let m = 7 * 60; m <= 20 * 60; m += 15) HOURS.push(toT(m));
    const m = ctx.modal(`<h3>${conv ? "Retenu par l’entreprise · convocation" : "Planifier un entretien"}</h3>
      <p style="margin:6px 0 0">${esc(a.student ? a.student.name : "")} · ${esc(a.offer.titre)}. ${conv ? "Choisissez le créneau de présentation : il est ajouté à votre agenda et à celui du candidat, qui reçoit un récapitulatif." : "Le rendez-vous est ajouté aux deux agendas et le candidat est prévenu."}</p>
      <div class="bk">
        <div class="bk-cal"><div class="bk-mh"><button type="button" class="mini" data-mv="-1" aria-label="Mois précédent">‹</button><b id="bkM"></b><button type="button" class="mini" data-mv="1" aria-label="Mois suivant">›</button></div>
          <div class="bk-dow">${["L", "M", "M", "J", "V", "S", "D"].map((d) => `<span>${d}</span>`).join("")}</div><div class="bk-days" id="bkD" role="grid"></div>
          <div class="bk-leg"><span><i class="e"></i>Votre agenda</span><span><i class="c"></i>Agenda du candidat</span></div></div>
        <div class="bk-day"><div class="bk-dh" id="bkDh"></div>
          <div class="bk-time"><div class="field"><label for="bkS">Début</label><select class="input" id="bkS">${HOURS.slice(0, -1).map((h) => `<option>${h}</option>`).join("")}</select></div>
            <div class="field"><label for="bkE">Fin</label><select class="input" id="bkE">${HOURS.slice(1).map((h) => `<option>${h}</option>`).join("")}</select></div></div>
          <div class="bk-dur">${[30, 45, 60, 90].map((d) => `<button type="button" data-dur="${d}">${d < 60 ? d + " min" : d === 60 ? "1 h" : "1 h 30"}</button>`).join("")}<button type="button" id="bkFree">Prochain créneau libre</button></div>
          <div class="bk-tl" id="bkTl"></div><div class="bk-st" id="bkSt" role="status"></div></div>
      </div>
      <div class="blk" style="margin-top:18px"><h5>Lieu du rendez-vous <span class="cb-req">*</span></h5>
        <div class="stseg" id="bkMode"><button type="button" data-m="site">Sur site</button><button type="button" data-m="visio">Visioconférence</button></div>
        <div id="bkSite" class="bk-g"><div class="field" style="grid-column:1/-1"><label for="bkA">Adresse précise (siège, bureau) <span class="cb-req">*</span></label><input class="input" id="bkA" value="${esc(L.adresse || "")}" placeholder="Avenue, numéro, commune, ville"></div>
          <div class="field"><label for="bkR">Salle / étage</label><input class="input" id="bkR" value="${esc(L.salle || "")}" placeholder="Ex. 3e étage, salle B"></div>
          <div class="field"><label for="bkC">Personne à contacter <span class="cb-req">*</span></label><input class="input" id="bkC" value="${esc(L.contact || "")}"></div>
          <div class="field"><label for="bkT">Téléphone du contact</label><input class="input" id="bkT" type="tel" value="${esc(L.contact_tel || "")}" placeholder="+243"></div></div>
        <div id="bkVisio" class="field" hidden><label for="bkL">Lien de visioconférence <span class="cb-req">*</span></label><input class="input" id="bkL" type="url" value="${esc(L.lien || "")}" placeholder="https://"></div></div>
      <div class="field" style="margin-top:14px"><div style="display:flex;justify-content:space-between;gap:8px"><label for="bkN">Note de convocation <span class="cb-req">*</span></label><button type="button" class="lnk" id="bkTpl" style="font-size:12px">Insérer un modèle</button></div>
        <textarea class="input" id="bkN" rows="3" style="min-height:80px" placeholder="Documents à apporter, tenue, déroulé, personne à demander…">${esc(prev ? prev.note : "")}</textarea></div>
      <div id="bkErr"></div>
      <div class="actions"><button type="button" class="btn btn-quiet" data-close>Annuler</button><button type="button" class="btn btn-primary" id="bkOk">${ic("check")}${conv ? "Confirmer et envoyer la convocation" : "Planifier et prévenir"}</button></div>`, { cls: "bk-modal" });
    const el = m.el, $ = (s) => el.querySelector(s);
    const ent = a.entreprise ? a.entreprise.id : me.id, stu = a.student_id || (a.student && a.student.id);
    const busy = (d) => SU.Agenda.busy(d, ent, stu, a.id, conv ? "convocation" : "entretien");
    function cal() {
      const y = view.getFullYear(), mo = view.getMonth(), first = new Date(y, mo, 1), off = (first.getDay() + 6) % 7, n = new Date(y, mo + 1, 0).getDate(), today = iso(new Date());
      $("#bkM").textContent = first.toLocaleDateString("fr-FR", { month: "long", year: "numeric" });
      let h = ""; for (let i = 0; i < off; i++) h += "<span></span>";
      for (let d = 1; d <= n; d++) {
        const ds = `${y}-${pad2(mo + 1)}-${pad2(d)}`, b = busy(ds), past = ds < today, we = [0, 6].includes(new Date(y, mo, d).getDay());
        h += `<button type="button" role="gridcell" data-d="${ds}" class="${ds === sel ? "on" : ""} ${ds === today ? "today" : ""} ${we ? "we" : ""}" ${past ? "disabled" : ""} aria-pressed="${ds === sel}" aria-label="${new Date(y, mo, d).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" })}${b.length ? ", " + b.length + " rendez-vous" : ""}">${d}${b.length ? `<i class="${b.some((x) => x.mine) ? "e" : ""}${b.some((x) => !x.mine) ? " c" : ""}"></i>` : ""}</button>`;
      }
      $("#bkD").innerHTML = h;
    }
    function day() {
      const b = busy(sel), s = toM(start), e = toM(end), from = 7 * 60, span = 13 * 60;
      $("#bkDh").innerHTML = `<b>${new Date(sel + "T12:00").toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" })}</b><span>${b.length ? b.length + " rendez-vous déjà prévu" + (b.length > 1 ? "s" : "") : "Aucun rendez-vous ce jour"}</span>`;
      const clash = b.find((x) => s < toM(x.end) && e > toM(x.start));
      const pastSlot = new Date(`${sel}T${start}`) <= new Date();
      $("#bkTl").innerHTML = [8, 10, 12, 14, 16, 18].map((h) => `<span class="tk" style="left:${((h * 60 - from) / span) * 100}%">${h}h</span>`).join("") +
        b.map((x) => `<i class="busy ${x.mine ? "e" : "c"}" style="left:${((toM(x.start) - from) / span) * 100}%;width:${((toM(x.end) - toM(x.start)) / span) * 100}%" title="${esc(x.label)} ${x.start}–${x.end} (${x.mine ? "votre agenda" : "candidat"})"></i>`).join("") +
        `<i class="sel ${clash || e <= s || pastSlot ? "bad" : ""}" style="left:${((s - from) / span) * 100}%;width:${(Math.max(0, e - s) / span) * 100}%"></i>`;
      const st = $("#bkSt");
      if (e <= s) { st.className = "bk-st bad"; st.textContent = "L’heure de fin doit être après l’heure de début."; }
      else if (pastSlot) { st.className = "bk-st bad"; st.textContent = "Ce créneau est déjà passé."; }
      else if (clash) { st.className = "bk-st bad"; st.textContent = `Indisponible : ${clash.mine ? "votre agenda" : "le candidat"} a « ${clash.label} » de ${clash.start} à ${clash.end}.`; }
      else { st.className = "bk-st ok"; st.textContent = `Créneau libre · ${start} – ${end} (${e - s} min)`; }
      $("#bkS").value = start; $("#bkE").value = end;
    }
    function nextFree() {
      const dur = Math.max(15, toM(end) - toM(start));
      for (let k = 0; k < 30; k++) {
        const d = new Date(sel + "T12:00"); d.setDate(d.getDate() + k); if ([0, 6].includes(d.getDay())) continue;
        const ds = iso(d), b = busy(ds);
        for (let t = 8 * 60; t + dur <= 18 * 60; t += 15) {
          if (new Date(`${ds}T${toT(t)}`) <= new Date(Date.now() + 36e5)) continue;
          if (!b.some((x) => t < toM(x.end) && t + dur > toM(x.start))) { sel = ds; view = new Date(ds + "T12:00"); start = toT(t); end = toT(t + dur); cal(); day(); return; }
        }
      }
      ctx.toast("Aucun créneau libre sur 30 jours", "err");
    }
    function setMode(mo) { mode = mo; el.querySelectorAll("#bkMode [data-m]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.m === mo))); $("#bkSite").hidden = mo !== "site"; $("#bkVisio").hidden = mo !== "visio"; }
    el.querySelectorAll("[data-mv]").forEach((b) => b.onclick = () => { view = new Date(view.getFullYear(), view.getMonth() + +b.dataset.mv, 1); cal(); });
    $("#bkD").addEventListener("click", (e) => { const b = e.target.closest("[data-d]"); if (b && !b.disabled) { sel = b.dataset.d; cal(); day(); } });
    $("#bkS").onchange = (e) => { const d = toM(end) - toM(start); start = e.target.value; end = toT(Math.min(20 * 60, toM(start) + Math.max(15, d))); day(); };
    $("#bkE").onchange = (e) => { end = e.target.value; day(); };
    el.querySelectorAll("[data-dur]").forEach((b) => b.onclick = () => { end = toT(Math.min(20 * 60, toM(start) + +b.dataset.dur)); day(); });
    $("#bkFree").onclick = nextFree;
    el.querySelectorAll("#bkMode [data-m]").forEach((b) => b.onclick = () => setMode(b.dataset.m));
    $("#bkTpl").onclick = () => { $("#bkN").value = tpl; $("#bkN").focus(); };
    $("#bkOk").onclick = () => {
      const p = { date: sel, start, end, mode, adresse: $("#bkA").value, salle: $("#bkR").value, contact: $("#bkC").value, contact_tel: $("#bkT").value, lien: $("#bkL").value, note: $("#bkN").value };
      const r = J.entUpdate(a.id, status, { appointment: p });
      if (!r.ok) { $("#bkErr").innerHTML = `<div class="alert err" style="margin-top:12px">${esc(r.err)}</div>`; if (r.clash) day(); return; }
      m.close(); ctx.toast(conv ? "Convocation envoyée · ajoutée aux deux agendas" : "Entretien planifié · ajouté aux deux agendas"); done && done();
    };
    setMode(mode); cal(); day();
  }

  /* ═════════════ COORDINATION ═════════════ */
  function coord(v, q, ctx) {
    const { SU, esc, ic, avatar, fmt } = ctx, J = SU.Jobs; CONTRATS = J.CONTRATS;
    const st = { tab: q.get("tab") || "a_examiner", q: "", offer: "" };
    v.innerHTML = `<div class="ph"><div><span class="eyebrow">Coordination</span><h1>Candidatures</h1><p>Vérifiez chaque dossier avant de le transmettre à l’entreprise. Seules les candidatures validées lui sont visibles.</p></div></div>
      <div class="jtabs" role="tablist" id="jt"></div>
      <div class="jtools"><div class="search">${ic("search")}<input class="input" id="jq" placeholder="Candidat, offre, référence"></div><select class="input" id="jo" aria-label="Filtrer par offre"><option value="">Toutes les offres</option>${J.offers().map((o) => `<option value="${o.id}">${esc(o.titre)} · ${esc(o.entreprise)}</option>`).join("")}</select></div>
      <div class="tbl-wrap"><table class="tbl"><thead><tr><th>Référence</th><th>Candidat</th><th>Offre</th><th>Reçue</th><th>Vérification</th><th>Suivi entreprise</th><th></th></tr></thead><tbody id="jb"></tbody></table></div>`;
    v.querySelector("#jq").addEventListener("input", (e) => { st.q = e.target.value.toLowerCase(); draw(); });
    v.querySelector("#jo").addEventListener("change", (e) => { st.offer = e.target.value; draw(); });
    function draw() {
      const all = J.forCoord(), live = all.filter((a) => !a.withdrawn);
      const T = [["a_examiner", "À examiner"], ["complement", "Complément demandé"], ["validee", "Transmises"], ["refusee", "Non transmises"], ["all", "Toutes"]];
      const n = (k) => k === "all" ? all.length : live.filter((a) => a.coord.status === k).length;
      v.querySelector("#jt").innerHTML = T.map(([k, l]) => `<button type="button" role="tab" data-t="${k}" aria-selected="${st.tab === k}">${l}<em class="${k === "a_examiner" && n(k) && st.tab !== k ? "hot" : ""}">${n(k)}</em></button>`).join("");
      v.querySelectorAll("[data-t]").forEach((b) => b.onclick = () => { st.tab = b.dataset.t; draw(); });
      const rows = all.filter((a) => (st.tab === "all" || (!a.withdrawn && a.coord.status === st.tab)) && (!st.offer || a.offer_id === st.offer) &&
        (!st.q || [a.ref, a.student && a.student.name, a.offer.titre, a.entreprise && a.entreprise.name].join(" ").toLowerCase().includes(st.q)));
      v.querySelector("#jb").innerHTML = rows.length ? rows.map((a, i) => `<tr data-id="${a.id}" class="${a.withdrawn ? "withdrawn" : ""}" style="animation-delay:${i * 35}ms;cursor:pointer">
          <td class="mono">${esc(a.ref)}</td>
          <td><div class="who">${avatar({ role: "etudiant", prenom: (a.student && a.student.prenom) || "?", nom: (a.student && a.student.nom) || "" })}<div><b>${esc(a.student ? a.student.name : "Compte supprimé")}</b><small>${esc((a.student && (a.student.suId || a.student.univ)) || "")}</small></div></div></td>
          <td>${esc(a.offer.titre)}<span class="t2">${esc(a.entreprise ? a.entreprise.name : "")}</span></td>
          <td class="muted">${fmt(a.submitted_at)}</td>
          <td>${a.withdrawn ? `<span class="tag tn-neutral">Retirée</span>` : `<span class="tag tn-${COORD_TONE[a.coord.status]}">${J.COORD_ST[a.coord.status]}</span>`}</td>
          <td>${a.coord.status === "validee" && a.ent.status ? `<span class="tag tn-${ENT_TONE[a.ent.status]}">${J.ENT_ST[a.ent.status]}</span>` : `<span class="muted">—</span>`}</td>
          <td><button type="button" class="btn ${a.coord.status === "a_examiner" && !a.withdrawn ? "btn-primary" : "btn-quiet"} btn-sm">${a.coord.status === "a_examiner" && !a.withdrawn ? "Examiner" : "Ouvrir"}</button></td></tr>`).join("")
        : `<tr><td colspan="7"><div class="empty">${ic("check")}<div>${st.tab === "a_examiner" ? "Aucune candidature à examiner. Tout est à jour." : "Aucune candidature dans cette vue."}</div></div></td></tr>`;
      v.querySelectorAll("#jb tr[data-id]").forEach((tr) => tr.onclick = () => review(tr.dataset.id));
    }
    function review(id) {
      const a = J.forCoord().find((x) => x.id === id); if (!a) return;
      const locked = a.withdrawn || a.coord.status !== "a_examiner";
      const checks = Object.entries(J.CHECKS);
      const tags = a.withdrawn ? `<span class="tag tn-neutral">Retirée par l’étudiant</span>` : `<span class="tag tn-${COORD_TONE[a.coord.status]}">${J.COORD_ST[a.coord.status]}</span>${a.coord.status === "validee" && a.ent.status ? `<span class="tag tn-${ENT_TONE[a.ent.status]}">Entreprise : ${J.ENT_ST[a.ent.status]}</span>` : ""}<span class="tag plain">${esc(a.ref)}</span>`;
      const summary = a.withdrawn ? `<div class="decision-sum neutral">L’étudiant a retiré cette candidature.</div>`
        : a.coord.status === "validee" ? `<div class="decision-sum ok"><b>Transmise à ${esc(a.entreprise ? a.entreprise.name : "l’entreprise")}</b> le ${ctx.fmtLong(a.coord.reviewed_at)} par ${esc(a.coord.reviewed_by)}.${a.coord.message_entreprise ? `<br>Mot transmis : « ${esc(a.coord.message_entreprise)} »` : ""}</div>`
        : a.coord.status === "refusee" ? `<div class="decision-sum err"><b>Non transmise</b> le ${ctx.fmtLong(a.coord.reviewed_at)}.<br>Motif : ${esc(a.coord.motif)}</div>`
        : a.coord.status === "complement" ? `<div class="decision-sum info"><b>Complément demandé</b> le ${ctx.fmtLong(a.coord.reviewed_at)}. En attente de l’étudiant.<br>Motif : ${esc(a.coord.motif)}</div>` : "";
      const dossier = `${offerMini(a, ctx)}
        <div class="blk"><h5>Lettre de motivation</h5><p class="letter">${esc(a.letter)}</p></div>
        <div class="blk"><h5>Grille de vérification</h5><div class="chk">${checks.map(([k, l]) => `<label class="check"><input type="checkbox" data-chk="${k}" ${a.coord.checklist[k] ? "checked" : ""} ${locked ? "disabled" : ""}>${l}</label>`).join("")}</div><div class="chk-bar"><i id="chkBar"></i></div></div>
        <div class="field"><label for="cNote">Note interne <span style="color:var(--smoke)">(visible par la Coordination uniquement)</span></label><textarea class="input" id="cNote" rows="3" style="min-height:80px">${esc(a.coord.note)}</textarea></div>
        ${locked ? summary : `<div class="blk"><h5>Décision</h5>
          <div class="decide" role="radiogroup">
            <label class="d-ok"><input type="radio" name="dec" value="validee"><b>${ic("check")}Valider et transmettre</b><small>L’entreprise reçoit le dossier et le CV.</small></label>
            <label><input type="radio" name="dec" value="complement"><b>${ic("pen")}Demander un complément</b><small>L’étudiant corrige puis renvoie.</small></label>
            <label class="d-err"><input type="radio" name="dec" value="refusee"><b>${ic("x")}Ne pas transmettre</b><small>Motif communiqué à l’étudiant.</small></label>
          </div></div>
          <div class="field" id="fMsg" hidden><label for="cMsg">Mot pour l’entreprise <span style="color:var(--smoke)">(facultatif)</span></label><textarea class="input" id="cMsg" rows="3" style="min-height:70px" placeholder="Ex. Profil solide, recommandé pour un entretien."></textarea></div>
          <div class="field" id="fMotif" hidden><label for="cMotif">Motif pour l’étudiant <span style="color:var(--err)">*</span></label><textarea class="input" id="cMotif" rows="3" style="min-height:70px"></textarea>
            <div class="presets">${["Lettre de motivation trop courte ou trop générale.", "CV en ligne incomplet : ajoutez vos expériences et compétences.", "Le profil ne correspond pas aux prérequis de l’offre.", "Pièces justificatives manquantes."].map((p) => `<button type="button" data-preset="${esc(p)}">${esc(p)}</button>`).join("")}</div></div>
          <div id="cErr"></div>`}`;
      const foot = locked
        ? `<button type="button" class="btn btn-quiet" id="mailS">${ic("mail")}Écrire à l’étudiant</button><button type="button" class="btn btn-primary" data-close>Fermer</button>`
        : `<button type="button" class="btn btn-quiet" id="mailS">${ic("mail")}Écrire à l’étudiant</button><button type="button" class="btn btn-quiet" data-close>Annuler</button><button type="button" class="btn btn-primary" id="decide" disabled>Confirmer la décision</button>`;
      const d = tabbedDrawer(ctx, "Examen de la candidature", candHead(a, ctx, tags), [
        { label: "Dossier", html: dossier }, { label: "CV joint", html: cvPanel(a, ctx) }, { label: `Historique (${a.history.length})`, html: timeline(a, ctx) }], foot);
      const el = d.el, $ = (s) => el.querySelector(s);
      const getChecks = () => Object.fromEntries([...el.querySelectorAll("[data-chk]")].map((c) => [c.dataset.chk, c.checked]));
      const bar = () => { const c = getChecks(), n = Object.values(c).filter(Boolean).length; $("#chkBar").style.width = (n / checks.length) * 100 + "%"; };
      bar();
      el.querySelectorAll("[data-chk]").forEach((c) => c.addEventListener("change", () => { bar(); J.saveCoordNote(a.id, $("#cNote").value, getChecks()); }));
      $("#cNote").addEventListener("change", () => { J.saveCoordNote(a.id, $("#cNote").value, getChecks()); ctx.toast("Note enregistrée"); });
      el.addEventListener("click", (e) => { if (e.target.closest("[data-cvprint]")) printCV(a, ctx); });
      $("#mailS").onclick = () => a.student && ctx.compose({ to: [a.student.email], subject: `Votre candidature ${a.ref} · ${a.offer.titre}` });
      if (locked) return;
      el.querySelectorAll("[name=dec]").forEach((r) => r.addEventListener("change", () => {
        const v2 = r.value; $("#fMsg").hidden = v2 !== "validee"; $("#fMotif").hidden = v2 === "validee"; $("#decide").disabled = false;
        $("#decide").textContent = v2 === "validee" ? "Valider et transmettre" : v2 === "complement" ? "Envoyer la demande" : "Confirmer le refus";
        $("#decide").className = "btn " + (v2 === "refusee" ? "btn-danger" : "btn-primary");
        if (v2 !== "validee") setTimeout(() => $("#cMotif").focus(), 50);
      }));
      el.querySelectorAll("[data-preset]").forEach((b) => b.onclick = () => { const t = $("#cMotif"); t.value = (t.value ? t.value.trim() + "\n" : "") + b.dataset.preset; t.focus(); });
      $("#decide").onclick = async () => {
        const dec = (el.querySelector("[name=dec]:checked") || {}).value, chk = getChecks();
        if (dec === "validee" && Object.values(chk).filter(Boolean).length < checks.length &&
          !(await ctx.confirmBox("Grille incomplète", "Tous les points de la grille ne sont pas cochés. Transmettre quand même à l’entreprise ?", "Transmettre"))) return;
        const r = J.review(a.id, dec, { checklist: chk, note: $("#cNote").value, motif: ($("#cMotif") || {}).value || "", message: ($("#cMsg") || {}).value || "" });
        if (!r.ok) { $("#cErr").innerHTML = `<div class="alert err">${esc(r.err)}</div>`; return; }
        d.close();
        ctx.toast(dec === "validee" ? `Transmise à ${a.entreprise ? a.entreprise.name : "l’entreprise"} · étudiant notifié` : dec === "complement" ? "Complément demandé · étudiant notifié" : "Candidature non transmise · étudiant notifié");
        ctx.refreshChrome(); draw();
      };
    }
    draw();
    if (q.get("id")) review(q.get("id"));
  }

  /* ═════════════ ENTREPRISE ═════════════ */
  function entreprise(v, q, ctx) {
    const { SU, esc, ic, avatar } = ctx, J = SU.Jobs; CONTRATS = J.CONTRATS;
    const st = { offer: q.get("offer") || "" };
    const offers = J.myOffers();
    v.innerHTML = `<div class="ph"><div><span class="eyebrow">Entreprise partenaire</span><h1>Candidatures reçues</h1><p>Profils vérifiés et transmis par la Coordination STEP-Up. Faites glisser une carte pour changer son statut.</p></div></div>
      <div class="jtools"><select class="input" id="eo" aria-label="Filtrer par offre"><option value="">Toutes mes offres (${offers.length})</option>${offers.map((o) => `<option value="${o.id}" ${st.offer === o.id ? "selected" : ""}>${esc(o.titre)} · ${esc(o.ref)}</option>`).join("")}</select><a class="btn btn-quiet btn-sm" href="#/agenda">${ic("pulse")}Agenda</a><a class="btn btn-ghost btn-sm" href="#/offres">${ic("bag")}Gérer mes offres</a><span class="hint" id="eh"></span></div>
      <div class="kb" id="kb"></div>`;
    v.querySelector("#eo").addEventListener("change", (e) => { st.offer = e.target.value; draw(); });
    function draw() {
      const all = J.forEntreprise().filter((a) => !st.offer || a.offer_id === st.offer);
      v.querySelector("#eh").textContent = `${all.length} candidature${all.length > 1 ? "s" : ""} transmise${all.length > 1 ? "s" : ""}`;
      v.querySelector("#kb").innerHTML = Object.entries(J.ENT_ST).map(([k, l]) => {
        const L = all.filter((a) => a.ent.status === k);
        return `<section class="kcol" data-col="${k}" style="--kc:${ENT_COLOR[k]}"><div class="kcol-h"><span>${l}</span><em>${L.length}</em></div>
          <div class="kcards">${L.length ? L.map((a, i) => `<article class="kcard ${a.withdrawn ? "wd" : ""}" ${a.withdrawn ? "" : 'draggable="true"'} data-id="${a.id}" tabindex="0" style="animation-delay:${i * 40}ms" aria-label="${esc(a.student ? a.student.name : "")}, ${esc(a.offer.titre)}">
              <div class="top">${avatar({ role: "etudiant", prenom: (a.student && a.student.prenom) || "?", nom: (a.student && a.student.nom) || "" })}<div style="min-width:0"><b>${esc(a.student ? a.student.name : "Compte supprimé")}</b><small>${esc(a.offer.titre)}</small></div></div>
              <div class="meta">${a.withdrawn ? `<span class="chip">Retirée</span>` : ""}${a.student && a.student.suId ? `<span class="chip">${esc(a.student.suId)}</span>` : ""}${["entretien", "retenue"].includes(a.ent.status) && a.ent.interview ? `<span class="chip iv">${ic("pulse")}${esc(new Date(a.ent.interview.at).toLocaleString("fr-FR", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }))}</span>` : ""}<span class="chip">Reçue ${since(a.coord.reviewed_at)}</span>${a.ent.note ? `<span class="chip">${ic("pen")}Note</span>` : ""}</div>
            </article>`).join("") : `<div class="kempty">Déposez une carte ici</div>`}</div></section>`;
      }).join("");
      bind();
    }
    function bind() {
      let dragId = null;
      v.querySelectorAll(".kcard").forEach((c) => {
        c.addEventListener("click", () => detail(c.dataset.id));
        c.addEventListener("keydown", (e) => { if (e.key === "Enter") detail(c.dataset.id); });
        c.addEventListener("dragstart", (e) => { dragId = c.dataset.id; e.dataTransfer.effectAllowed = "move"; try { e.dataTransfer.setData("text/plain", dragId); } catch (_) {} setTimeout(() => c.classList.add("dragging")); });
        c.addEventListener("dragend", () => { c.classList.remove("dragging"); v.querySelectorAll(".kcol.over").forEach((x) => x.classList.remove("over")); });
      });
      v.querySelectorAll(".kcol").forEach((col) => {
        col.addEventListener("dragover", (e) => { if (!dragId) return; e.preventDefault(); col.classList.add("over"); });
        col.addEventListener("dragleave", (e) => { if (!col.contains(e.relatedTarget)) col.classList.remove("over"); });
        col.addEventListener("drop", (e) => { e.preventDefault(); col.classList.remove("over"); const id = dragId; dragId = null; if (id) moveTo(id, col.dataset.col); });
      });
    }
    async function moveTo(id, status, after) {
      const a = J.forEntreprise().find((x) => x.id === id); if (!a || a.ent.status === status) return;
      const done = () => { ctx.refreshChrome(); draw(); if (after) after(); };
      if (status === "entretien" || status === "retenue") return bookModal(ctx, a, status, done);
      if (status === "non_retenue") return decide(a, done);
      const r = J.entUpdate(id, status); if (!r.ok) return ctx.toast(r.err, "err");
      ctx.toast(`${a.student ? a.student.name : "Candidature"} · ${J.ENT_ST[status]}`); done();
    }
    function decide(a, done) {
      const m = ctx.modal(`<h3>Ne pas retenir ce candidat ?</h3>
        <p>${esc(a.student ? a.student.name : "")} · ${esc(a.offer.titre)}. Le candidat est prévenu avec bienveillance. Vous pouvez ajouter un retour personnalisé.</p>
        <div class="field" style="margin-top:12px"><label for="dMsg">Retour au candidat <span style="color:var(--smoke)">(facultatif)</span></label><textarea class="input" id="dMsg" rows="3" style="min-height:80px"></textarea></div>
        <div class="actions"><button type="button" class="btn btn-quiet" data-close>Annuler</button><button type="button" class="btn btn-danger" id="dOk">Confirmer</button></div>`);
      m.el.querySelector("#dOk").onclick = () => {
        const r = J.entUpdate(a.id, "non_retenue", { message: m.el.querySelector("#dMsg").value.trim() });
        if (!r.ok) return ctx.toast(r.err, "err");
        m.close(); ctx.toast("Décision envoyée au candidat"); done();
      };
    }
    function detail(id) {
      const a = J.forEntreprise().find((x) => x.id === id); if (!a) return;
      const ro = a.withdrawn;
      const iv = a.ent.interview;
      const dossier = `${a.withdrawn ? `<div class="decision-sum neutral">${esc(a.closed_reason || "Le candidat a retiré sa candidature.")}</div>` : ""}
        <div class="blk"><h5>Statut</h5><div class="stseg">${Object.entries(J.ENT_ST).map(([k, l]) => `<button type="button" data-st="${k}" aria-pressed="${a.ent.status === k}" ${ro ? "disabled" : ""}>${l}</button>`).join("")}</div></div>
        ${["entretien", "retenue"].includes(a.ent.status) && iv ? rdvBox(ctx, a, true) : ""}
        ${offerMini(a, ctx)}
        ${a.stage_code ? `<div class="iv-box">${ic("key")}<div style="flex:1"><b>Stage académique autorisé · ${esc(a.stage_code.university || "")}</b>Code <span class="mono">${esc(a.stage_code.code)}</span> · vaut lettre officielle de stage · ${a.stage_code.status === "validated_and_locked" ? "verrouillé (admission validée)" : `${a.stage_code.uses}/${a.stage_code.max} entreprises`}<div style="margin-top:8px"><button type="button" class="lnk" data-sletter="${a.stage_code.id}">Voir la lettre de stage</button></div><p style="margin:6px 0 0;font-size:12px;color:var(--slate)">« Retenu par l’entreprise » vaut validation de l’admission : le code sera verrouillé et les autres candidatures liées seront clôturées.</p></div></div>` : ""}
        <div class="blk"><h5>${a.stage_code ? "Étape Coordination (validée par le code de stage)" : "Vérifié par la Coordination STEP-Up"}</h5>
          ${a.coord.message_entreprise ? `<p class="letter" style="border-left-color:var(--ok)">${esc(a.coord.message_entreprise)}</p>` : ""}
          <ul class="chk ro" style="margin-top:10px">${Object.entries(J.CHECKS).map(([k, l]) => `<li class="${a.coord.checklist[k] ? "" : "no"}">${ic(a.coord.checklist[k] ? "check" : "x")}${l}</li>`).join("")}</ul>
          <p style="font-size:12px;color:var(--slate);margin:8px 0 0">Transmise le ${ctx.fmtLong(a.coord.reviewed_at)}</p></div>
        <div class="blk"><h5>Lettre de motivation</h5><p class="letter">${esc(a.letter)}</p></div>
        <div class="field"><label for="eNote">Note privée <span style="color:var(--smoke)">(visible par votre entreprise uniquement)</span></label><textarea class="input" id="eNote" rows="3" style="min-height:80px" placeholder="Impressions, points à vérifier en entretien…">${esc(a.ent.note)}</textarea><span class="hint" id="eNoteSt"></span></div>`;
      const d = tabbedDrawer(ctx, "Candidature", candHead(a, ctx, `<span class="tag tn-${ENT_TONE[a.ent.status]}">${J.ENT_ST[a.ent.status]}</span><span class="tag plain">${esc(a.ref)}</span>`),
        [{ label: "Dossier", html: dossier }, { label: "CV", html: cvPanel(a, ctx) }, { label: `Historique (${a.history.length})`, html: timeline(a, ctx) }],
        `<button type="button" class="btn btn-quiet" id="mC">${ic("mail")}Écrire à la Coordination</button><button type="button" class="btn btn-ghost" id="mS">${ic("mail")}Écrire au candidat</button><button type="button" class="btn btn-primary" data-close>Fermer</button>`);
      const el = d.el, reopen = () => { d.close(); setTimeout(() => detail(id), 380); };
      el.querySelectorAll("[data-st]").forEach((b) => b.onclick = () => moveTo(id, b.dataset.st, reopen));
      const ive = el.querySelector("#ivEdit"); if (ive) ive.onclick = () => bookModal(ctx, a, a.ent.status, () => { draw(); reopen(); });
      const ics = el.querySelector("[data-ics]"); if (ics) ics.onclick = () => downloadIcs(ctx, ics.dataset.ics);
      const sl = el.querySelector("[data-sletter]"); if (sl && window.StageUI) sl.onclick = () => window.StageUI.showLetter(ctx, sl.dataset.sletter);
      let t = 0; el.querySelector("#eNote").addEventListener("input", (e) => { clearTimeout(t); el.querySelector("#eNoteSt").textContent = "…"; t = setTimeout(() => { J.entUpdate(id, null, { note: e.target.value }); el.querySelector("#eNoteSt").textContent = "Note enregistrée"; draw(); }, 600); });
      el.addEventListener("click", (e) => { if (e.target.closest("[data-cvprint]")) printCV(a, ctx); });
      el.querySelector("#mS").onclick = () => a.student && ctx.compose({ to: [a.student.email], subject: `Votre candidature · ${a.offer.titre}` });
      el.querySelector("#mC").onclick = () => ctx.compose({ to: ["coordination@stepup.example"], subject: `Candidature ${a.ref} · ${a.offer.titre}` });
    }
    draw();
    if (q.get("id")) detail(q.get("id"));
  }

  /* ═════════════ ÉTUDIANT ═════════════ */
  function student(v, q, ctx) {
    const { SU, esc, ic } = ctx, J = SU.Jobs; CONTRATS = J.CONTRATS;
    let tab = q.get("tab") || "offres", ctf = "";
    const myRank = (SU.Ref.level(SU.current().niveau) || { rank: -1 }).rank;
    v.innerHTML = `<div class="ph"><div><span class="eyebrow">Espace étudiant</span><h1>Offres et candidatures</h1><p>Chaque candidature est vérifiée par la Coordination STEP-Up avant d’être transmise à l’entreprise, avec votre CV en ligne.</p></div></div>
      <div id="scp"></div><div class="jtabs" role="tablist" id="st"></div><div id="sb"></div>`;
    function draw() {
      if (window.StageUI) { const p = v.querySelector("#scp"); p.innerHTML = window.StageUI.studentPanel(ctx); window.StageUI.bindStudentPanel(p, ctx); }
      const mine = J.mine(), live = mine.filter((a) => !a.withdrawn), todo = live.filter((a) => a.coord.status === "complement").length;
      v.querySelector("#st").innerHTML = `<button type="button" role="tab" data-t="offres" aria-selected="${tab === "offres"}">Offres disponibles<em>${J.offers().length}</em></button><button type="button" role="tab" data-t="mine" aria-selected="${tab === "mine"}">Mes candidatures<em class="${todo && tab !== "mine" ? "hot" : ""}">${live.length}</em></button>`;
      v.querySelectorAll("#st [data-t]").forEach((b) => b.onclick = () => { tab = b.dataset.t; draw(); });
      const box = v.querySelector("#sb");
      if (tab === "offres") {
        const OF = J.offers().filter((o) => !ctf || o.contrat === ctf);
        box.innerHTML = `<div class="chips-f" role="group" aria-label="Type de contrat"><button type="button" data-ct="" aria-pressed="${!ctf}">Toutes</button>${Object.entries(CONTRATS).map(([k, l]) => `<button type="button" data-ct="${k}" aria-pressed="${ctf === k}">${l}</button>`).join("")}</div>
          <div class="ofr-grid">${OF.length ? OF.map((o, i) => {
          const a = live.find((x) => x.offer_id === o.id), s = a && J.studentStatus(a), lv = SU.Ref.level(o.niveau_min);
          return `<article class="ofr" style="animation-delay:${i * 60}ms"><div class="tags"><span class="tag role">${CONTRATS[o.contrat] || o.contrat}</span>${o.secteur ? `<span class="tag plain">${esc(o.secteur)}</span>` : ""}</div>
            <h3>${esc(o.titre)}</h3><div class="co">${esc(o.entreprise)} · ${esc(place(ctx, o))}${o.salaire ? " · " + esc(o.salaire) : ""}</div>
            ${lv ? `<div class="co" style="font-size:13px">Niveau minimum : ${esc(lv.label)}${myRank >= 0 && myRank < lv.rank ? ` <span class="tag tn-warn" style="margin-left:4px">Au-dessus de votre niveau</span>` : ""}</div>` : ""}
            ${(o.filieres || []).length ? `<div class="tags">${o.filieres.map((f) => `<span class="tag plain" style="background:var(--mist)">${esc(f)}</span>`).join("")}</div>` : ""}
            <details><summary>Missions et profil recherché</summary><p>${esc(o.desc)}${o.profil ? "\n\n" + esc(o.profil) : ""}</p></details>
            <div class="act">${a ? `<span class="tag tn-${s.tone}">${esc(s.label)}</span><button type="button" class="lnk" data-follow>Voir le suivi</button>` : `<button type="button" class="btn btn-primary btn-sm" data-apply="${o.id}">Postuler</button>`}</div>
            <div class="meta"><span>Réf. ${esc(o.ref)}</span><span>Jusqu’au <b>${day(o.limite)}</b></span></div></article>`;
        }).join("") : `<div class="empty">${ic("bag")}<div>Aucune offre de ce type pour le moment.</div></div>`}</div>`;
        box.querySelectorAll("[data-ct]").forEach((b) => b.onclick = () => { ctf = b.dataset.ct; draw(); });
        box.querySelectorAll("[data-apply]").forEach((b) => b.onclick = () => apply(J.offers().find((o) => o.id === b.dataset.apply)));
        box.querySelectorAll("[data-follow]").forEach((b) => b.onclick = () => { tab = "mine"; draw(); });
      } else {
        box.innerHTML = mine.length ? `<div style="display:grid;gap:12px">${mine.map((a, i) => {
          const s = J.studentStatus(a), iv = a.ent.interview;
          const bad = a.coord.status === "refusee" || a.ent.status === "non_retenue";
          const stepper = `<ol class="stp">${STEPS.map((l, k) => `<li class="${a.withdrawn ? "" : bad && k === s.step ? "bad" : k < s.step || (k === s.step && s.step === 5) ? "done" : k === s.step ? "cur" : ""}">${l}</li>`).join("")}</ol>`;
          const canWithdraw = !a.withdrawn && a.coord.status !== "refusee" && !["retenue", "non_retenue"].includes(a.ent.status);
          return `<article class="app" style="animation-delay:${i * 60}ms"><div class="app-h"><div><h3>${esc(a.offer.titre)}</h3><small>${esc(a.entreprise ? a.entreprise.name : "")} · ${esc(a.ref)} · envoyée ${since(a.submitted_at)}</small></div><span class="tag tn-${s.tone}">${esc(s.label)}</span></div>
            ${a.withdrawn ? (a.closed_reason ? `<div class="alert info">${ic("pulse")}<span>${esc(a.closed_reason)}</span></div>` : "") : stepper}
            ${a.stage_code ? `<p style="margin:0;font-size:13px;color:var(--slate)">${ic("key")} Stage académique · code <span class="mono">${esc(a.stage_code.code)}</span> (${esc(a.stage_code.university || "")}) · étape Coordination validée automatiquement</p>` : ""}
            ${a.coord.status === "complement" && !a.withdrawn ? `<div class="alert info">${ic("pen")}<span><b style="font-weight:400">La Coordination vous demande un complément :</b><br>${esc(a.coord.motif)}</span></div>` : ""}
            ${a.coord.status === "refusee" ? `<div class="alert err">${ic("x")}<span>Candidature non transmise : ${esc(a.coord.motif)}</span></div>` : ""}
            ${["entretien", "retenue"].includes(a.ent.status) && iv ? rdvBox(ctx, a, false) : ""}
            ${a.ent.status === "retenue" ? `<div class="alert ok">${ic("check")}<span>Félicitations ! ${esc(a.entreprise ? a.entreprise.name : "L’entreprise")} a retenu votre candidature. La Coordination vous contacte pour la convention.</span></div>` : ""}
            <div class="acts">${a.coord.status === "complement" && !a.withdrawn ? `<button type="button" class="btn btn-primary btn-sm" data-fix="${a.id}">Compléter et renvoyer</button>` : ""}
              <button type="button" class="btn btn-quiet btn-sm" data-hist="${a.id}">Historique</button>
              ${canWithdraw ? `<button type="button" class="btn btn-quiet btn-sm" data-wd="${a.id}" style="color:var(--err)">Retirer</button>` : ""}</div></article>`;
        }).join("")}</div>` : `<div class="empty">${ic("inbox")}<div>Vous n’avez pas encore postulé. <button type="button" class="lnk" id="goOff">Voir les offres</button></div></div>`;
        const go = box.querySelector("#goOff"); if (go) go.onclick = () => { tab = "offres"; draw(); };
        box.querySelectorAll("[data-fix]").forEach((b) => b.onclick = () => apply(null, mine.find((a) => a.id === b.dataset.fix)));
        box.querySelectorAll("[data-ics]").forEach((b) => b.onclick = () => downloadIcs(ctx, b.dataset.ics));
        box.querySelectorAll("[data-hist]").forEach((b) => b.onclick = () => { const a = mine.find((x) => x.id === b.dataset.hist); ctx.modal(`<h3>Historique · ${esc(a.ref)}</h3><div style="margin-top:16px">${timeline(a, ctx)}</div><div class="actions"><button type="button" class="btn btn-primary" data-close>Fermer</button></div>`); });
        box.querySelectorAll("[data-wd]").forEach((b) => b.onclick = async () => {
          if (!(await ctx.confirmBox("Retirer cette candidature ?", "La Coordination et l’entreprise ne pourront plus la traiter. Vous pourrez postuler à nouveau à cette offre.", "Retirer", true))) return;
          const r = J.withdraw(b.dataset.wd); ctx.toast(r.ok ? "Candidature retirée" : r.err, r.ok ? "" : "err"); draw();
        });
      }
    }
    function apply(o, fix) {
      const cv = SU.CV.mine(), cvOk = !!(cv.updated_at && cv.personal.title);
      const off = fix ? fix.offer : o;
      const m = ctx.modal(`<h3>${fix ? "Compléter ma candidature" : "Postuler"}</h3>
        <div class="offer-mini" style="margin-top:14px"><b>${esc(off.titre)}</b><span>${esc(fix ? (fix.entreprise ? fix.entreprise.name : "") : off.entreprise)} · ${esc(off.lieu)} · réf. ${esc(off.ref)}</span></div>
        ${fix ? `<div class="alert info" style="margin-top:14px">${ic("pen")}<span>${esc(fix.coord.motif)}</span></div>` : ""}
        <div class="field" style="margin-top:16px"><label for="aL">Lettre de motivation</label><textarea class="input" id="aL" rows="7" placeholder="Présentez votre motivation et vos atouts pour ce poste.">${esc(fix ? fix.letter : "")}</textarea><span class="counter" id="aC"></span></div>
        <div class="cv-attach" style="margin-top:12px">${ic("id")}<div style="flex:1"><b>Votre CV STEP-Up sera joint</b>${cvOk ? `Version ${cv.version || 0}, mise à jour ${since(cv.updated_at)}. La version la plus récente est toujours transmise.` : `<span style="color:var(--warn)">Votre CV en ligne est incomplet : la Coordination risque de demander un complément.</span>`}</div><a class="btn btn-quiet btn-sm" href="#/cv">${cvOk ? "Vérifier" : "Compléter"}</a></div>
        ${!fix && off.contrat === "STAGE_ACA" ? `<div id="aCode" style="margin-top:14px"></div>` : ""}
        ${fix ? "" : `<label class="check" style="margin-top:14px"><input type="checkbox" id="aOk">${off.contrat === "STAGE_ACA" ? "J’accepte que ma candidature, mon CV et ma lettre de stage soient transmis à l’entreprise." : "J’accepte que la Coordination STEP-Up vérifie ma candidature et la transmette à l’entreprise avec mon CV."}</label>`}
        <div id="aE"></div>
        <div class="actions"><button type="button" class="btn btn-quiet" data-close>Annuler</button><button type="button" class="btn btn-primary" id="aGo">${fix ? "Renvoyer à la Coordination" : "Envoyer ma candidature"}</button></div>`);
      const L = m.el.querySelector("#aL"), C = m.el.querySelector("#aC");
      const count = () => { const n = L.value.trim().length; C.textContent = n < 100 ? `${n} / 100 caractères minimum` : `${n} caractères`; C.classList.toggle("ok", n >= 100); };
      L.addEventListener("input", count); count();
      const cf = !fix && off.contrat === "STAGE_ACA" && window.StageUI ? window.StageUI.codeField(m.el.querySelector("#aCode"), ctx, off) : null;
      m.el.querySelector("#aGo").onclick = () => {
        const err = (t) => (m.el.querySelector("#aE").innerHTML = `<div class="alert err" style="margin-top:12px">${esc(t)}</div>`);
        if (cf && !cf.ok()) { cf.focus(); return err("Code d’autorisation de stage académique invalide ou manquant."); }
        if (!fix && !m.el.querySelector("#aOk").checked) return err("Cochez l’autorisation de transmission.");
        const r = fix ? J.resubmit(fix.id, L.value) : J.apply(off.id, L.value, cf && cf.get());
        if (!r.ok) return err(r.err);
        m.close(); ctx.toast(fix ? "Complément envoyé à la Coordination" : r.auto ? "Code accepté · candidature transmise directement à l’entreprise" : "Candidature envoyée · vérification par la Coordination"); tab = "mine"; ctx.refreshChrome(); draw();
      };
    }
    draw();
  }

  /* ═════════════ ENTREPRISE · MES OFFRES (créer, modifier, publier, clôturer) ═════════════ */
  const OFF_ST = { brouillon: ["Brouillon", "neutral"], publiee: ["Publiée", "ok"], cloturee: ["Clôturée", "err"] };
  function offers(v, q, ctx) {
    const { SU, esc, ic } = ctx, J = SU.Jobs; CONTRATS = J.CONTRATS;
    let tab = q.get("tab") || "all";
    v.innerHTML = `<div class="ph"><div><span class="eyebrow">Entreprise partenaire</span><h1>Mes offres</h1><p>Créez vos offres d’emploi et de stage, publiez-les, puis clôturez-les une fois le recrutement terminé.</p></div>
      <button class="btn btn-primary" id="newOff">${ic("plus")}Nouvelle offre</button></div><div class="jtabs" role="tablist" id="ot"></div><div id="ob"></div>`;
    v.querySelector("#newOff").onclick = () => editor(null);
    function draw() {
      const all = J.myOffers().sort((a, b) => (b.updated_at || b.created_at || "").localeCompare(a.updated_at || a.created_at || ""));
      const n = (k) => (k === "all" ? all.length : all.filter((o) => o.statut === k).length);
      v.querySelector("#ot").innerHTML = [["all", "Toutes"], ["publiee", "Publiées"], ["brouillon", "Brouillons"], ["cloturee", "Clôturées"]].map(([k, l]) => `<button type="button" role="tab" data-t="${k}" aria-selected="${tab === k}">${l}<em>${n(k)}</em></button>`).join("");
      v.querySelectorAll("#ot [data-t]").forEach((b) => b.onclick = () => { tab = b.dataset.t; draw(); });
      const L = all.filter((o) => tab === "all" || o.statut === tab), today = new Date().toISOString().slice(0, 10);
      v.querySelector("#ob").innerHTML = L.length ? `<div class="ofr-grid">${L.map((o, i) => {
        const s = J.offerStats(o.id), expired = o.statut === "publiee" && o.limite && o.limite < today, lv = SU.Ref.level(o.niveau_min);
        return `<article class="ofr" style="animation-delay:${i * 50}ms"><div class="tags"><span class="tag tn-${OFF_ST[o.statut][1]}">${OFF_ST[o.statut][0]}</span><span class="tag role">${CONTRATS[o.contrat] || "Contrat à préciser"}</span>${expired ? `<span class="tag tn-warn">Date limite dépassée</span>` : ""}</div>
          <h3>${esc(o.titre)}</h3><div class="co">${esc(place(ctx, o) || "Lieu à préciser")} · ${lv ? esc(lv.label) : "niveau à préciser"}</div>
          <div class="ostats"><span><b>${s.total}</b>candidatures</span><span><b>${s.transmises}</b>transmises</span><span><b>${s.retenues}</b>retenues</span></div>
          <div class="act">
            ${o.statut !== "cloturee" ? `<button type="button" class="btn btn-ghost btn-sm" data-ed="${o.id}">${ic("pen")}Modifier</button>` : ""}
            ${o.statut === "brouillon" ? `<button type="button" class="btn btn-primary btn-sm" data-pub="${o.id}">Publier</button>` : ""}
            ${o.statut === "publiee" ? `<button type="button" class="btn btn-quiet btn-sm" data-close-o="${o.id}">Clôturer</button>` : ""}
            ${o.statut === "cloturee" ? `<button type="button" class="btn btn-quiet btn-sm" data-reopen="${o.id}">Rouvrir</button>` : ""}
            <button type="button" class="btn btn-quiet btn-sm" data-dup="${o.id}">Dupliquer</button>
            ${s.total ? `<a class="btn btn-quiet btn-sm" href="#/candidatures?offer=${o.id}">Candidatures</a>` : ""}
            ${o.statut === "brouillon" && !s.total ? `<button type="button" class="btn btn-quiet btn-sm" data-del="${o.id}" style="color:var(--err)">Supprimer</button>` : ""}</div>
          <div class="meta"><span>Réf. ${esc(o.ref)}</span><span>${o.limite ? `Jusqu’au <b>${day(o.limite)}</b>` : "Sans date limite"}</span></div></article>`;
      }).join("")}</div>` : `<div class="empty">${ic("bag")}<div>Aucune offre ici. <button type="button" class="lnk" id="firstOff">Créer une offre</button></div></div>`;
      const fo = v.querySelector("#firstOff"); if (fo) fo.onclick = () => editor(null);
      const act = (sel, fn) => v.querySelectorAll(sel).forEach((b) => b.onclick = () => fn(Object.values(b.dataset)[0]));
      act("[data-ed]", (id) => editor(J.myOffers().find((o) => o.id === id)));
      act("[data-pub]", (id) => { const r = J.setOfferStatus(id, "publiee"); if (!r.ok) { ctx.toast(r.err, "err"); editor(J.myOffers().find((o) => o.id === id)); return; } ctx.toast("Offre publiée · visible par les étudiants"); draw(); });
      act("[data-close-o]", async (id) => { if (await ctx.confirmBox("Clôturer cette offre ?", "Les étudiants ne pourront plus postuler. Les candidatures déjà reçues restent traitables.", "Clôturer")) { J.setOfferStatus(id, "cloturee"); ctx.toast("Offre clôturée"); draw(); } });
      act("[data-reopen]", (id) => { const r = J.setOfferStatus(id, "publiee"); ctx.toast(r.ok ? "Offre rouverte" : r.err, r.ok ? "" : "err"); draw(); });
      act("[data-dup]", (id) => { const o = J.myOffers().find((x) => x.id === id); editor(Object.assign({}, o, { id: null, titre: o.titre + " (copie)", statut: "brouillon", limite: "" })); });
      act("[data-del]", async (id) => { if (await ctx.confirmBox("Supprimer ce brouillon ?", "Cette action est irréversible.", "Supprimer", true)) { const r = J.deleteOffer(id); ctx.toast(r.ok ? "Brouillon supprimé" : r.err, r.ok ? "" : "err"); draw(); } });
    }
    function editor(o) {
      const isNew = !o || !o.id, me = SU.current(); o = o || { contrat: "", pays: me.pays || "CD", ville: me.ville || "", filieres: [], statut: "brouillon" };
      const min = new Date(Date.now() + 864e5).toISOString().slice(0, 10);
      const d = ctx.drawer(isNew ? "Nouvelle offre" : "Modifier l’offre", `
        <div class="field"><label for="oT">Titre du poste <span class="cb-req">*</span></label><input class="input" id="oT" value="${esc(o.titre || "")}" placeholder="Ex. Assistant(e) comptable"></div>
        <div class="field"><span class="flabel">Type de contrat / opportunité <span class="cb-req">*</span></span><div class="ctype" role="radiogroup">${Object.entries(CONTRATS).map(([k, l]) => `<label><input type="radio" name="oC" value="${k}" ${o.contrat === k ? "checked" : ""}><b>${l}</b><small>${{ CDI: "Contrat à durée indéterminée", CDD: "Contrat à durée déterminée", STAGE_ACA: "Validation du cursus (volet 2A)", STAGE_PRO: "Immersion et pré-embauche (volet 2B)", PREMIER: "Réservé aux jeunes diplômés" }[k]}</small></label>`).join("")}</div></div>
        <div class="field"><label for="oD">Description détaillée <span class="cb-req">*</span></label><textarea class="input" id="oD" rows="6" placeholder="Missions, environnement, conditions…">${esc(o.desc || "")}</textarea><span class="counter" id="oDc"></span></div>
        <div class="field"><label for="oP">Profil recherché</label><textarea class="input" id="oP" rows="3" style="min-height:80px">${esc(o.profil || "")}</textarea></div>
        <div id="oL"></div><div id="oF"></div><div id="oG"></div>
        <div class="grid2"><div class="field"><label for="oLim">Date limite de candidature <span class="cb-req">*</span></label><input class="input" type="date" id="oLim" min="${min}" value="${esc(o.limite || "")}"></div>
          <div class="field"><label for="oS">Rémunération <span style="color:var(--smoke)">(facultatif)</span></label><input class="input" id="oS" value="${esc(o.salaire || "")}" placeholder="Ex. 650 à 800 USD / mois"></div></div>
        <div id="oErr"></div>`,
        `<span class="tag tn-${OFF_ST[o.statut || "brouillon"][1]}" style="margin-right:auto">${OFF_ST[o.statut || "brouillon"][0]}</span><button type="button" class="btn btn-quiet" data-close>Annuler</button>${o.statut === "publiee" ? `<button type="button" class="btn btn-primary" id="oSave">Enregistrer les modifications</button>` : `<button type="button" class="btn btn-ghost" id="oSave">Enregistrer le brouillon</button><button type="button" class="btn btn-primary" id="oPub">Publier l’offre</button>`}`);
      d.el.classList.add("wide");
      const R = window.SURef, el = d.el, $ = (s) => el.querySelector(s);
      const lvl = R.IncrementalSelect($("#oL"), { label: "Niveau d’étude minimum requis", required: true, value: o.niveau_min || null, items: SU.Ref.levels().map((l) => ({ value: l.id, label: l.label, hint: l.hint, keys: l.keys })) });
      const fil = R.AssistedInput($("#oF"), { label: "Filières ciblées", required: true, multiple: true, value: o.filieres || [], source: () => SU.Ref.fields().map((f) => f.name), placeholder: "Ajoutez une ou plusieurs filières…", hint: "Choisissez dans la liste ou ajoutez une filière (elle sera normalisée)." });
      const loc = R.CountryCitySelect($("#oG"), { country: o.pays || "CD", city: o.ville || o.lieu || "", required: true, labels: { country: "Pays du poste", city: "Ville" } });
      const cnt = () => { const n = $("#oD").value.trim().length; $("#oDc").textContent = n < 50 ? `${n} / 50 caractères minimum` : `${n} caractères`; $("#oDc").classList.toggle("ok", n >= 50); };
      $("#oD").addEventListener("input", cnt); cnt();
      const data = () => { const c = el.querySelector("[name=oC]:checked"), g = loc.get(); return { id: isNew ? null : o.id, titre: $("#oT").value, contrat: c ? c.value : "", desc: $("#oD").value, profil: $("#oP").value, niveau_min: lvl.get(), filieres: fil.get(), pays: g.country, ville: g.city, limite: $("#oLim").value, salaire: $("#oS").value }; };
      const go = (publish) => {
        if (publish || o.statut === "publiee") { [lvl.validate(), fil.validate(), loc.validate()]; }
        const r = J.saveOffer(data(), publish);
        if (!r.ok) { $("#oErr").innerHTML = `<div class="alert err">${esc(r.err)}</div>`; $("#oErr").scrollIntoView({ block: "nearest", behavior: "smooth" }); return; }
        d.close(); ctx.toast(publish ? "Offre publiée · visible par les étudiants" : o.statut === "publiee" ? "Offre mise à jour" : "Brouillon enregistré"); if (publish) tab = "publiee"; draw();
      };
      $("#oSave").onclick = () => go(false);
      const pb = $("#oPub"); if (pb) pb.onclick = () => go(true);
      setTimeout(() => $("#oT").focus(), 120);
    }
    draw();
    if (q.get("new")) editor(null);
  }

  /* ═════════════ AGENDA (entreprise, étudiant, Coordination) ═════════════ */
  function agenda(v, q, ctx) {
    const { SU, esc, ic } = ctx, me = SU.current();
    let view = new Date(), sel = null;
    const role = me.role;
    v.innerHTML = `<div class="ph"><div><span class="eyebrow">${role === "etudiant" ? "Espace étudiant" : role === "entreprise" ? "Entreprise partenaire" : "Coordination"}</span><h1>${role === "etudiant" ? "Mes rendez-vous" : "Agenda des rendez-vous"}</h1>
      <p>${role === "etudiant" ? "Entretiens et convocations fixés par les entreprises. Ajoutez-les à votre agenda personnel." : role === "entreprise" ? "Entretiens et convocations planifiés avec vos candidats. Partagés automatiquement avec chaque candidat." : "Tous les rendez-vous planifiés par les entreprises."}</p></div></div>
      <div class="ag"><aside class="ag-cal card"><div class="bk-mh"><button type="button" class="mini" data-mv="-1" aria-label="Mois précédent">‹</button><b id="agM"></b><button type="button" class="mini" data-mv="1" aria-label="Mois suivant">›</button></div>
        <div class="bk-dow">${["L", "M", "M", "J", "V", "S", "D"].map((d) => `<span>${d}</span>`).join("")}</div><div class="bk-days" id="agD"></div>
        <button type="button" class="lnk" id="agAll" style="margin-top:12px;font-size:13px" hidden>Voir tous les rendez-vous</button></aside>
        <section id="agL"></section></div>`;
    function all() { return SU.Agenda.mine().filter((r) => r.status !== "remplace"); }
    function cal() {
      const R = all().filter((r) => r.status === "confirme"), y = view.getFullYear(), mo = view.getMonth(), first = new Date(y, mo, 1), off = (first.getDay() + 6) % 7, n = new Date(y, mo + 1, 0).getDate(), today = iso(new Date());
      v.querySelector("#agM").textContent = first.toLocaleDateString("fr-FR", { month: "long", year: "numeric" });
      let h = ""; for (let i = 0; i < off; i++) h += "<span></span>";
      for (let d = 1; d <= n; d++) { const ds = `${y}-${pad2(mo + 1)}-${pad2(d)}`, k = R.filter((r) => r.date === ds); h += `<button type="button" data-d="${ds}" class="${ds === sel ? "on" : ""} ${ds === today ? "today" : ""}" aria-pressed="${ds === sel}">${d}${k.length ? `<i class="${k.some((r) => r.kind === "convocation") ? "c" : "e"}"></i>` : ""}</button>`; }
      v.querySelector("#agD").innerHTML = h; v.querySelector("#agAll").hidden = !sel;
    }
    function list() {
      const today = iso(new Date()), A = all().filter((r) => !sel || r.date === sel);
      const up = A.filter((r) => r.date >= today && r.status === "confirme"), past = A.filter((r) => r.date < today || r.status === "annule");
      const card = (r, i) => `<article class="rdv ${r.status === "annule" ? "off" : ""} k-${r.kind}" style="animation-delay:${i * 40}ms">
        <div class="rdv-t"><b>${esc(r.start)}</b><span>${esc(r.end)}</span></div>
        <div class="rdv-b"><div class="tags"><span class="tag ${r.kind === "convocation" ? "tn-ok" : "tn-info"}">${r.kind === "convocation" ? "Convocation · retenu" : "Entretien"}</span>${r.status === "annule" ? `<span class="tag tn-err">Annulé</span>` : ""}<span class="tag plain">${esc(r.ref || "")}</span></div>
          <h3>${esc(role === "etudiant" ? r.entreprise : r.student)}</h3><small>${esc(r.offer || "")}${role === "coordination" || role === "superadmin" ? " · " + esc(r.entreprise) : ""}</small>
          <p class="rdv-l">${r.mode === "visio" ? `${ic("ext")}<a href="${esc(r.lieu.lien)}" target="_blank" rel="noopener">${esc(r.lieu.lien)}</a>` : `${ic("home")}${esc(r.lieu.adresse)}${r.lieu.salle ? " · " + esc(r.lieu.salle) : ""}<br>${ic("user")}${esc(r.lieu.contact)}${r.lieu.contact_tel ? " · " + esc(r.lieu.contact_tel) : ""}`}</p>
          <details><summary>Note de convocation</summary><p style="white-space:pre-wrap">${esc(r.note)}</p></details>
          ${r.status === "annule" ? `<p style="font-size:13px;color:var(--err)">Motif : ${esc(r.cancel_motif || "")}</p>` : `<div class="act"><button type="button" class="btn btn-ghost btn-sm" data-ics="${r.id}">${ic("dl")}Ajouter à mon agenda (.ics)</button>${role !== "etudiant" && r.date >= today ? `<button type="button" class="btn btn-quiet btn-sm" data-cancel="${r.id}">Annuler</button>` : ""}${role === "entreprise" ? `<a class="btn btn-quiet btn-sm" href="#/candidatures?id=${r.application_id}">Candidature</a>` : role === "etudiant" ? `<a class="btn btn-quiet btn-sm" href="#/emplois?tab=mine">Suivi</a>` : ""}</div>`}</div></article>`;
      const group = (L) => { const by = {}; L.forEach((r) => (by[r.date] = by[r.date] || []).push(r)); return Object.entries(by).map(([d, rs]) => `<div class="ag-day"><h4>${new Date(d + "T12:00").toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}</h4>${rs.map(card).join("")}</div>`).join(""); };
      v.querySelector("#agL").innerHTML = (up.length ? group(up) : `<div class="empty">${ic("pulse")}<div>${sel ? "Aucun rendez-vous ce jour." : "Aucun rendez-vous à venir."}</div></div>`) +
        (past.length ? `<details class="ag-past"><summary>Rendez-vous passés ou annulés (${past.length})</summary>${group(past.slice().reverse())}</details>` : "");
      v.querySelectorAll("[data-ics]").forEach((b) => b.onclick = () => downloadIcs(ctx, b.dataset.ics));
      v.querySelectorAll("[data-cancel]").forEach((b) => b.onclick = () => {
        const m = ctx.modal(`<h3>Annuler ce rendez-vous ?</h3><p>Le candidat est prévenu dans sa messagerie STEP-Up.</p><div class="field" style="margin-top:12px"><label for="cM">Motif <span class="cb-req">*</span></label><textarea class="input" id="cM" rows="3" style="min-height:70px"></textarea></div><div id="cE"></div>
          <div class="actions"><button type="button" class="btn btn-quiet" data-close>Retour</button><button type="button" class="btn btn-danger" id="cOk">Annuler le rendez-vous</button></div>`);
        m.el.querySelector("#cOk").onclick = () => { const r = SU.Agenda.cancel(b.dataset.cancel, m.el.querySelector("#cM").value); if (!r.ok) { m.el.querySelector("#cE").innerHTML = `<div class="alert err" style="margin-top:10px">${esc(r.err)}</div>`; return; } m.close(); ctx.toast("Rendez-vous annulé · candidat prévenu"); cal(); list(); };
      });
    }
    v.querySelectorAll("[data-mv]").forEach((b) => b.onclick = () => { view = new Date(view.getFullYear(), view.getMonth() + +b.dataset.mv, 1); cal(); });
    v.querySelector("#agD").addEventListener("click", (e) => { const b = e.target.closest("[data-d]"); if (b) { sel = sel === b.dataset.d ? null : b.dataset.d; cal(); list(); } });
    v.querySelector("#agAll").onclick = () => { sel = null; cal(); list(); };
    const first = all().find((r) => r.date >= iso(new Date()) && r.status === "confirme"); if (first) view = new Date(first.date + "T12:00");
    cal(); list();
  }

  window.JobsUI = { student, coord, entreprise, offers, agenda, bookModal };
})();
