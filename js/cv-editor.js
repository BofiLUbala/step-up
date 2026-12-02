/* ─────────────────────────────────────────────────────────────
   STEP-Up · CVEditor — éditeur de CV split-screen (espace étudiant)
   CVEditor.mount(viewEl, { SU, toast, modal, confirmBox })
   ───────────────────────────────────────────────────────────── */
(function () {
  const C = window.CVCore, esc = C.esc;
  const QR_LIB = "https://cdnjs.cloudflare.com/ajax/libs/qrcode-generator/1.4.4/qrcode.min.js";
  const P = {
    grip: '<circle cx="9" cy="6" r="1.2"/><circle cx="15" cy="6" r="1.2"/><circle cx="9" cy="12" r="1.2"/><circle cx="15" cy="12" r="1.2"/><circle cx="9" cy="18" r="1.2"/><circle cx="15" cy="18" r="1.2"/>',
    eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    eyeoff: '<path d="M3 3l18 18M10.6 5.1A10 10 0 0 1 12 5c6.5 0 10 7 10 7a17 17 0 0 1-3.2 4.1M6.6 6.6C3.8 8.4 2 12 2 12s3.5 7 10 7c1.8 0 3.4-.5 4.8-1.3M9.9 9.9a3 3 0 0 0 4.2 4.2"/>',
    up: '<path d="M6 15l6-6 6 6"/>', down: '<path d="M6 9l6 6 6-6"/>', chev: '<path d="M6 9l6 6 6-6"/>',
    trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>', plus: '<path d="M12 5v14M5 12h14"/>', minus: '<path d="M5 12h14"/>',
    upload: '<path d="M12 16V4M7 9l5-5 5 5M5 20h14"/>', crop: '<path d="M6 2v16h16M2 6h16v16"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/>',
    share: '<circle cx="18" cy="5" r="2.5"/><circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="19" r="2.5"/><path d="M8.2 10.8l7.6-4.4M8.2 13.2l7.6 4.4"/>',
    pdf: '<path d="M6 2h9l5 5v15H6z"/><path d="M14 2v6h6M9 14h6M9 18h4"/>', hist: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5M12 7v5l3 2"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7"/>', copy: '<rect x="8" y="8" width="12" height="12" rx="1"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/>',
    ext: '<path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>', dl: '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>',
  };
  const ic = (n) => `<svg class="ico" viewBox="0 0 24 24">${P[n]}</svg>`;
  const hhmm = (iso) => new Date(iso).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
  let active = null; // éditeur monté (pour enregistrer avant de quitter la page)
  addEventListener("beforeunload", () => { if (active) active.flush(); });

  function mount(v, ctx) {
    if (active) active.flush();
    const { SU, toast, modal, confirmBox } = ctx;
    let cv = SU.CV.mine();
    const open = new Set(["photo", "perso"]);
    let saveTimer = 0, pending = false, pvRaf = 0, phErr = "";

    v.className = "view flush";
    v.innerHTML = `<div class="cvx">
      <h1 class="sr-only">Mon CV en ligne</h1>
      <div class="cvx-bar">
        <div class="grp"><span class="lbl">Modèle</span><div class="seg" id="tpl" role="group" aria-label="Modèle de CV">${Object.entries(C.TEMPLATES).map(([k, l]) => `<button type="button" data-tpl="${k}">${l}</button>`).join("")}</div></div>
        <div class="grp"><span class="lbl">Couleur</span><div class="sw" id="sw">${C.COLORS.map((c) => `<button type="button" data-color="${c}" style="background:${c}" aria-label="Couleur ${c}"></button>`).join("")}<label title="Couleur personnalisée"><input type="color" id="colorIn" aria-label="Couleur personnalisée"></label></div></div>
        <span class="sp"></span>
        <span class="status" id="st" role="status"><i></i><span></span></span>
        <button class="btn btn-quiet btn-sm" id="histBtn">${ic("hist")}Versions</button>
        <button class="btn btn-quiet btn-sm" id="shareBtn">${ic("share")}Partager</button>
        <button class="btn btn-ghost btn-sm" id="pdfBtn">${ic("pdf")}Exporter en PDF</button>
        <button class="btn btn-primary btn-sm" id="saveBtn">${ic("check")}Mettre à jour mon CV</button>
      </div>
      <div class="cvx-ed" id="ed"></div>
      <div class="cvx-pv" id="pv"><div class="pv-meta"><span id="pvInfo"></span><span id="pvPages"></span></div><div class="pv-fit" id="pvFit"><div class="pv-scale" id="pvScale"></div></div></div>
    </div><input type="file" id="phFile" accept="image/jpeg,image/png,image/webp" hidden>`;
    const $ = (s) => v.querySelector(s);
    const ed = $("#ed"), pvEl = $("#pv"), fitEl = $("#pvFit"), scaleEl = $("#pvScale"), fileIn = $("#phFile");

    /* ═════ sauvegarde ═════ */
    function status(kind, msg) {
      const st = $("#st"); if (!st) return;
      st.className = "status " + kind;
      st.lastElementChild.textContent = msg || (kind === "dirty" ? "Modifications non enregistrées" : kind === "saving" ? "Enregistrement…" : cv.updated_at ? "Enregistré à " + hhmm(cv.updated_at) : "Pas encore enregistré");
    }
    function persist(manual) {
      clearTimeout(saveTimer); pending = false;
      const r = SU.CV.save(cv, { manual });
      if (!r.ok) { status("error", r.err); toast(r.err, "err"); return null; }
      cv.updated_at = r.cv.updated_at; cv.version = r.cv.version;
      return r.cv;
    }
    function autosave() { status("saving"); const ok = persist(false); if (ok) setTimeout(() => status("saved"), 250); }
    function dirty() { pending = true; status("dirty"); pv(); clearTimeout(saveTimer); saveTimer = setTimeout(autosave, 900); }
    const flush = () => { if (pending) persist(false); };
    active = { flush };

    /* ═════ aperçu ═════ */
    function pv() {
      cancelAnimationFrame(pvRaf);
      pvRaf = requestAnimationFrame(() => { scaleEl.innerHTML = C.render(cv, { photoSrc: SU.CV.photoSrc(cv.passport_photo_url), placeholder: true }); fit(); });
    }
    function fit() {
      if (!document.body.contains(pvEl)) { ro.disconnect(); return; }
      const sheet = scaleEl.firstElementChild; if (!sheet) return;
      const s = Math.min(1, (pvEl.clientWidth - 48) / 794), h = sheet.offsetHeight;
      scaleEl.style.transform = `scale(${s})`;
      fitEl.style.width = 794 * s + "px"; fitEl.style.height = h * s + "px";
      fitEl.querySelectorAll(".pg-break").forEach((b) => b.remove());
      const pages = Math.max(1, Math.ceil((h - 4) / 1123));
      for (let i = 1; i < pages; i++) { const b = document.createElement("div"); b.className = "pg-break"; b.style.top = 1123 * i * s + "px"; b.innerHTML = `<span>Page ${i + 1}</span>`; fitEl.appendChild(b); }
      $("#pvInfo").textContent = `Aperçu en direct · ${C.TEMPLATES[cv.template]} · A4`;
      $("#pvPages").textContent = pages + (pages > 1 ? " pages" : " page");
    }
    // fit() redimensionne l'aperçu observé : on le décale d'une image pour éviter la boucle
    // « ResizeObserver loop completed with undelivered notifications ».
    let fitRaf = 0;
    const ro = new ResizeObserver(() => { cancelAnimationFrame(fitRaf); fitRaf = requestAnimationFrame(fit); }); ro.observe(pvEl);
    pvEl.addEventListener("click", (e) => { if (e.target.closest("[data-photo-slot]")) photoAction(); });

    /* ═════ barre : modèle + couleur ═════ */
    function bar() {
      v.querySelectorAll("[data-tpl]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.tpl === cv.template)));
      v.querySelectorAll("[data-color]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.color.toLowerCase() === cv.color.toLowerCase())));
      $("#colorIn").value = cv.color;
    }
    $("#tpl").addEventListener("click", (e) => { const b = e.target.closest("[data-tpl]"); if (b) { cv.template = b.dataset.tpl; bar(); dirty(); } });
    $("#sw").addEventListener("click", (e) => { const b = e.target.closest("[data-color]"); if (b) { cv.color = b.dataset.color; bar(); dirty(); } });
    $("#colorIn").addEventListener("input", (e) => { cv.color = e.target.value; bar(); dirty(); });
    $("#saveBtn").addEventListener("click", () => {
      status("saving"); const r = persist(true);
      if (r) { setTimeout(() => status("saved"), 250); toast(`CV mis à jour · version ${r.version}`); }
    });
    $("#pdfBtn").addEventListener("click", exportPDF);
    $("#shareBtn").addEventListener("click", share);
    $("#histBtn").addEventListener("click", history);

    /* ═════ formulaire ═════ */
    const val = (x) => esc(x ?? "");
    function field(label, bind, value, type = "text", opts) {
      const id = "f" + bind.replace(/[^a-z0-9]/gi, "_");
      if (type === "textarea") return `<div class="field"><label for="${id}">${label}</label><textarea class="input" id="${id}" data-bind="${bind}" rows="4">${val(value)}</textarea></div>`;
      if (type === "check") return `<label class="check"><input type="checkbox" data-bind="${bind}" ${value ? "checked" : ""}>${label}</label>`;
      if (type === "select") return `<div class="field"><label for="${id}">${label}</label><select class="input" id="${id}" data-bind="${bind}"><option value="">—</option>${opts.map((o) => `<option ${o === value ? "selected" : ""}>${esc(o)}</option>`).join("")}</select></div>`;
      if (type === "level") return `<div class="field"><span class="flabel">${label}</span><div class="lvl" role="radiogroup" aria-label="${label}">${[1, 2, 3, 4, 5].map((n) => `<button type="button" role="radio" aria-checked="${+value === n}" class="${n <= +value ? "on" : ""}" data-act="lvl" data-bind="${bind}" data-v="${n}">${n}</button>`).join("")}</div></div>`;
      return `<div class="field"><label for="${id}">${label}</label><input class="input" id="${id}" type="${type}" data-bind="${bind}" value="${val(value)}" ${type === "url" ? 'placeholder="https://"' : ""}></div>`;
    }
    function fieldsHTML(key, it) {
      const F = C.SECTIONS[key].fields, out = [];
      for (let i = 0; i < F.length; i++) {
        const [f, label, type, opts] = F[i], b = `s:${key}:${it.id}:${f}`;
        if (f === "start" && F[i + 1] && F[i + 1][0] === "end") {
          out.push(`<div class="g2">${field(label, b, it.start, "month")}${field(F[i + 1][1], `s:${key}:${it.id}:end`, it.end, "month").replace("<input", it.current ? "<input disabled" : "<input")}</div>`); i++; continue;
        }
        out.push(field(label, b, it[f], type, opts));
      }
      return out.join("");
    }
    function itemLabel(key, it) {
      const F = C.SECTIONS[key].fields, a = it[F[0][0]], b = it[F[1][0]];
      return `${esc(a || "Nouvelle entrée")}${b && typeof b !== "number" ? `<small>${esc(b)}</small>` : typeof b === "number" ? `<small>${b}/5</small>` : ""}`;
    }
    function photoPanel() {
      const src = SU.CV.photoSrc(cv.passport_photo_url), has = !!(src && cv.passport_crop_data);
      const body = !open.has("photo") ? "" : `<div class="pnl-b">
        <div class="ph-zone">
          <div class="ph-frame ${has ? "" : "empty"} ${cv.show_passport_photo ? "" : "hidden-ph"}" id="phFrame" role="button" tabindex="0" aria-label="${has ? "Recadrer la photo passeport" : "Importer une photo passeport"}" style="border-radius:${cv.photo_frame === "rounded" ? "10px" : "0"}">
            ${has ? `<img src="${esc(src)}" alt="" style="${C.cropStyle(cv.passport_crop_data)}">` : `${ic("user")}<b>Photo passeport</b><small>35 × 45 mm</small>`}
          </div>
          <div style="display:grid;gap:10px">
            <div class="ph-acts">${has
              ? `<button type="button" class="btn btn-ghost btn-sm" data-act="ph-crop">${ic("crop")}Recadrer</button><button type="button" class="btn btn-quiet btn-sm" data-act="ph-import">${ic("upload")}Remplacer</button><button type="button" class="btn btn-quiet btn-sm" data-act="ph-del" style="color:var(--err)">${ic("trash")}Supprimer</button>`
              : `<button type="button" class="btn btn-primary btn-sm" data-act="ph-import">${ic("upload")}Importer une photo</button>`}</div>
            <p class="ph-note">Portrait 3:4 (35 × 45 mm), fond clair et uni, visage de face. JPG, PNG ou WebP · 5 Mo max · 300 × 400 px min. Vous pouvez aussi déposer l’image sur le cadre.</p>
            ${phErr ? `<div class="alert err" role="alert">${esc(phErr)}</div>` : ""}
          </div>
        </div>
        <div class="ph-opts">
          <label class="check"><input type="checkbox" data-bind="show_passport_photo" ${cv.show_passport_photo ? "checked" : ""}>Afficher la photo sur le CV</label>
          <span class="seg" role="group" aria-label="Forme du cadre"><button type="button" data-act="frame" data-v="rect" aria-pressed="${cv.photo_frame !== "rounded"}">Rectangulaire</button><button type="button" data-act="frame" data-v="rounded" aria-pressed="${cv.photo_frame === "rounded"}">Coins arrondis</button></span>
        </div></div>`;
      return `<section class="pnl" data-k="photo"><div class="pnl-h"><h3>Photo passeport</h3><button class="mini chev" data-act="toggle" data-k="photo" aria-expanded="${open.has("photo")}" aria-label="Déplier">${ic("chev")}</button></div>${body}</section>`;
    }
    function persoPanel() {
      const p = cv.personal, b = (k) => "personal." + k;
      const body = !open.has("perso") ? "" : `<div class="pnl-b">
        ${field("Nom complet", b("full_name"), p.full_name)}
        ${field("Titre professionnel", b("title"), p.title)}
        ${field("Profil / résumé", b("summary"), p.summary, "textarea")}
        <div class="g2">${field("Téléphone", b("phone"), p.phone, "tel")}${field("E-mail", b("email"), p.email, "email")}</div>
        <div class="g2">${field("Ville", b("city"), p.city)}${field("Pays", b("country"), p.country)}</div>
        ${field("LinkedIn", b("linkedin"), p.linkedin, "url")}
        <div class="g2">${field("GitHub", b("github"), p.github, "url")}${field("Portfolio", b("portfolio"), p.portfolio, "url")}</div></div>`;
      return `<section class="pnl" data-k="perso"><div class="pnl-h"><h3>Informations générales</h3><button class="mini chev" data-act="toggle" data-k="perso" aria-expanded="${open.has("perso")}" aria-label="Déplier">${ic("chev")}</button></div>${body}</section>`;
    }
    function itemHTML(s, it, i) {
      const last = s.items.length - 1, on = it.visible !== false, isOpen = open.has(it.id);
      return `<div class="itm ${on ? "" : "off"}" data-dnd data-key="${it.id}" data-sec="${s.key}">
        <div class="itm-h"><span class="handle" title="Glisser pour réorganiser">${ic("grip")}</span>
          <span class="t" data-act="toggle" data-k="${it.id}" data-label="${it.id}">${itemLabel(s.key, it)}</span>
          <button type="button" class="mini" data-act="itm-vis" title="${on ? "Masquer cette entrée" : "Afficher cette entrée"}" aria-pressed="${!on}">${ic(on ? "eye" : "eyeoff")}</button>
          <button type="button" class="mini" data-act="itm-up" ${i === 0 ? "disabled" : ""} aria-label="Monter">${ic("up")}</button>
          <button type="button" class="mini" data-act="itm-down" ${i === last ? "disabled" : ""} aria-label="Descendre">${ic("down")}</button>
          <button type="button" class="mini danger" data-act="itm-del" aria-label="Supprimer">${ic("trash")}</button>
          <button type="button" class="mini chev" data-act="toggle" data-k="${it.id}" aria-expanded="${isOpen}" aria-label="Modifier">${ic("chev")}</button>
        </div>${isOpen ? `<div class="itm-b">${fieldsHTML(s.key, it)}</div>` : ""}</div>`;
    }
    function secPanel(s, i) {
      const m = C.SECTIONS[s.key], last = cv.sections.length - 1, isOpen = open.has("s:" + s.key);
      return `<section class="pnl ${s.visible ? "" : "off"}" data-dnd data-key="${s.key}">
        <div class="pnl-h"><span class="handle" title="Glisser pour réorganiser">${ic("grip")}</span>
          <h3>${m.title}<span class="cnt">${s.items.length}</span></h3>
          <button type="button" class="mini" data-act="sec-vis" title="${s.visible ? "Masquer la section" : "Afficher la section"}" aria-pressed="${!s.visible}">${ic(s.visible ? "eye" : "eyeoff")}</button>
          <button type="button" class="mini" data-act="sec-up" ${i === 0 ? "disabled" : ""} aria-label="Monter la section">${ic("up")}</button>
          <button type="button" class="mini" data-act="sec-down" ${i === last ? "disabled" : ""} aria-label="Descendre la section">${ic("down")}</button>
          <button type="button" class="mini chev" data-act="toggle" data-k="s:${s.key}" aria-expanded="${isOpen}" aria-label="Déplier">${ic("chev")}</button>
        </div>${isOpen ? `<div class="pnl-b"><div class="itms" data-list="${s.key}">${s.items.map((it, k) => itemHTML(s, it, k)).join("")}</div><button type="button" class="add" data-act="add" data-sec="${s.key}">${ic("plus")}${m.add}</button></div>` : ""}</section>`;
    }
    function renderEd(focusSel) {
      const top = ed.scrollTop;
      ed.innerHTML = photoPanel() + persoPanel() + `<div class="cvx-secs" id="secs" style="display:grid;gap:12px">${cv.sections.map(secPanel).join("")}</div>`;
      ed.scrollTop = top;
      if (focusSel) { const f = ed.querySelector(focusSel); if (f) { f.focus(); f.scrollIntoView({ block: "nearest", behavior: "smooth" }); } }
    }

    /* ═════ liaison des champs ═════ */
    const sec = (key) => cv.sections.find((s) => s.key === key);
    const item = (key, id) => sec(key).items.find((x) => x.id === id);
    function setBind(bind, value) {
      if (bind.startsWith("s:")) { const [, key, id, f] = bind.split(":"); const it = item(key, id); if (it) it[f] = value; return { key, id, f, it }; }
      const path = bind.split("."); let o = cv; while (path.length > 1) o = o[path.shift()]; o[path[0]] = value; return {};
    }
    function onField(e) {
      const el = e.target.closest("[data-bind]"); if (!el || el.tagName === "BUTTON") return;
      const r = setBind(el.dataset.bind, el.type === "checkbox" ? el.checked : el.value);
      if (r.it) {
        if (r.f === "current") { const end = ed.querySelector(`[data-bind="s:${r.key}:${r.id}:end"]`); if (end) end.disabled = el.checked; }
        const lab = ed.querySelector(`[data-label="${r.id}"]`); if (lab) lab.innerHTML = itemLabel(r.key, r.it);
      }
      if (el.dataset.bind === "show_passport_photo") { const fr = ed.querySelector("#phFrame"); if (fr) fr.classList.toggle("hidden-ph", !el.checked); }
      dirty();
    }
    ed.addEventListener("input", onField);
    ed.addEventListener("change", (e) => { if (e.target.type === "checkbox" || e.target.tagName === "SELECT") onField(e); });

    /* ═════ actions ═════ */
    const move = (arr, i, d) => { const j = i + d; if (j < 0 || j >= arr.length) return false; [arr[i], arr[j]] = [arr[j], arr[i]]; return true; };
    const hasContent = (it) => Object.entries(it).some(([k, x]) => !["id", "visible", "current", "level"].includes(k) && String(x || "").trim());
    ed.addEventListener("click", async (e) => {
      const b = e.target.closest("[data-act]"); if (!b) return;
      const act = b.dataset.act, card = b.closest("[data-dnd]");
      if (act === "toggle") {
        const k = b.dataset.k, was = open.has(k); was ? open.delete(k) : open.add(k);
        renderEd(!was && !k.includes(":") && k !== "photo" && k !== "perso" ? `[data-key="${k}"] .itm-b .input` : null); return;
      }
      if (act === "frame") { cv.photo_frame = b.dataset.v; renderEd(); dirty(); return; }
      if (act === "ph-import") { fileIn.value = ""; fileIn.click(); return; }
      if (act === "ph-crop") { recrop(); return; }
      if (act === "ph-del") {
        if (!(await confirmBox("Supprimer la photo passeport ?", "La photo sera retirée du CV. Vous pourrez en importer une autre à tout moment. Pour la cacher sans la supprimer, décochez plutôt « Afficher la photo ».", "Supprimer", true))) return;
        cv.passport_photo_url = null; cv.passport_crop_data = null; phErr = ""; renderEd(); dirty(); toast("Photo supprimée"); return;
      }
      if (act === "lvl") { const r = setBind(b.dataset.bind, +b.dataset.v); b.parentElement.querySelectorAll("button").forEach((x) => { x.classList.toggle("on", +x.dataset.v <= +b.dataset.v); x.setAttribute("aria-checked", String(x === b)); }); const lab = ed.querySelector(`[data-label="${r.id}"]`); if (lab) lab.innerHTML = itemLabel(r.key, r.it); dirty(); return; }
      if (act === "add") {
        const key = b.dataset.sec, it = { id: C.uid(), visible: true };
        C.SECTIONS[key].fields.forEach(([f, , t]) => (it[f] = t === "check" ? false : t === "level" ? 3 : ""));
        sec(key).items.push(it); open.add(it.id); renderEd(`[data-key="${it.id}"] .itm-b .input`); dirty(); return;
      }
      if (act.startsWith("sec-")) {
        const key = card.dataset.key, i = cv.sections.findIndex((s) => s.key === key);
        if (act === "sec-vis") { cv.sections[i].visible = !cv.sections[i].visible; toast(cv.sections[i].visible ? "Section affichée" : "Section masquée (rien n’est supprimé)"); }
        if (act === "sec-up") move(cv.sections, i, -1);
        if (act === "sec-down") move(cv.sections, i, 1);
        renderEd(act !== "sec-vis" ? `[data-key="${key}"] [data-act="${act}"]:not(:disabled)` : null); dirty(); return;
      }
      if (act.startsWith("itm-")) {
        const s = sec(card.dataset.sec), i = s.items.findIndex((x) => x.id === card.dataset.key), it = s.items[i];
        if (act === "itm-vis") it.visible = it.visible === false;
        if (act === "itm-up") move(s.items, i, -1);
        if (act === "itm-down") move(s.items, i, 1);
        if (act === "itm-del") {
          if (hasContent(it) && !(await confirmBox("Supprimer cette entrée ?", `« ${esc(it[C.SECTIONS[s.key].fields[0][0]] || "Entrée")} » sera supprimée du CV. Pour la garder sans l’afficher, utilisez plutôt l’œil.`, "Supprimer", true))) return;
          s.items.splice(i, 1); open.delete(it.id);
        }
        renderEd(["itm-up", "itm-down"].includes(act) ? `[data-key="${it.id}"] [data-act="${act}"]:not(:disabled)` : null); dirty(); return;
      }
    });

    /* ═════ glisser-déposer (sections et entrées) ═════ */
    let drag = null, dragList = null;
    ed.addEventListener("pointerdown", (e) => { const h = e.target.closest(".handle"); if (h) h.closest("[data-dnd]").draggable = true; });
    ed.addEventListener("pointerup", () => ed.querySelectorAll('[draggable="true"]').forEach((c) => { if (c !== drag) c.draggable = false; }));
    ed.addEventListener("dragstart", (e) => {
      const card = e.target.closest && e.target.closest("[data-dnd]"); if (!card || !card.draggable) return;
      drag = card; dragList = card.parentElement;
      e.dataTransfer.effectAllowed = "move"; try { e.dataTransfer.setData("text/plain", card.dataset.key); } catch (_) {}
      setTimeout(() => card.classList.add("dragging"));
    });
    ed.addEventListener("dragover", (e) => {
      if (!drag) return;
      let o = e.target.closest && e.target.closest("[data-dnd]");
      while (o && o.parentElement !== dragList) o = o.parentElement ? o.parentElement.closest("[data-dnd]") : null;
      if (!o) return;
      e.preventDefault(); if (o === drag) return;
      const r = o.getBoundingClientRect();
      dragList.insertBefore(drag, e.clientY > r.top + r.height / 2 ? o.nextSibling : o);
    });
    ed.addEventListener("drop", (e) => { if (drag) e.preventDefault(); });
    ed.addEventListener("dragend", () => {
      if (!drag) return;
      const keys = [...dragList.children].filter((c) => c.hasAttribute("data-dnd")).map((c) => c.dataset.key);
      if (dragList.id === "secs") cv.sections.sort((a, b) => keys.indexOf(a.key) - keys.indexOf(b.key));
      else { const s = sec(dragList.dataset.list); s.items.sort((a, b) => keys.indexOf(a.id) - keys.indexOf(b.id)); }
      drag = null; dragList = null; renderEd(); dirty();
    });

    /* ═════ photo passeport : import, contrôle, recadrage ═════ */
    function showErr(msg) { phErr = msg; open.add("photo"); renderEd(); if (msg) toast(msg, "err"); }
    function photoAction() {
      const has = !!(SU.CV.photoSrc(cv.passport_photo_url) && cv.passport_crop_data);
      if (has) recrop(); else { fileIn.value = ""; fileIn.click(); }
    }
    ed.addEventListener("keydown", (e) => { if (e.target.id === "phFrame" && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); photoAction(); } });
    ed.addEventListener("click", (e) => { if (e.target.closest("#phFrame")) photoAction(); });
    ed.addEventListener("dragover", (e) => { const f = e.target.closest && e.target.closest("#phFrame"); if (f && !drag && e.dataTransfer.types.includes("Files")) { e.preventDefault(); f.classList.add("drop"); } });
    ed.addEventListener("dragleave", (e) => { const f = e.target.closest && e.target.closest("#phFrame"); if (f) f.classList.remove("drop"); });
    ed.addEventListener("drop", (e) => { const f = e.target.closest && e.target.closest("#phFrame"); if (f && !drag && e.dataTransfer.files.length) { e.preventDefault(); f.classList.remove("drop"); handleFile(e.dataTransfer.files[0]); } });
    fileIn.addEventListener("change", () => handleFile(fileIn.files[0]));

    const loadImg = (src) => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; });
    async function handleFile(file) {
      if (!file) return;
      if (!C.PHOTO.types.includes(file.type)) return showErr(`Format non accepté (${file.type || "inconnu"}) : utilisez une image JPG, PNG ou WebP.`);
      if (file.size > C.PHOTO.maxBytes) return showErr(`Image trop lourde (${(file.size / 1048576).toFixed(1)} Mo) : 5 Mo maximum.`);
      const url = URL.createObjectURL(file); let img;
      try { img = await loadImg(url); } catch (_) { URL.revokeObjectURL(url); return showErr("Image illisible ou endommagée."); }
      const w0 = img.naturalWidth, h0 = img.naturalHeight;
      if (w0 < C.PHOTO.minW || h0 < C.PHOTO.minH) { URL.revokeObjectURL(url); return showErr(`Image trop petite (${w0} × ${h0} px) : 300 × 400 px minimum pour une impression nette.`); }
      // Réduction à 1400 px max et réencodage JPEG : poids maîtrisé et métadonnées (EXIF, GPS) supprimées.
      const k = Math.min(1, 1400 / Math.max(w0, h0)), w = Math.round(w0 * k), h = Math.round(h0 * k);
      const cnv = document.createElement("canvas"); cnv.width = w; cnv.height = h;
      const g = cnv.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, w, h); g.imageSmoothingQuality = "high"; g.drawImage(img, 0, 0, w, h);
      URL.revokeObjectURL(url);
      const data = cnv.toDataURL("image/jpeg", 0.88);
      const crop = await cropper({ src: data, w, h, crop: { zoom: 1, cx: 0.5, cy: h / w > 1.4 ? 0.4 : 0.5 }, isNew: true });
      if (!crop) return;
      const r = SU.CV.putPhoto(data); if (!r.ok) return showErr(r.err);
      cv.passport_photo_url = r.url; cv.passport_crop_data = crop; cv.show_passport_photo = true; phErr = "";
      open.add("photo"); renderEd(); dirty(); flashPhoto(); toast("Photo passeport ajoutée");
    }
    async function recrop() {
      const src = SU.CV.photoSrc(cv.passport_photo_url); if (!src || !cv.passport_crop_data) return;
      const c = cv.passport_crop_data;
      const crop = await cropper({ src, w: c.w, h: c.h, crop: c, isNew: false });
      if (!crop) return;
      cv.passport_crop_data = crop; renderEd(); dirty(); flashPhoto(); toast("Cadrage mis à jour");
    }
    function flashPhoto() { setTimeout(() => { scaleEl.classList.remove("pv-sheet-hl"); void scaleEl.offsetWidth; scaleEl.classList.add("pv-sheet-hl"); }, 60); }

    function cropper({ src, w, h, crop, isNew }) {
      return new Promise((resolve) => {
        const c = C.clampCrop(Object.assign({ zoom: 1, cx: 0.5, cy: 0.5 }, crop, { w, h }));
        const init = { ...c };
        const m = modal(`<h3>${isNew ? "Cadrer la photo passeport" : "Réajuster le cadrage"}</h3>
          <p style="margin:8px 0 0">Placez le visage dans l’ovale, le haut des épaules visible en bas du cadre.</p>
          <div class="crop-wrap">
            <div class="crop-stage" id="cs" tabindex="0" role="application" aria-label="Zone de recadrage. Flèches pour déplacer, plus et moins pour zoomer.">
              <img src="${esc(src)}" alt="" draggable="false"><div class="crop-grid"></div>
              <div class="crop-guide"><span class="lbl">Repère visage</span><i class="oval"></i><i class="chin"></i></div>
            </div>
            <div class="crop-side"><b style="font-weight:400;color:var(--ink)">Aperçu sur le CV</b><div class="crop-thumb"><img src="${esc(src)}" alt=""></div><span>35 × 45 mm · 3:4</span></div>
          </div>
          <div class="crop-ctl"><button type="button" class="mini" id="zo" aria-label="Dézoomer">${ic("minus")}</button><input type="range" id="zr" min="1" max="4" step="0.01" aria-label="Zoom"><button type="button" class="mini" id="zi" aria-label="Zoomer">${ic("plus")}</button><span class="z" id="zv"></span>
            <button type="button" class="btn btn-quiet btn-sm" id="cc">Centrer</button><button type="button" class="btn btn-quiet btn-sm" id="cr">Réinitialiser</button></div>
          <p class="crop-tips">Glisser pour déplacer · molette ou curseur pour zoomer · clavier : flèches et + / −.</p>
          <div class="actions"><button type="button" class="btn btn-quiet" data-close>Annuler</button><button type="button" class="btn btn-primary" id="okc">${ic("check")}Valider le cadrage</button></div>`, { cls: "crop-modal" });
        const el = m.el, stage = el.querySelector("#cs"), imgs = el.querySelectorAll(".crop-stage img,.crop-thumb img"), zr = el.querySelector("#zr");
        function apply() { C.clampCrop(c); const s = C.cropStyle(c); imgs.forEach((i) => i.setAttribute("style", s)); zr.value = c.zoom; el.querySelector("#zv").textContent = Math.round(c.zoom * 100) + " %"; }
        function zoomTo(z) { c.zoom = z; apply(); }
        let start = null;
        stage.addEventListener("pointerdown", (e) => { start = { x: e.clientX, y: e.clientY, cx: c.cx, cy: c.cy }; stage.setPointerCapture(e.pointerId); stage.classList.add("grabbing"); });
        stage.addEventListener("pointermove", (e) => {
          if (!start) return;
          const r = stage.getBoundingClientRect(), { wp, hp } = C.cropSize(c);
          c.cx = start.cx - (e.clientX - start.x) / (r.width * wp / 100);
          c.cy = start.cy - (e.clientY - start.y) / (r.height * hp / 100); apply();
        });
        const end = () => { start = null; stage.classList.remove("grabbing"); };
        stage.addEventListener("pointerup", end); stage.addEventListener("pointercancel", end);
        stage.addEventListener("wheel", (e) => { e.preventDefault(); zoomTo(c.zoom * Math.exp(-e.deltaY * 0.0015)); }, { passive: false });
        stage.addEventListener("keydown", (e) => {
          const step = 0.01 / c.zoom, k = e.key;
          if (k === "ArrowLeft") c.cx -= step; else if (k === "ArrowRight") c.cx += step; else if (k === "ArrowUp") c.cy -= step; else if (k === "ArrowDown") c.cy += step;
          else if (k === "+" || k === "=") c.zoom *= 1.05; else if (k === "-") c.zoom /= 1.05; else return;
          e.preventDefault(); apply();
        });
        zr.addEventListener("input", () => zoomTo(+zr.value));
        el.querySelector("#zi").onclick = () => zoomTo(c.zoom * 1.1);
        el.querySelector("#zo").onclick = () => zoomTo(c.zoom / 1.1);
        el.querySelector("#cc").onclick = () => { c.cx = 0.5; c.cy = 0.5; apply(); };
        el.querySelector("#cr").onclick = () => { Object.assign(c, init); apply(); };
        let done = false;
        el.querySelector("#okc").onclick = () => { done = true; m.close(); resolve({ zoom: +c.zoom.toFixed(4), cx: +c.cx.toFixed(4), cy: +c.cy.toFixed(4), w, h }); };
        const obs = new MutationObserver(() => { if (!document.body.contains(el)) { obs.disconnect(); if (!done) resolve(null); } });
        obs.observe(document.body, { childList: true });
        apply(); setTimeout(() => stage.focus(), 100);
      });
    }

    /* ═════ export PDF (impression A4) ═════ */
    function exportPDF() {
      flush();
      let root = document.getElementById("cvPrint");
      if (!root) { root = document.createElement("div"); root.id = "cvPrint"; document.body.appendChild(root); }
      root.innerHTML = C.render(cv, { photoSrc: SU.CV.photoSrc(cv.passport_photo_url), placeholder: false });
      const title = document.title; document.title = "CV - " + (cv.personal.full_name || "STEP-Up");
      document.body.classList.add("cv-printing");
      const done = () => { document.body.classList.remove("cv-printing"); document.title = title; removeEventListener("afterprint", done); };
      addEventListener("afterprint", done);
      const imgs = [...root.querySelectorAll("img")];
      Promise.all(imgs.map((i) => (i.complete ? 1 : new Promise((r) => (i.onload = i.onerror = r))))).then(() => setTimeout(() => window.print(), 60));
    }

    /* ═════ partage public + QR code ═════ */
    function loadQR() {
      if (window.qrcode) return Promise.resolve(window.qrcode);
      return new Promise((res, rej) => { const s = document.createElement("script"); s.src = QR_LIB; s.onload = () => res(window.qrcode); s.onerror = rej; document.head.appendChild(s); });
    }
    function drawQR(canvas, text) {
      const q = window.qrcode(0, "M"); q.addData(text); q.make();
      const n = q.getModuleCount(), size = canvas.width, cell = Math.floor(size / (n + 8)), off = Math.floor((size - cell * n) / 2), g = canvas.getContext("2d");
      g.fillStyle = "#fff"; g.fillRect(0, 0, size, size); g.fillStyle = "#061b31";
      for (let r = 0; r < n; r++) for (let k = 0; k < n; k++) if (q.isDark(r, k)) g.fillRect(off + k * cell, off + r * cell, cell, cell);
    }
    async function share() {
      flush();
      let s = SU.CV.mine();
      const m = modal(`<h3>Partager mon CV</h3>
        <div class="vis" style="margin-top:12px"><div><b id="visT1"></b><small id="visT2"></small></div><input type="checkbox" class="tg" id="visIn" aria-label="Rendre le CV public"></div>
        <div class="field" style="margin-top:16px"><label for="slugIn">Adresse personnalisée</label>
          <div class="share-row"><span style="align-self:center;font-size:13px;color:var(--slate);white-space:nowrap">${esc(location.host)}/cv/</span><input class="input" id="slugIn" value="${esc(s.slug)}" spellcheck="false"><button type="button" class="btn btn-quiet btn-sm" id="slugOk">Enregistrer</button></div>
          <span class="err-msg" id="slugErr"></span></div>
        <div class="share-row" style="margin-top:12px"><input class="input" id="urlIn" readonly aria-label="Lien public"><button type="button" class="btn btn-ghost btn-sm" id="cpy">${ic("copy")}Copier</button><a class="btn btn-quiet btn-sm" id="opn" target="_blank" rel="noopener">${ic("ext")}Ouvrir</a></div>
        <div class="qr-box" id="qrBox"><canvas id="qrC" width="336" height="336" aria-label="QR code vers le CV public"></canvas>
          <div><b style="font-weight:400">QR code</b><p style="font-size:13px;margin:6px 0 12px">Il ouvre toujours la dernière version enregistrée de votre CV. À ajouter sur une carte de visite ou à montrer en entretien.</p>
          <button type="button" class="btn btn-primary btn-sm" id="qrDl">${ic("dl")}Télécharger (PNG)</button><p id="qrNote" style="font-size:12px;margin:10px 0 0"></p></div></div>
        <div class="actions"><button type="button" class="btn btn-primary" data-close>Terminé</button></div>`);
      const el = m.el, cnv = el.querySelector("#qrC");
      const link = () => `${location.origin}/cv/${s.slug}`;
      async function paint() {
        el.querySelector("#visIn").checked = s.is_public;
        el.querySelector("#visT1").textContent = s.is_public ? "CV public" : "CV privé";
        el.querySelector("#visT2").textContent = s.is_public ? "Toute personne qui a le lien ou le QR code peut le consulter (lecture seule)." : "Seul vous pouvez voir votre CV. Le lien et le QR code ne l’affichent pas.";
        el.querySelector("#urlIn").value = link(); el.querySelector("#opn").href = "/cv/" + s.slug;
        el.querySelector("#qrBox").classList.toggle("off", !s.is_public);
        el.querySelector("#qrDl").disabled = !s.is_public;
        const note = el.querySelector("#qrNote");
        try { await loadQR(); drawQR(cnv, link()); note.textContent = s.is_public ? "" : "Rendez le CV public pour activer le QR code."; }
        catch (_) { note.textContent = "QR code indisponible hors connexion (bibliothèque non chargée). Le lien fonctionne."; }
      }
      el.querySelector("#visIn").addEventListener("change", (e) => { s = SU.CV.setVisibility(e.target.checked).cv; paint(); toast(s.is_public ? "CV public : le lien est actif" : "CV privé"); });
      el.querySelector("#slugOk").addEventListener("click", () => {
        const r = SU.CV.setSlug(el.querySelector("#slugIn").value);
        el.querySelector("#slugErr").textContent = r.ok ? "" : r.err;
        if (r.ok) { s = r.cv; el.querySelector("#slugIn").value = s.slug; paint(); toast("Adresse mise à jour"); }
      });
      el.querySelector("#cpy").addEventListener("click", async (e) => { try { await navigator.clipboard.writeText(link()); e.currentTarget.lastChild.textContent = "Copié"; } catch (_) { el.querySelector("#urlIn").select(); } });
      el.querySelector("#qrDl").addEventListener("click", () => { const a = document.createElement("a"); a.href = cnv.toDataURL("image/png"); a.download = `qr-cv-${s.slug}.png`; a.click(); });
      paint();
    }

    /* ═════ versions ═════ */
    async function history() {
      flush();
      const V = SU.CV.mine().versions || [];
      const fmt = (iso) => new Date(iso).toLocaleString("fr-FR", { dateStyle: "medium", timeStyle: "short" });
      const m = modal(`<h3>Versions du CV</h3><p>Une version est créée à chaque clic sur « Mettre à jour mon CV » (10 dernières conservées). L’enregistrement automatique met à jour le brouillon courant.</p>
        <ul class="hist">${V.length ? V.map((x) => `<li><span><b style="font-weight:400">Version ${x.version}</b> · ${fmt(x.saved_at)} · ${esc(C.TEMPLATES[x.template] || "")}</span><button type="button" class="btn btn-quiet btn-sm" data-v="${x.version}">Restaurer</button></li>`).join("") : `<li>Aucune version pour l’instant.</li>`}</ul>
        <div class="actions"><button type="button" class="btn btn-primary" data-close>Fermer</button></div>`);
      m.el.querySelectorAll("[data-v]").forEach((b) => b.addEventListener("click", async () => {
        const n = +b.dataset.v; m.close();
        if (!(await confirmBox(`Restaurer la version ${n} ?`, "Le contenu actuel sera remplacé. Il reste récupérable : une nouvelle version est créée.", "Restaurer"))) return;
        const r = SU.CV.restore(n); if (!r.ok) return toast(r.err, "err");
        cv = r.cv; bar(); renderEd(); pv(); status("saved"); toast(`Version ${n} restaurée (nouvelle version ${r.cv.version})`);
      }));
    }

    bar(); renderEd(); pv(); status(cv.updated_at ? "saved" : "dirty", cv.updated_at ? null : "Pas encore enregistré");
  }

  window.CVEditor = { mount };
})();
