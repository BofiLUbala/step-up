/* ─────────────────────────────────────────────────────────────
   STEP-Up · Cohorte 1
     CohorteUI.student(v, q, ctx) → formulaire officiel (sections A à F + pièces), brouillon auto, dépôt
     CohorteUI.coord(v, q, ctx)   → présélection, grille de notation /100, mobilité, délibération
   Conforme au document « Cohorte 1 » : formulaire officiel + grille de sélection.
   ───────────────────────────────────────────────────────────── */
(function () {
  const STEPS = [["deposee", "Dépôt"], ["preselection", "Présélection documentaire"], ["entretien", "Entretien & test pratique"], ["deliberation", "Délibération"]];
  const ORDER = { brouillon: -1, deposee: 0, preselection: 1, entretien: 2, deliberation: 3, admis: 4, attente: 4, non_retenu: 4, elimine: 4 };
  const TONE = { brouillon: "neutral", deposee: "info", preselection: "warn", entretien: "info", deliberation: "warn", admis: "ok", attente: "warn", non_retenu: "err", elimine: "err" };
  const LV = { debutant: "Débutant", intermediaire: "Intermédiaire", avance: "Avancé", courant: "Courant", bases: "Bases", aucune: "Aucune notion" };
  const STATUT = { en_cours: "Étudiant en cours de cursus", finaliste: "Étudiant finaliste", jeune_diplome: "Jeune diplômé (moins de 12 mois)" };
  const JOURS = { lun: "Lun", mar: "Mar", mer: "Mer", jeu: "Jeu", ven: "Ven", sam: "Sam" };
  const LANGS = ["Lingala", "Swahili", "Kikongo", "Tshiluba", "Anglais", "Espagnol", "Portugais", "Arabe", "Allemand", "Chinois (mandarin)"];
  const ZONES = ["Afrique", "Europe", "Amérique du Nord", "Amérique latine", "Asie", "Moyen-Orient", "Océanie"];
  const COFI = { oui: "Oui", partiellement: "Partiellement", non: "Non" };
  const SECTIONS = [["A", "Identité et coordonnées"], ["B", "Parcours académique"], ["C", "Volets visés"], ["D", "Compétences et expériences"], ["E", "Stage à l’étranger"], ["F", "Motivation et engagement"], ["P", "Pièces justificatives"], ["R", "Récapitulatif et dépôt"]];
  const getP = (o, p) => p.split(".").reduce((x, k) => (x == null ? x : x[k]), o);
  const setP = (o, p, v) => { const k = p.split("."); let x = o; while (k.length > 1) x = x[k.shift()]; x[k[0]] = v; };
  const day = (s) => (s ? new Date(s.length === 10 ? s + "T12:00" : s).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" }) : "—");

  function stepper(d) {
    const cur = ORDER[d.status], bad = ["non_retenu", "elimine"].includes(d.status);
    return `<ol class="stp stp4">${STEPS.map(([k, l], i) => `<li class="${cur > i || (cur === 4 && !bad) ? "done" : cur === i ? "cur" : bad && i === (d.status === "elimine" ? 1 : 3) ? "bad" : ""}">${l}</li>`).join("")}</ol>`;
  }
  /* lecture seule d'un formulaire (coordination + récapitulatif étudiant) */
  function formView(d, ctx) {
    const { SU, esc } = ctx, C = SU.Cohorte, f = d.form, A = f.A, B = f.B, D = f.D, E = f.E, F = f.F, R = SU.Ref;
    const cn = (iso) => { const c = R.country(iso); return c ? `${R.flag(iso)} ${c.name}` : iso || "—"; };
    const row = (k, v) => `<div><dt>${k}</dt><dd>${v || "<span class='muted'>—</span>"}</dd></div>`;
    const uni = R.university(B.university_id);
    return `<div class="fv">
      <section><h5>A · Identité et coordonnées</h5><dl>${row("Nom complet", esc([A.nom, A.postnom, A.prenom].filter(Boolean).join(" ")))}${row("Sexe", A.sexe === "F" ? "Féminin" : A.sexe === "M" ? "Masculin" : "")}
        ${row("Naissance", esc(day(A.naissance_date)) + " · " + esc(A.naissance_ville || "") + ", " + cn(A.naissance_pays))}${row("Nationalité(s)", (A.nationalites || []).map(cn).join(", "))}
        ${row("Adresse", esc([A.adresse.avenue, A.adresse.numero && "n° " + A.adresse.numero, A.adresse.quartier, A.adresse.commune].filter(Boolean).join(", ")) + " · " + esc(A.ville || "") + ", " + cn(A.pays))}
        ${row("Téléphone / WhatsApp", esc(A.tel))}${row("E-mail", esc(A.email))}${row("Liens", esc(A.liens))}</dl></section>
      <section><h5>B · Parcours académique</h5><dl>${row("Statut", STATUT[B.statut] || "")}${row("Établissement", uni ? esc(uni.name) + (uni.sigle ? " (" + esc(uni.sigle) + ")" : "") + (uni.status !== "validee" ? ` <span class="tag tn-warn">En attente de validation</span>` : "") : "")}
        ${row("Faculté / département", esc(B.faculte))}${row("Filière", esc(B.filiere))}${row("Niveau", esc((R.level(B.niveau) || {}).label || ""))}${row("Promotion", esc((R.promotions().find((p) => p.id === B.promotion) || {}).label || ""))}
        ${row("Année académique", esc(B.annee_acad))}${row("Résultat / mention", esc(B.resultat))}${row("Disponibilité", B.dispo_heures ? esc(B.dispo_heures) + " h / semaine · " + (B.dispo_jours || []).map((j) => JOURS[j]).join(", ") : "")}</dl></section>
      <section><h5>C · Volets visés</h5><dl>${row("Choix principal (1)", f.C.volet1 ? esc(C.VOLETS[f.C.volet1][0]) : "")}${row("Choix secondaire (2)", f.C.volet2 ? esc(C.VOLETS[f.C.volet2][0]) : "")}</dl></section>
      <section><h5>D · Compétences, langues et expériences</h5><dl>${row("Bureautique", LV[D.bureautique])}${row("Collaboratif / digital / IA", LV[D.digital])}${row("Français", LV[D.francais])}${row("Anglais", LV[D.anglais])}
        ${row("Autres langues", esc((D.autres_langues || []).join(", ")))}${row("Expériences", `<span class="pre">${esc(D.experiences)}</span>`)}</dl></section>
      ${C.wantsAbroad(f) ? `<section><h5>E · Stage à l’étranger</h5><dl>${row("Destinations", (E.zones || []).map((z) => (R.country(z) ? cn(z) : esc(z))).join(", "))}${row("Passeport", E.passeport === "oui" ? `Oui · n° ${esc(E.passeport_num)} · expire le ${esc(day(E.passeport_exp))}` : E.passeport === "non" ? "Non (en cours / à faire)" : "")}
        ${row("Cofinancement", COFI[E.cofinancement])}${row("Justification", `<span class="pre">${esc(E.justification)}</span>`)}</dl></section>` : ""}
      <section><h5>F · Motivation et engagement</h5><p class="letter">${esc(F.motivation)}</p><p class="muted" style="font-size:13px;margin-top:8px">${F.honneur ? "✓ Déclaration sur l’honneur acceptée" : "Déclaration non acceptée"} · Fait à ${esc(F.fait_a)} · Signé « Lu et approuvé » : ${esc(F.signature)}</p></section></div>`;
  }

  /* ═════════════ ÉTUDIANT : formulaire officiel ═════════════ */
  function student(v, q, ctx) {
    const { SU, esc, ic, toast } = ctx, C = SU.Cohorte, R = window.SURef;
    let d = C.mine();
    if (d.status !== "brouillon") return summary();
    let f = JSON.parse(JSON.stringify(d.form)), pieces = JSON.parse(JSON.stringify(d.pieces || {})), sec = q.get("s") || "A", timer = 0, comps = {};
    v.innerHTML = `<div class="ph"><div><span class="eyebrow">STEP-Up Program · ${esc(C.name)} · ${esc(C.annee)}</span><h1>Formulaire officiel de candidature</h1><p>Remplissez chaque section ; votre brouillon est enregistré automatiquement. Seuil d’admission : ${C.seuil}/100 (${C.seuil_etranger}/100 pour un stage à l’étranger).</p></div><span class="status" id="cst"><i></i><span>Brouillon</span></span></div>
      <div class="wz"><nav class="wz-nav" id="wzn" aria-label="Sections du formulaire"></nav><section class="wz-main card" id="wzm"></section></div>`;
    const abroad = () => C.wantsAbroad(f);
    function nav() {
      const I = C.formIssues(f, pieces);
      v.querySelector("#wzn").innerHTML = SECTIONS.map(([k, l]) => {
        const off = k === "E" && !abroad(), n = I.filter((x) => x.startsWith(k === "P" ? "Pièce" : k + " ·")).length;
        return `<button type="button" data-s="${k}" class="${sec === k ? "on" : ""} ${off ? "off" : ""}" ${off ? 'aria-disabled="true"' : ""}><span class="wz-k">${k === "P" ? ic("dl") : k === "R" ? ic("check") : k}</span><span>${l}${off ? "<small>Si volet 2C</small>" : ""}</span>${k !== "R" && !off ? (n ? `<em>${n}</em>` : `<i class="ok">${ic("check")}</i>`) : ""}</button>`;
      }).join("");
      v.querySelectorAll("#wzn [data-s]").forEach((b) => b.onclick = () => { if (b.classList.contains("off")) return toast("Section E : uniquement si le « Stage à l’étranger » (2C) est coché en section C."); go(b.dataset.s); });
    }
    function status(kind, t) { const s = v.querySelector("#cst"); s.className = "status " + kind; s.lastElementChild.textContent = t; }
    function changed() { status("dirty", "Modifications non enregistrées"); clearTimeout(timer); timer = setTimeout(persist, 700); }
    function persist() { clearTimeout(timer); if (!document.body.contains(v.querySelector("#wzm"))) return; const r = C.saveDraft(f, pieces); if (r.ok) status("saved", "Brouillon enregistré à " + new Date(r.updated_at).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })); else status("error", r.err); nav(); }
    const T = (path, label, o = {}) => `<div class="field ${o.full ? "full" : ""}"><label for="f_${path}">${label}${o.req ? ' <span class="cb-req">*</span>' : ""}</label>${o.area ? `<textarea class="input" id="f_${path}" data-f="${path}" rows="${o.rows || 4}" placeholder="${esc(o.ph || "")}">${esc(getP(f, path) || "")}</textarea>${o.min ? `<span class="counter" data-cnt="${path}" data-min="${o.min}"></span>` : ""}` : `<input class="input" id="f_${path}" data-f="${path}" type="${o.type || "text"}" value="${esc(getP(f, path) || "")}" placeholder="${esc(o.ph || "")}" ${o.max ? `max="${o.max}"` : ""} ${o.minv != null ? `min="${o.minv}"` : ""}>`}${o.hint ? `<span class="hint">${o.hint}</span>` : ""}</div>`;
    const RAD = (path, label, opts, o = {}) => `<div class="field ${o.full ? "full" : ""}"><span class="flabel">${label}${o.req ? ' <span class="cb-req">*</span>' : ""}</span><div class="seg-r" role="radiogroup">${Object.entries(opts).map(([k, l]) => `<label><input type="radio" name="r_${path}" data-f="${path}" value="${k}" ${getP(f, path) === k ? "checked" : ""}>${l}</label>`).join("")}</div></div>`;
    const slot = (id, full = true) => `<div class="${full ? "full" : ""}" id="${id}"></div>`;
    const SECT = {
      A: () => ({ html: `<div class="wz-g">${T("A.nom", "Nom (en capitales)", { req: true })}${T("A.postnom", "Postnom")}${T("A.prenom", "Prénom", { req: true })}${RAD("A.sexe", "Sexe", { M: "Masculin", F: "Féminin" }, { req: true })}
          ${T("A.naissance_date", "Date de naissance", { req: true, type: "date", max: new Date(Date.now() - 15 * 365 * 864e5).toISOString().slice(0, 10) })}<div></div>${slot("cNais")}${slot("cNat")}
          <div class="full sub"><b>Adresse physique complète</b></div>${slot("cRes")}${T("A.adresse.commune", "Commune", { req: true })}${T("A.adresse.quartier", "Quartier")}${T("A.adresse.avenue", "Avenue", { req: true })}${T("A.adresse.numero", "N°")}
          ${T("A.tel", "Téléphone principal (appel & WhatsApp)", { req: true, type: "tel", ph: "+243" })}${T("A.email", "Adresse e-mail active", { req: true, type: "email" })}
          ${T("A.liens", "Liens professionnels / portfolio", { full: true, ph: "LinkedIn, GitHub, site web… (facultatif)" })}</div>`,
        bind: () => {
          comps.nais = R.CountryCitySelect(v.querySelector("#cNais"), { country: f.A.naissance_pays, city: f.A.naissance_ville, required: true, labels: { country: "Pays de naissance", city: "Lieu (ville) de naissance" }, onChange: (x) => { f.A.naissance_pays = x.country; f.A.naissance_ville = x.city; changed(); } });
          comps.nat = R.Combo(v.querySelector("#cNat"), { label: "Nationalité(s)", required: true, multiple: true, strict: true, value: f.A.nationalites, placeholder: "Ajouter une nationalité…",
            items: (qq) => R.rank(SU.Ref.countries().map((c) => ({ value: c.iso, label: c.name, icon: SU.Ref.flag(c.iso), keys: c.iso + " " + (c.alias || "") })), qq, 30),
            labelOf: (iso) => { const c = SU.Ref.country(iso); return c ? `${SU.Ref.flag(iso)} ${c.name}` : iso; }, onChange: (x) => { f.A.nationalites = x; changed(); } });
          comps.res = R.CountryCitySelect(v.querySelector("#cRes"), { country: f.A.pays, city: f.A.ville, required: true, labels: { country: "Pays de résidence", city: "Ville" }, onChange: (x) => { f.A.pays = x.country; f.A.ville = x.city; changed(); } });
        } }),
      B: () => ({ html: `<div class="wz-g">${RAD("B.statut", "Statut actuel", STATUT, { req: true, full: true })}${slot("cUni")}${T("B.faculte", "Faculté / département", { ph: "Ex. Faculté des sciences économiques et de gestion" })}<div id="cFil"></div>
          <div id="cLvl"></div><div id="cPro"></div>
          <div class="field"><label for="f_B.annee_acad">Année académique en cours</label><select class="input" id="f_B.annee_acad" data-f="B.annee_acad">${["2025-2026", "2026-2027", "2027-2028"].map((y) => `<option ${f.B.annee_acad === y ? "selected" : ""}>${y}</option>`).join("")}</select></div>
          ${T("B.resultat", "Résultat / mention de la dernière année validée", { req: true, ph: "Ex. 72 % · Distinction" })}
          ${T("B.dispo_heures", "Disponibilité hebdomadaire (heures)", { req: true, type: "number", minv: 1, max: 60 })}
          <div class="field"><span class="flabel">Jours disponibles</span><div class="seg-r">${Object.entries(JOURS).map(([k, l]) => `<label><input type="checkbox" data-fm="B.dispo_jours" value="${k}" ${(f.B.dispo_jours || []).includes(k) ? "checked" : ""}>${l}</label>`).join("")}</div></div></div>`,
        bind: () => {
          comps.uni = R.UniversityAutocomplete(v.querySelector("#cUni"), { label: "Université / Institut supérieur", required: true, value: f.B.university_id, onChange: (x) => { f.B.university_id = x.university_id; changed(); } });
          comps.fil = R.AssistedInput(v.querySelector("#cFil"), { label: "Filière", required: true, value: f.B.filiere || null, source: () => SU.Ref.fields().map((x) => x.name), onChange: (x) => { f.B.filiere = x || ""; changed(); } });
          comps.lvl = R.IncrementalSelect(v.querySelector("#cLvl"), { label: "Niveau d’étude", required: true, value: f.B.niveau || null, items: SU.Ref.levels().map((l) => ({ value: l.id, label: l.label, hint: l.hint, keys: l.keys })), onChange: (x) => { f.B.niveau = x || ""; changed(); } });
          comps.pro = R.IncrementalSelect(v.querySelector("#cPro"), { label: "Promotion / année d’études", required: true, value: f.B.promotion || null, items: SU.Ref.promotions().map((p) => ({ value: p.id, label: p.label })), onChange: (x) => { f.B.promotion = x || ""; changed(); } });
        } }),
      C: () => ({ html: `<p class="wz-p">Cochez votre choix principal (1) et, si applicable, votre choix secondaire (2).</p><div class="volets">${Object.entries(C.VOLETS).map(([k, [l, dsc]]) => `<div class="volet ${f.C.volet1 === k ? "v1" : f.C.volet2 === k ? "v2" : ""}" data-v="${k}"><div><b>${esc(l)}</b><small>${esc(dsc)}</small></div>
          <div class="volet-b"><button type="button" data-pick="1" aria-pressed="${f.C.volet1 === k}">Choix 1</button><button type="button" data-pick="2" aria-pressed="${f.C.volet2 === k}">Choix 2</button></div></div>`).join("")}</div>
          ${abroad() ? `<div class="alert info" style="margin-top:14px">${ic("pulse")}<span>Stage à l’étranger : la section E devient obligatoire. Critères renforcés : score minimal ${C.seuil_etranger}/100, passeport, faisabilité financière.</span></div>` : ""}`,
        bind: () => v.querySelectorAll("[data-pick]").forEach((b) => b.onclick = () => {
          const k = b.closest("[data-v]").dataset.v, n = b.dataset.pick, key = "volet" + n, other = "volet" + (n === "1" ? "2" : "1");
          f.C[key] = f.C[key] === k ? "" : k; if (f.C[other] === f.C[key]) f.C[other] = ""; changed(); render();
        }) }),
      D: () => ({ html: `<div class="wz-g">${RAD("D.bureautique", "Bureautique (Word, Excel, PowerPoint)", { debutant: "Débutant", intermediaire: "Intermédiaire", avance: "Avancé" }, { req: true })}
          ${RAD("D.digital", "Outils collaboratifs / digital / IA / réseaux sociaux", { debutant: "Débutant", intermediaire: "Intermédiaire", avance: "Avancé" }, { req: true })}
          ${RAD("D.francais", "Français", { courant: "Courant", intermediaire: "Intermédiaire", bases: "Bases" }, { req: true })}
          ${RAD("D.anglais", "Anglais", { courant: "Courant", intermediaire: "Intermédiaire", bases: "Bases", aucune: "Aucune notion" }, { req: true })}
          ${slot("cLang")}${T("D.experiences", "Expériences antérieures (stages, bénévolat, jobs, vie associative, projets)", { area: true, full: true, rows: 5 })}</div>`,
        bind: () => { comps.lang = R.AssistedInput(v.querySelector("#cLang"), { label: "Langues nationales / autres", multiple: true, value: f.D.autres_langues || [], source: LANGS, onChange: (x) => { f.D.autres_langues = x; changed(); } }); } }),
      E: () => ({ html: abroad() ? `<p class="wz-p">À remplir uniquement si « Stage à l’étranger » est coché. Critères renforcés : ${C.seuil_etranger}/100 minimum, passeport, conformité de voyage, faisabilité financière.</p><div class="wz-g">${slot("cZone")}
          ${RAD("E.passeport", "Passeport national valide ?", { oui: "Oui", non: "Non (en cours / à faire)" }, { req: true, full: true })}
          <div class="full wz-g" id="pp" ${f.E.passeport === "oui" ? "" : "hidden"} style="padding:0">${T("E.passeport_num", "N° de passeport", { req: true })}${T("E.passeport_exp", "Date d’expiration", { req: true, type: "date", minv: new Date().toISOString().slice(0, 10) })}</div>
          ${RAD("E.cofinancement", "Pouvez-vous couvrir ou mobiliser un cofinancement (voyage, visa, assurance, séjour) ?", COFI, { req: true, full: true })}
          ${T("E.justification", "Justification de votre candidature à la mobilité internationale (4 à 6 lignes)", { area: true, full: true, rows: 5, min: 200, req: true })}</div>` : `<div class="empty">Section non requise : le stage à l’étranger (2C) n’est pas coché.</div>`,
        bind: () => {
          if (!abroad()) return;
          comps.zone = R.Combo(v.querySelector("#cZone"), { label: "Pays ou zones géographiques souhaités", required: true, multiple: true, strict: true, value: f.E.zones || [], placeholder: "Zone ou pays…",
            items: (qq) => R.rank([...ZONES.map((z) => ({ value: z, label: z, hint: "Zone" })), ...SU.Ref.countries().filter((c) => c.iso !== "CD").map((c) => ({ value: c.iso, label: c.name, icon: SU.Ref.flag(c.iso), keys: c.iso }))], qq, 30),
            labelOf: (x) => { const c = SU.Ref.country(x); return c ? `${SU.Ref.flag(x)} ${c.name}` : x; }, onChange: (x) => { f.E.zones = x; changed(); } });
        } }),
      F: () => ({ html: `<div class="wz-g">${T("F.motivation", "Expliquez ce que vous attendez du STEP-Up Program et ce que vous apporterez à votre structure d’accueil ou à votre cohorte", { area: true, full: true, rows: 7, min: 300, req: true })}
          <div class="full honor"><label class="check"><input type="checkbox" data-fb="F.honneur" ${f.F.honneur ? "checked" : ""}><span><b>Déclaration sur l’honneur.</b> Je certifie sur l’honneur l’exactitude des renseignements fournis dans le présent formulaire. Je m’engage à respecter le règlement intérieur du STEP-Up Program, la charte de confidentialité des entreprises partenaires et l’éthique professionnelle tout au long de mon parcours au sein de la Cohorte 1.</span></label></div>
          ${T("F.fait_a", "Fait à", { req: true })}<div class="field"><span class="flabel">Le</span><input class="input" value="${new Date().toLocaleDateString("fr-FR")}" disabled></div>
          ${T("F.signature", "Signature : tapez votre nom complet (mention « Lu et approuvé »)", { req: true, full: true, ph: `${f.A.prenom} ${f.A.nom}`, hint: "Votre signature électronique doit correspondre au nom indiqué en section A." })}</div>`, bind: () => {} }),
      P: () => {
        const cv = SU.CV.mine(), cvOk = !!(cv.updated_at && cv.personal.title);
        const P = [["identite", "Pièce d’identité (carte, passeport…)", true], ["statut_acad", "Statut académique : carte d’étudiant, attestation d’inscription ou relevé de notes", true], ["releve", "Relevé de notes de la dernière année (facultatif)", false], ...(abroad() ? [["passeport", "Copie du passeport (stage à l’étranger)", false]] : [])];
        return { html: `<p class="wz-p">Formats acceptés : PDF, JPG ou PNG · 5 Mo maximum par fichier. (Prototype : seuls le nom et la taille du fichier sont conservés.)</p>
          <div class="pcs">${P.map(([k, l, req]) => `<div class="pc ${pieces[k] ? "ok" : ""}"><div><b>${l}${req ? ' <span class="cb-req">*</span>' : ""}</b><small>${pieces[k] ? `${esc(pieces[k].name)} · ${Math.round(pieces[k].size / 1024)} Ko` : "Aucun fichier"}</small></div>
            <label class="btn btn-ghost btn-sm">${ic("dl")}${pieces[k] ? "Remplacer" : "Joindre"}<input type="file" accept=".pdf,.jpg,.jpeg,.png" data-pc="${k}" hidden></label>${pieces[k] ? `<button type="button" class="mini" data-rmpc="${k}" aria-label="Retirer">${ic("x")}</button>` : ""}</div>`).join("")}
            <div class="pc ${pieces.cv ? "ok" : ""}"><div><b>CV <span class="cb-req">*</span></b><small>${pieces.cv ? (pieces.cv.online ? "CV STEP-Up en ligne (dernière version transmise)" : `${esc(pieces.cv.name)}`) : cvOk ? "Votre CV en ligne est prêt à être joint" : "Complétez votre CV en ligne ou joignez un fichier"}</small></div>
              ${cvOk ? `<button type="button" class="btn ${pieces.cv && pieces.cv.online ? "btn-quiet" : "btn-primary"} btn-sm" id="useCv">${pieces.cv && pieces.cv.online ? "CV en ligne joint" : "Joindre mon CV en ligne"}</button>` : `<a class="btn btn-quiet btn-sm" href="#/cv">Compléter mon CV</a>`}
              <label class="btn btn-ghost btn-sm">${ic("dl")}Fichier<input type="file" accept=".pdf" data-pc="cv" hidden></label></div></div><div id="pcErr"></div>`,
          bind: () => {
            v.querySelectorAll("[data-pc]").forEach((inp) => inp.onchange = () => {
              const fl = inp.files[0]; if (!fl) return;
              const okType = /\.(pdf|jpe?g|png)$/i.test(fl.name) && (inp.dataset.pc !== "cv" || /\.pdf$/i.test(fl.name));
              if (!okType) { v.querySelector("#pcErr").innerHTML = `<div class="alert err">Format non accepté : ${esc(fl.name)}.</div>`; return; }
              if (fl.size > 5 * 1048576) { v.querySelector("#pcErr").innerHTML = `<div class="alert err">${esc(fl.name)} dépasse 5 Mo.</div>`; return; }
              pieces[inp.dataset.pc] = { name: fl.name, size: fl.size, type: fl.type }; changed(); render();
            });
            v.querySelectorAll("[data-rmpc]").forEach((b) => b.onclick = () => { delete pieces[b.dataset.rmpc]; changed(); render(); });
            const u = v.querySelector("#useCv"); if (u) u.onclick = () => { pieces.cv = { name: "CV STEP-Up en ligne", online: true, size: 0 }; changed(); render(); };
          } };
      },
      R: () => {
        const I = C.formIssues(f, pieces);
        return { html: `${I.length ? `<div class="alert warn">${ic("pen")}<span><b style="font-weight:400">Avant de déposer, complétez :</b><ul class="iss">${I.map((x) => `<li><button type="button" class="lnk" data-gos="${x[0] === "P" ? "P" : x[0]}">${esc(x)}</button></li>`).join("")}</ul></span></div>` : `<div class="alert ok">${ic("check")}<span>Votre dossier est complet. Vérifiez le récapitulatif puis déposez-le.</span></div>`}
          <div style="margin-top:16px">${formView({ form: f }, ctx)}</div>
          <div class="wz-sub"><p>Après le dépôt, le dossier n’est plus modifiable. Étapes : présélection documentaire, entretien individuel et test pratique${abroad() ? " (et entretien complémentaire pour la mobilité internationale)" : ""}, délibération.</p>
          <button type="button" class="btn btn-primary" id="dep" ${I.length ? "disabled" : ""}>${ic("send")}Déposer mon dossier</button></div>`,
          bind: () => {
            v.querySelectorAll("[data-gos]").forEach((b) => b.onclick = () => go(b.dataset.gos));
            const b = v.querySelector("#dep"); if (b) b.onclick = async () => {
              if (!(await ctx.confirmBox("Déposer votre dossier ?", "Il sera transmis au comité de sélection et ne pourra plus être modifié.", "Déposer"))) return;
              persist(); const r = C.submit(); if (!r.ok) { toast(r.issues ? "Dossier incomplet" : r.err, "err"); render(); return; }
              toast("Dossier déposé · accusé de réception envoyé"); ctx.refreshChrome(); d = C.mine(); summary();
            };
          } };
      },
    };
    function commitUni() { // « Autre » : on enregistre l'établissement proposé (en attente de validation)
      if (comps.uni) { const x = comps.uni.get(); if (x.other && !comps.uni.validate()) { const r = comps.uni.commit(); if (r.ok) { f.B.university_id = r.id; toast(r.existing ? "Établissement déjà référencé : sélectionné." : "Établissement ajouté · en attente de validation"); } } }
    }
    function go(s) { commitUni(); persist(); sec = s; render(); v.querySelector("#wzm").scrollIntoView({ block: "start", behavior: "smooth" }); }
    function render() {
      comps = {};
      const i = SECTIONS.findIndex((x) => x[0] === sec), S = SECT[sec](), prevS = SECTIONS.slice(0, i).reverse().find(([k]) => k !== "E" || abroad()), nextS = SECTIONS.slice(i + 1).find(([k]) => k !== "E" || abroad());
      v.querySelector("#wzm").innerHTML = `<div class="wz-h"><span class="wz-big">${sec === "P" || sec === "R" ? "" : "Section " + sec}</span><h2>${SECTIONS[i][1]}</h2></div><form class="wz-f" novalidate>${S.html}</form>
        <div class="wz-foot">${prevS ? `<button type="button" class="btn btn-quiet" data-gos="${prevS[0]}">‹ ${prevS[1]}</button>` : "<span></span>"}${nextS ? `<button type="button" class="btn btn-primary" data-gos="${nextS[0]}">${nextS[1]} ›</button>` : ""}</div>`;
      S.bind();
      v.querySelectorAll(".wz-foot [data-gos]").forEach((b) => b.onclick = () => go(b.dataset.gos));
      const fm = v.querySelector(".wz-f");
      fm.addEventListener("input", onField); fm.addEventListener("change", onField);
      v.querySelectorAll("[data-cnt]").forEach(count);
      nav();
    }
    function count(c) { const n = String(getP(f, c.dataset.cnt) || "").trim().length, min = +c.dataset.min; c.textContent = n < min ? `${n} / ${min} caractères minimum` : `${n} caractères`; c.classList.toggle("ok", n >= min); }
    function onField(e) {
      const t = e.target;
      if (t.dataset.f) { if (t.type === "radio") { if (!t.checked) return; setP(f, t.dataset.f, t.value); if (t.dataset.f === "E.passeport") { const pp = v.querySelector("#pp"); if (pp) pp.hidden = t.value !== "oui"; } } else setP(f, t.dataset.f, t.value); }
      else if (t.dataset.fm) { const arr = [...v.querySelectorAll(`[data-fm="${t.dataset.fm}"]:checked`)].map((x) => x.value); setP(f, t.dataset.fm, arr); }
      else if (t.dataset.fb) setP(f, t.dataset.fb, t.checked);
      else return;
      const c = v.querySelector(`[data-cnt="${t.dataset.f}"]`); if (c) count(c);
      changed();
    }
    function summary() {
      d = C.mine();
      const final = ["admis", "attente", "non_retenu", "elimine"].includes(d.status);
      const msg = { deposee: "Votre dossier est déposé. Il sera examiné lors de la présélection documentaire.", preselection: "Présélection documentaire en cours : vérification des critères de base et notation sur dossier.",
        entretien: "Vous avez passé la présélection. Vous serez convoqué(e) à un entretien individuel et à un test pratique.", deliberation: "Le comité délibère. Les résultats seront publiés avant le lancement d’avril 2027.",
        admis: `Félicitations ! Vous êtes admis(e) en Cohorte 1. Votre identifiant : ${SU.current().suId || ""}.`, attente: "Votre dossier atteint le seuil d’admission et figure sur la liste d’attente (sous réserve des quotas).",
        non_retenu: "Votre dossier n’a pas été retenu pour la Cohorte 1.", elimine: "Votre dossier ne remplit pas les critères de base du programme." }[d.status];
      v.innerHTML = `<div class="ph"><div><span class="eyebrow">STEP-Up Program · ${esc(C.name)}</span><h1>Ma candidature</h1><p>Dossier ${esc(d.ref)} · déposé le ${day(d.submitted_at)}</p></div><span class="tag tn-${TONE[d.status]}">${esc(C.STATUS[d.status])}</span></div>
        <section class="card">${stepper(d)}<div class="alert ${d.status === "admis" ? "ok" : ["non_retenu", "elimine"].includes(d.status) ? "err" : "info"}" style="margin-top:16px">${ic(d.status === "admis" ? "check" : "pulse")}<span>${esc(msg)}${final && d.decision && d.decision.motif ? "<br>Motif : " + esc(d.decision.motif) : ""}</span></div></section>
        <section class="card sect"><div class="card-h"><h2>Mon formulaire</h2></div>${formView(d, ctx)}</section>
        <section class="card sect"><div class="card-h"><h2>Historique</h2></div><ol class="tline">${d.history.slice().reverse().map((h) => `<li class="r-${h.role}"><b>${esc(h.action)}</b><span>${esc(ctx.fmtLong(h.at))}</span>${h.detail ? `<p>${esc(h.detail)}</p>` : ""}</li>`).join("")}</ol></section>`;
    }
    addEventListener("beforeunload", persist, { once: true });
    render();
  }

  /* ═════════════ COORDINATION : sélection ═════════════ */
  function coord(v, q, ctx) {
    const { SU, esc, ic, avatar, fmt, toast } = ctx, C = SU.Cohorte;
    let tab = q.get("tab") || "traiter", qs = "";
    const TABS = [["traiter", "À traiter", ["deposee", "preselection"]], ["entretien", "Entretien & test", ["entretien"]], ["deliberation", "Délibération", ["deliberation"]], ["admis", "Admis", ["admis"]], ["attente", "Liste d’attente", ["attente"]], ["sortis", "Non retenus", ["non_retenu", "elimine"]], ["all", "Tous", null]];
    v.innerHTML = `<div class="ph"><div><span class="eyebrow">Comité de sélection · ${esc(C.name)}</span><h1>Sélection Cohorte 1</h1><p>Processus en 4 étapes : dépôt, présélection documentaire, entretien & test pratique, délibération. Seuil d’admission ${C.seuil}/100 · mobilité internationale ${C.seuil_etranger}/100.</p></div></div>
      <div class="cards" id="ck"></div><div class="jtabs" role="tablist" id="ct" style="margin-top:20px"></div>
      <div class="jtools"><div class="search">${ic("search")}<input class="input" id="cq" placeholder="Nom, référence, établissement"></div><span class="hint" id="ch"></span></div>
      <div class="tbl-wrap"><table class="tbl"><thead><tr><th>Dossier</th><th>Candidat</th><th>Volets</th><th>Étape</th><th>Score moyen</th><th>Déposé</th><th></th></tr></thead><tbody id="cb"></tbody></table></div>`;
    v.querySelector("#cq").oninput = (e) => { qs = e.target.value.toLowerCase(); draw(); };
    const gauge = (s) => `<div class="gauge" title="${s.total}/100"><i style="width:${Math.min(100, s.total)}%" class="${s.total >= C.seuil_etranger ? "hi" : s.total >= C.seuil ? "ok" : "lo"}"></i><span class="m65"></span><span class="m80"></span></div><span class="gv">${s.complete || s.total ? s.total : "—"}<small>/100</small></span>`;
    function draw() {
      const all = C.list(), n = (st) => (st ? all.filter((d) => st.includes(d.status)).length : all.length);
      v.querySelector("#ck").innerHTML = [["Dossiers déposés", all.length, "inbox"], ["À traiter", n(["deposee", "preselection"]), "pen"], ["En entretien / délibération", n(["entretien", "deliberation"]), "pulse"], ["Admis en Cohorte 1", n(["admis"]), "check"]]
        .map(([l, k, i]) => `<div class="card"><div class="ci">${ic(i)}</div><div class="n" data-count="${k}">0</div><div class="l">${l}</div></div>`).join("");
      v.querySelectorAll("#ck [data-count]").forEach((el) => { const to = +el.dataset.count, t0 = performance.now(); const st = (t) => { const p = Math.min(1, (t - t0) / 900); el.textContent = Math.round(to * (1 - Math.pow(1 - p, 4))); if (p < 1) requestAnimationFrame(st); }; requestAnimationFrame(st); });
      v.querySelector("#ct").innerHTML = TABS.map(([k, l, st]) => `<button type="button" role="tab" data-t="${k}" aria-selected="${tab === k}">${l}<em class="${k === "traiter" && n(st) && tab !== k ? "hot" : ""}">${n(st)}</em></button>`).join("");
      v.querySelectorAll("#ct [data-t]").forEach((b) => b.onclick = () => { tab = b.dataset.t; draw(); });
      const st = TABS.find((t) => t[0] === tab)[2];
      const rows = all.filter((d) => (!st || st.includes(d.status)) && (!qs || [d.ref, d.student && d.student.name, d.university && d.university.name, d.university && d.university.sigle].join(" ").toLowerCase().includes(qs)));
      v.querySelector("#ch").textContent = `${rows.length} dossier${rows.length > 1 ? "s" : ""}`;
      v.querySelector("#cb").innerHTML = rows.length ? rows.map((d, i) => `<tr data-id="${d.id}" style="animation-delay:${i * 35}ms;cursor:pointer"><td class="mono">${esc(d.ref)}</td>
          <td><div class="who">${avatar({ role: "etudiant", prenom: (d.student && d.student.prenom) || "?", nom: (d.student && d.student.nom) || "" })}<div><b>${esc(d.student ? d.student.name : "—")}</b><small>${esc(d.university ? d.university.sigle || d.university.name : "")}${d.university && d.university.status !== "validee" ? " · établ. à valider" : ""}</small></div></div></td>
          <td><span class="tag role">${esc(d.form.C.volet1)}</span>${d.form.C.volet2 ? ` <span class="tag plain">${esc(d.form.C.volet2)}</span>` : ""}${d.abroad ? ` <span class="tag ${d.eligible_abroad ? "tn-ok" : "tn-warn"}" title="Mobilité internationale">${d.eligible_abroad ? "2C éligible" : "2C à vérifier"}</span>` : ""}</td>
          <td><span class="tag tn-${TONE[d.status]}">${esc(C.STATUS[d.status])}</span></td><td><div class="gwrap">${gauge(d.score)}</div></td><td class="muted">${fmt(d.submitted_at)}</td>
          <td><button type="button" class="btn ${["deposee", "preselection", "deliberation"].includes(d.status) ? "btn-primary" : "btn-quiet"} btn-sm">${d.status === "deliberation" ? "Délibérer" : ["deposee", "preselection", "entretien"].includes(d.status) ? "Évaluer" : "Ouvrir"}</button></td></tr>`).join("")
        : `<tr><td colspan="7"><div class="empty">${ic("check")}<div>Aucun dossier dans cette vue.</div></div></td></tr>`;
      v.querySelectorAll("#cb tr[data-id]").forEach((tr) => tr.onclick = () => open(tr.dataset.id));
    }
    function open(id, tabIdx = 2) {
      const d = C.get(id); if (!d) return;
      const me = SU.current(), mine = (d.evals || {})[me.id] || { scores: {}, comment: "" };
      const locked = ["admis", "attente", "non_retenu", "elimine"].includes(d.status);
      const others = Object.entries(d.evals || {}).filter(([k]) => k !== me.id);
      const s = d.score;
      const evalHtml = `${stepper(d)}
        ${locked ? `<div class="decision-sum ${d.status === "admis" ? "ok" : d.status === "attente" ? "info" : "err"}"><b>${esc(C.STATUS[d.status])}</b>${d.decision ? ` · ${esc(ctx.fmtLong(d.decision.at))} par ${esc(d.decision.by)}${d.decision.score != null ? " · score " + d.decision.score + "/100" : ""}${d.decision.motif ? "<br>Motif : " + esc(d.decision.motif) : ""}` : ""}${d.status === "admis" && d.student ? `<br>Identifiant attribué : <b>${esc(d.student.suId || "")}</b>` : ""}</div>` : ""}
        <div class="blk"><h5>1 · Critères éliminatoires (passage obligatoire)</h5><div class="chk">${Object.entries(C.ELIM).map(([k, l]) => `<label class="check"><input type="checkbox" data-elim="${k}" ${d.elim[k] ? "checked" : ""} ${locked || !["deposee", "preselection"].includes(d.status) ? "disabled" : ""}>${esc(l)}</label>`).join("")}</div></div>
        <div class="blk"><h5>2 · Grille de notation générale (sur 100) · votre évaluation</h5>
          <div class="grid100">${C.CRITERIA.map((c) => `<div class="crit"><div class="crit-h"><b>${esc(c.label)}</b><span><input type="number" min="0" max="${c.max}" step="0.5" class="input" data-sc="${c.id}" value="${mine.scores[c.id] ?? ""}" ${locked ? "disabled" : ""} aria-label="${esc(c.label)}, sur ${c.max}"> / ${c.max}</span></div>
            <input type="range" min="0" max="${c.max}" step="0.5" data-rg="${c.id}" value="${mine.scores[c.id] === "" || mine.scores[c.id] == null ? 0 : mine.scores[c.id]}" ${locked ? "disabled" : ""} aria-hidden="true" tabindex="-1">
            <small>${esc(c.hint)}${c.step === "entretien" ? " <em>Évalué lors de l’entretien.</em>" : ""}</small></div>`).join("")}</div>
          <div class="total"><div><span>Votre total</span><b id="myT">0</b><small>/100</small></div><div class="gauge big"><i id="myG"></i><span class="m65" title="Seuil ${C.seuil}"></span><span class="m80" title="Seuil mobilité ${C.seuil_etranger}"></span></div>
            <div><span>Moyenne du jury (${s.jurors})</span><b>${s.complete || s.total ? s.total : "—"}</b><small>/100</small></div></div>
          <div class="field"><label for="cmt">Commentaire du juré</label><textarea class="input" id="cmt" rows="2" style="min-height:60px" ${locked ? "disabled" : ""}>${esc(mine.comment || "")}</textarea></div>
          ${others.length ? `<div class="others">${others.map(([, e]) => `<span><b>${esc(e.juror)}</b> · ${C.CRITERIA.reduce((a, c) => a + (+e.scores[c.id] || 0), 0)}/100${e.comment ? " · « " + esc(e.comment) + " »" : ""}</span>`).join("")}</div>` : ""}
          ${locked ? "" : `<button type="button" class="btn btn-ghost btn-sm" id="saveEv">${ic("check")}Enregistrer ma grille</button>`}</div>
        ${d.abroad ? `<div class="blk"><h5>3 · Critères renforcés · stage à l’étranger</h5>
          <div class="decision-sum ${d.eligible_abroad ? "ok" : "neutral"}" style="margin-bottom:10px">${d.eligible_abroad ? "Éligible à la sélection internationale." : `Non éligible pour l’instant : il faut un score ≥ ${C.seuil_etranger}/100 et tous les critères ci-dessous.`} Score actuel : ${s.total}/100.</div>
          <div class="chk">${Object.entries(C.MOBILITE).map(([k, l]) => `<label class="check"><input type="checkbox" data-mob="${k}" ${d.mobilite[k] ? "checked" : ""} ${locked ? "disabled" : ""}>${esc(l)}</label>`).join("")}</div></div>` : ""}
        ${locked ? "" : `<div class="blk"><h5>Décision · étape « ${esc(C.STATUS[d.status])} »</h5><div class="acts" id="acts">${{
          deposee: `<button type="button" class="btn btn-primary" data-to="preselection">Ouvrir la présélection documentaire</button>`,
          preselection: `<button type="button" class="btn btn-primary" data-to="entretien">Valider la présélection · convoquer à l’entretien</button><button type="button" class="btn btn-danger" data-to="elimine">Éliminer (critères de base)</button>`,
          entretien: `<button type="button" class="btn btn-primary" data-to="deliberation">Passer en délibération</button>`,
          deliberation: `<button type="button" class="btn btn-primary" data-to="admis" ${s.total < C.seuil ? "disabled" : ""}>Admettre en Cohorte 1</button><button type="button" class="btn btn-ghost" data-to="attente" ${s.total < C.seuil ? "disabled" : ""}>Liste d’attente</button><button type="button" class="btn btn-danger" data-to="non_retenu">Non retenu</button>${s.total < C.seuil ? `<p class="muted" style="font-size:13px;width:100%;margin:4px 0 0">Score ${s.total}/100 inférieur au seuil de ${C.seuil} : admission impossible.</p>` : ""}`,
        }[d.status] || ""}</div><div id="dErr"></div></div>`}`;
      const cvTab = (() => { const cv = SU.CV && d.student ? (SU.db.cvs || {})[d.student.id] : null; return cv && cv.updated_at ? `<div class="cvbox"><div class="cvfit"><div class="cvscale">${window.CVCore.render(cv, { photoSrc: SU.CV.photoSrc(cv.passport_photo_url), placeholder: false })}</div></div></div>` : ""; })();
      const pcs = `<ul class="pcl">${Object.entries({ identite: "Pièce d’identité", statut_acad: "Statut académique", releve: "Relevé de notes", passeport: "Passeport", cv: "CV" }).map(([k, l]) => `<li class="${d.pieces[k] ? "ok" : ""}">${ic(d.pieces[k] ? "check" : "x")}<b>${l}</b><span>${d.pieces[k] ? esc(d.pieces[k].name) + (d.pieces[k].size ? ` · ${Math.round(d.pieces[k].size / 1024)} Ko` : "") : "non fourni"}</span></li>`).join("")}</ul>
        <p class="muted" style="font-size:12px">Prototype : les fichiers ne sont pas stockés, seuls leurs noms le sont.</p>${cvTab}`;
      const dr = ctx.drawer(`Dossier ${esc(d.ref)}`, `<div class="cand-head">${avatar({ role: "etudiant", prenom: (d.student && d.student.prenom) || "?", nom: (d.student && d.student.nom) || "" }, "lg")}<div><h4>${esc(d.student ? d.student.name : "")}</h4><small>${esc(d.university ? d.university.name : "")} · ${esc(d.form.B.filiere)}</small><div class="tags"><span class="tag tn-${TONE[d.status]}">${esc(C.STATUS[d.status])}</span><span class="tag role">Volet ${esc(d.form.C.volet1)}${d.form.C.volet2 ? " + " + esc(d.form.C.volet2) : ""}</span></div></div></div>
        <div class="dtabs" role="tablist">${["Formulaire", "Pièces & CV", "Évaluation", `Historique (${d.history.length})`].map((l, i) => `<button type="button" role="tab" data-tab="${i}" aria-selected="${i === tabIdx}">${l}</button>`).join("")}</div>
        <div class="dpanel" data-panel="0" ${tabIdx !== 0 ? "hidden" : ""}>${formView(d, ctx)}</div><div class="dpanel" data-panel="1" ${tabIdx !== 1 ? "hidden" : ""}>${pcs}</div>
        <div class="dpanel" data-panel="2" ${tabIdx !== 2 ? "hidden" : ""}>${evalHtml}</div>
        <div class="dpanel" data-panel="3" hidden><ol class="tline">${d.history.slice().reverse().map((h) => `<li class="r-${h.role}"><b>${esc(h.action)}</b><span>${esc(h.actor)} · ${esc(ctx.fmtLong(h.at))}</span>${h.detail ? `<p>${esc(h.detail)}</p>` : ""}</li>`).join("")}</ol></div>`,
        `<button type="button" class="btn btn-quiet" id="mS">${ic("mail")}Écrire au candidat</button><button type="button" class="btn btn-primary" data-close>Fermer</button>`);
      const el = dr.el; el.classList.add("wide");
      const fit = () => { const box = el.querySelector(".cvfit"); if (box && box.offsetWidth) { const sc = box.firstElementChild, k = box.clientWidth / 794; sc.style.transform = `scale(${k})`; box.style.height = sc.firstElementChild.offsetHeight * k + "px"; } };
      el.querySelectorAll("[data-tab]").forEach((b) => b.onclick = () => { el.querySelectorAll("[data-tab]").forEach((x) => x.setAttribute("aria-selected", String(x === b))); el.querySelectorAll("[data-panel]").forEach((p) => (p.hidden = p.dataset.panel !== b.dataset.tab)); fit(); });
      el.querySelector("#mS").onclick = () => d.student && ctx.compose({ to: [d.student.email], subject: `Votre dossier Cohorte 1 · ${d.ref}` });
      const reopen = () => { dr.close(); setTimeout(() => open(id, 2), 380); draw(); ctx.refreshChrome(); };
      const total = () => { const t = C.CRITERIA.reduce((a, c) => a + (+el.querySelector(`[data-sc="${c.id}"]`).value || 0), 0); el.querySelector("#myT").textContent = Math.round(t * 10) / 10; const g = el.querySelector("#myG"); g.style.width = Math.min(100, t) + "%"; g.className = t >= C.seuil_etranger ? "hi" : t >= C.seuil ? "ok" : "lo"; };
      C.CRITERIA.forEach((c) => {
        const n = el.querySelector(`[data-sc="${c.id}"]`), r = el.querySelector(`[data-rg="${c.id}"]`);
        n.oninput = () => { if (+n.value > c.max) n.value = c.max; if (+n.value < 0) n.value = 0; r.value = n.value || 0; total(); };
        r.oninput = () => { n.value = r.value; total(); };
      });
      total();
      el.querySelectorAll("[data-elim]").forEach((c) => c.onchange = () => C.setChecks(id, "elim", { [c.dataset.elim]: c.checked }));
      el.querySelectorAll("[data-mob]").forEach((c) => c.onchange = () => { C.setChecks(id, "mobilite", { [c.dataset.mob]: c.checked }); draw(); });
      const sv = el.querySelector("#saveEv");
      const saveEv = () => { const sc = {}; C.CRITERIA.forEach((c) => (sc[c.id] = el.querySelector(`[data-sc="${c.id}"]`).value)); return C.saveEval(id, sc, el.querySelector("#cmt").value); };
      if (sv) sv.onclick = () => { const r = saveEv(); if (!r.ok) return toast(r.err, "err"); toast(`Grille enregistrée · moyenne ${r.score.total}/100`); reopen(); };
      el.querySelectorAll("[data-to]").forEach((b) => b.onclick = async () => {
        const to = b.dataset.to; let motif = "";
        if (sv) { const r = saveEv(); if (!r.ok) { el.querySelector("#dErr").innerHTML = `<div class="alert err" style="margin-top:10px">${esc(r.err)}</div>`; return; } }
        if (to === "elimine" || to === "non_retenu") {
          motif = await new Promise((res) => {
            const m = ctx.modal(`<h3>${to === "elimine" ? "Éliminer ce dossier ?" : "Ne pas retenir ce candidat ?"}</h3><p>Le motif est communiqué au candidat.</p>
              <div class="field" style="margin-top:12px"><label for="mo">Motif <span class="cb-req">*</span></label><textarea class="input" id="mo" rows="3" style="min-height:80px"></textarea>
              <div class="presets">${(to === "elimine" ? ["Statut académique non vérifiable.", "Incohérences ou pièces non authentiques dans le dossier.", "Disponibilité insuffisante pour le programme."] : ["Score inférieur au seuil d’admission.", "Quotas atteints pour le volet choisi."]).map((p) => `<button type="button" data-p="${esc(p)}">${esc(p)}</button>`).join("")}</div></div>
              <div class="actions"><button type="button" class="btn btn-quiet" data-close>Annuler</button><button type="button" class="btn btn-danger" id="moOk">Confirmer</button></div>`);
            let done = false;
            m.el.querySelectorAll("[data-p]").forEach((p) => p.onclick = () => (m.el.querySelector("#mo").value = p.dataset.p));
            m.el.querySelector("#moOk").onclick = () => { const t = m.el.querySelector("#mo").value.trim(); if (!t) { m.el.querySelector("#mo").focus(); return; } done = true; m.close(); res(t); };
            const ob = new MutationObserver(() => { if (!document.body.contains(m.el)) { ob.disconnect(); if (!done) res(null); } }); ob.observe(document.body, { childList: true });
          });
          if (!motif) return;
        } else if (to === "admis" && !(await ctx.confirmBox("Admettre ce candidat ?", `Score moyen ${C.score ? C.get(id).score.total : ""}/100. Un identifiant STEP-Up lui sera attribué et il sera prévenu.`, "Admettre"))) return;
        const r = C.advance(id, to, { motif });
        if (!r.ok) { el.querySelector("#dErr").innerHTML = `<div class="alert err" style="margin-top:10px">${esc(r.err)}</div>`; return; }
        toast(to === "admis" ? `Admis · identifiant ${r.suId}` : `${C.STATUS[to]} · candidat prévenu`); reopen();
      });
    }
    draw();
    if (q.get("id")) open(q.get("id"));
  }

  window.CohorteUI = { student, coord, formView };
})();
