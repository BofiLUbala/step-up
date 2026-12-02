/* ─────────────────────────────────────────────────────────────
   STEP-Up · Composants de saisie réutilisables (vanilla JS, ARIA combobox)
     SURef.CountryCitySelect(el, opts)    Pays (monde) → Ville en cascade
     SURef.UniversityAutocomplete(el, o)  Universités validées + « Autre » (sous-formulaire)
     SURef.IncrementalSelect(el, opts)    Liste fermée filtrée à la frappe (niveau d'étude…)
     SURef.AssistedInput(el, opts)        Saisie assistée + création normalisée (filière…)
   Chaque composant expose : get(), set(v), validate() → "" ou message, focus().
   Dépend de window.SU (store.js) et window.SUData (ref-data.js).
   ───────────────────────────────────────────────────────────── */
(function () {
  const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const f1 = (c) => c.normalize("NFD").charAt(0).toLowerCase(); // pliage caractère par caractère (garde les positions)
  const foldKeep = (s) => [...String(s || "")].map(f1).join("");
  const fold = (s) => window.SU.Ref.fold(s);
  let seq = 0;
  function mark(text, q) {
    if (!q) return esc(text);
    const i = foldKeep(text).indexOf(foldKeep(q).trim()); if (i < 0) return esc(text);
    const n = q.trim().length; return esc(text.slice(0, i)) + "<mark>" + esc(text.slice(i, i + n)) + "</mark>" + esc(text.slice(i + n));
  }
  function score(item, q) { // 0 = commence par, 1 = mot qui commence par, 2 = contient, -1 = absent
    if (!q) return 0;
    const t = fold(item.label + " " + (item.keys || "")), k = fold(q);
    if (fold(item.label).startsWith(k)) return 0;
    if ((" " + t).includes(" " + k)) return 1;
    return t.includes(k) ? 2 : -1;
  }
  const rank = (items, q, max = 60) => items.map((it) => [it, score(it, q)]).filter((x) => x[1] >= 0).sort((a, b) => a[1] - b[1] || a[0].label.localeCompare(b[0].label, "fr")).slice(0, max).map((x) => x[0]);

  /* ═════ Combo : base accessible commune ═════ */
  function Combo(root, o) {
    const id = "cb" + ++seq;
    root.classList.add("cb");
    root.innerHTML = `${o.label ? `<label class="cb-l" for="${id}">${esc(o.label)}${o.required ? ' <span class="cb-req" aria-hidden="true">*</span>' : ""}</label>` : ""}
      <div class="cb-box"><span class="cb-chips"></span><input id="${id}" class="cb-in" type="text" autocomplete="off" spellcheck="false" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="${id}-l" placeholder="${esc(o.placeholder || "")}" ${o.required ? 'aria-required="true"' : ""}>
      <button type="button" class="cb-x" aria-label="Effacer" tabindex="-1" hidden>×</button><svg class="cb-chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>
      <ul class="cb-list" id="${id}-l" role="listbox" ${o.multiple ? 'aria-multiselectable="true"' : ""} hidden></ul></div>
      <span class="cb-hint" id="${id}-h">${esc(o.hint || "")}</span>`;
    const input = root.querySelector(".cb-in"), list = root.querySelector(".cb-list"), x = root.querySelector(".cb-x"), chips = root.querySelector(".cb-chips"), hint = root.querySelector(".cb-hint");
    input.setAttribute("aria-describedby", `${id}-h`);
    let opts = [], active = -1, value = o.multiple ? [] : null, typing = false;
    const label = (v) => (o.labelOf ? o.labelOf(v) : v == null ? "" : String(v));
    function paintValue() {
      if (o.multiple) {
        chips.innerHTML = value.map((v, i) => `<span class="cb-chip">${esc(label(v))}<button type="button" data-rm="${i}" aria-label="Retirer ${esc(label(v))}">×</button></span>`).join("");
        input.value = ""; x.hidden = true;
      } else { input.value = label(value); x.hidden = !input.value || o.disabled; }
      root.classList.toggle("has-v", o.multiple ? value.length > 0 : value != null && value !== "");
    }
    function render() {
      const q = typing ? input.value : "";
      let items = o.items(q).filter((it) => !(o.multiple && value.includes(it.value)));
      opts = items.map((it) => ({ type: "item", it }));
      const create = o.create && q.trim() && !items.some((it) => fold(it.label) === fold(q)) ? o.create(q) : null;
      if (create) opts.push({ type: "create", it: create });
      const foot = o.footer ? o.footer(q, items.length) : null;
      if (foot) opts.push({ type: "footer", it: foot });
      list.innerHTML = (opts.length ? "" : `<li class="cb-empty" role="presentation">${esc(o.empty ? o.empty(q) : "Aucun résultat")}</li>`) +
        opts.map((op, i) => `<li id="${id}-o${i}" role="option" class="cb-opt cb-${op.type}" data-i="${i}" aria-selected="false">${op.type === "item"
          ? `${op.it.icon ? `<span class="cb-ic" aria-hidden="true">${op.it.icon}</span>` : ""}<span class="cb-t">${mark(op.it.label, q)}${op.it.badge ? ` <em class="cb-badge">${esc(op.it.badge)}</em>` : ""}</span>${op.it.hint ? `<small>${esc(op.it.hint)}</small>` : ""}`
          : `<span class="cb-t">${op.it.html || esc(op.it.label)}</span>${op.it.hint ? `<small>${esc(op.it.hint)}</small>` : ""}`}</li>`).join("");
      setActive(opts.length ? 0 : -1);
    }
    function setActive(i) {
      active = i;
      list.querySelectorAll(".cb-opt").forEach((li, k) => { const on = k === i; li.classList.toggle("on", on); li.setAttribute("aria-selected", String(on)); if (on) li.scrollIntoView({ block: "nearest" }); });
      if (i >= 0) input.setAttribute("aria-activedescendant", `${id}-o${i}`); else input.removeAttribute("aria-activedescendant");
    }
    function open() { if (o.disabled) return; list.hidden = false; input.setAttribute("aria-expanded", "true"); root.classList.add("open"); render(); }
    function close() { list.hidden = true; input.setAttribute("aria-expanded", "false"); root.classList.remove("open"); typing = false; }
    function pick(i) {
      const op = opts[i]; if (!op) return;
      if (op.type === "footer") { close(); o.onFooter && o.onFooter(input.value); return; }
      const v = op.it.value;
      if (o.multiple) { if (!value.includes(v)) value.push(v); typing = false; paintValue(); render(); input.focus(); }
      else { value = v; typing = false; paintValue(); close(); }
      setError(""); o.onChange && o.onChange(api.get(), op);
    }
    function commitTyped() {
      const q = input.value.trim(); if (!typing) return;
      if (!q) { if (!o.multiple && value != null) { value = null; paintValue(); o.onChange && o.onChange(api.get()); } return; }
      const exact = o.items(q).find((it) => fold(it.label) === fold(q) || (it.alt && it.alt.some((a) => fold(a) === fold(q))));
      if (exact) { if (o.multiple) { if (!value.includes(exact.value)) value.push(exact.value); } else value = exact.value; paintValue(); o.onChange && o.onChange(api.get()); return; }
      if (o.create) { const c = o.create(q); if (c) { if (o.multiple) value.push(c.value); else value = c.value; paintValue(); o.onChange && o.onChange(api.get(), { type: "create", it: c }); return; } }
      paintValue(); // valeur non reconnue : on revient à la sélection précédente
      if (o.strict) setError(o.strictMsg || "Choisissez une valeur dans la liste.");
    }
    function setError(msg) { root.classList.toggle("bad", !!msg); hint.textContent = msg || o.hint || ""; hint.classList.toggle("err", !!msg); input.setAttribute("aria-invalid", msg ? "true" : "false"); }
    input.addEventListener("focus", () => { if (!o.disabled) open(); });
    input.addEventListener("input", () => { typing = true; x.hidden = !input.value; open(); });
    input.addEventListener("keydown", (e) => {
      if (e.key === "ArrowDown") { e.preventDefault(); if (list.hidden) open(); else setActive(Math.min(opts.length - 1, active + 1)); }
      else if (e.key === "ArrowUp") { e.preventDefault(); setActive(Math.max(0, active - 1)); }
      else if (e.key === "Enter") { if (!list.hidden && active >= 0) { e.preventDefault(); pick(active); } else if (typing) { e.preventDefault(); commitTyped(); close(); } }
      else if (e.key === "Escape") { if (!list.hidden) { e.preventDefault(); e.stopPropagation(); typing = false; paintValue(); close(); } }
      else if (e.key === "Tab") { commitTyped(); close(); }
      else if (e.key === "Backspace" && o.multiple && !input.value && value.length) { value.pop(); paintValue(); o.onChange && o.onChange(api.get()); }
    });
    input.addEventListener("blur", () => setTimeout(() => { if (!root.contains(document.activeElement)) { commitTyped(); close(); } }, 120));
    list.addEventListener("mousedown", (e) => { e.preventDefault(); const li = e.target.closest("[data-i]"); if (li) pick(+li.dataset.i); });
    list.addEventListener("mousemove", (e) => { const li = e.target.closest("[data-i]"); if (li && +li.dataset.i !== active) setActive(+li.dataset.i); });
    x.addEventListener("mousedown", (e) => { e.preventDefault(); value = o.multiple ? [] : null; typing = true; input.value = ""; paintValue(); input.focus(); open(); o.onChange && o.onChange(api.get()); });
    chips.addEventListener("click", (e) => { const b = e.target.closest("[data-rm]"); if (b) { value.splice(+b.dataset.rm, 1); paintValue(); o.onChange && o.onChange(api.get()); input.focus(); } });
    root.querySelector(".cb-box").addEventListener("mousedown", (e) => { if (e.target === e.currentTarget || e.target.classList.contains("cb-chev")) { e.preventDefault(); input.focus(); } });
    const api = {
      get: () => (o.multiple ? value.slice() : value),
      set(v) { value = o.multiple ? (v || []).slice() : v ?? null; typing = false; paintValue(); setError(""); },
      setDisabled(d) { o.disabled = d; input.disabled = d; root.classList.toggle("dis", d); paintValue(); },
      validate() { commitTyped(); const empty = o.multiple ? !value.length : value == null || value === ""; const msg = o.required && empty ? (o.requiredMsg || "Champ obligatoire.") : ""; setError(msg); return msg; },
      setError, focus: () => input.focus(), refresh: () => { if (!list.hidden) render(); paintValue(); }, input,
    };
    if (o.disabled) api.setDisabled(true);
    api.set(o.value);
    return api;
  }

  /* ═════ IncrementalSelect : liste fermée ═════ */
  function IncrementalSelect(root, o) {
    const all = () => (typeof o.items === "function" ? o.items() : o.items);
    return Combo(root, Object.assign({ strict: true, placeholder: "Tapez pour filtrer…" }, o, {
      items: (q) => rank(all(), q, o.max || 50),
      labelOf: (v) => (all().find((it) => it.value === v) || {}).label || "",
    }));
  }

  /* ═════ AssistedInput : suggestions + nouvelle valeur normalisée ═════ */
  function AssistedInput(root, o) {
    const Ref = window.SU.Ref;
    const src = () => (typeof o.source === "function" ? o.source() : o.source).map((s) => (typeof s === "string" ? { value: s, label: s } : s));
    return Combo(root, Object.assign({ placeholder: "Commencez à taper…" }, o, {
      items: (q) => rank(src(), q, o.max || 12),
      labelOf: (v) => v || "",
      create: (q) => { const n = Ref.normalizeLabel(q); return n ? { value: n, label: `Ajouter « ${n} »`, hint: o.createHint || "Nouvelle valeur : elle enrichira le référentiel" } : null; },
    }));
  }

  /* ═════ CountryCitySelect : pays du monde → villes en cascade ═════ */
  function CountryCitySelect(root, o = {}) {
    const Ref = window.SU.Ref;
    root.classList.add("ccs");
    root.innerHTML = `<div class="ccs-c"></div><div class="ccs-v"></div>`;
    const countryItems = () => Ref.countries().map((c) => ({ value: c.iso, label: c.name, hint: c.iso, icon: Ref.flag(c.iso), keys: `${c.iso} ${c.alias || ""}` }));
    const country = Combo(root.querySelector(".ccs-c"), {
      label: (o.labels && o.labels.country) || "Pays", required: o.required, strict: true, placeholder: "Rechercher un pays…", hint: o.countryHint || "",
      requiredMsg: "Choisissez un pays.", strictMsg: "Choisissez un pays dans la liste.",
      items: (q) => rank(countryItems(), q, 40), labelOf: (iso) => { const c = Ref.country(iso); return c ? `${Ref.flag(iso)} ${c.name}` : ""; }, value: o.country || null,
      onChange: (iso) => { syncIso(iso); city.set(null); city.setDisabled(!iso); city.refresh(); if (iso && o.autoFocusCity !== false && document.activeElement === country.input) setTimeout(() => city.focus(), 0); o.onChange && o.onChange(api.get()); },
    });
    const city = Combo(root.querySelector(".ccs-v"), {
      label: (o.labels && o.labels.city) || "Ville", required: o.required, placeholder: "Rechercher ou saisir une ville…", requiredMsg: "Indiquez une ville.",
      hint: "Ville absente ? Tapez-la puis validez.",
      items: (q) => { const iso = country.get(); return iso ? rank(Ref.cities(iso).map((c, i) => ({ value: c, label: c, hint: i === 0 ? "Capitale" : "" })), q, 60) : []; },
      empty: () => (country.get() ? "Aucune ville trouvée" : "Choisissez d’abord un pays"),
      labelOf: (v) => v || "",
      create: (q) => { const n = Ref.normalizeLabel(q).replace(/(^|[\s-])([a-zà-ÿ])/g, (m, a, b) => a + b.toUpperCase()); return n && country.get() ? { value: n, label: `Utiliser « ${n} »`, hint: "Ville non référencée : elle sera ajoutée" } : null; },
      value: o.city || null, disabled: !o.country,
      onChange: () => o.onChange && o.onChange(api.get()),
    });
    // Expose le pays choisi aux autres champs (ex. indicatif téléphonique, js/phone.js)
    function syncIso(iso) { if (iso) root.dataset.isoCountry = iso; else delete root.dataset.isoCountry; root.dispatchEvent(new CustomEvent("su:country", { detail: iso, bubbles: true })); }
    if (o.country) root.dataset.isoCountry = o.country;
    const api = {
      get: () => ({ country: country.get(), city: city.get() }),
      set(v) { country.set(v && v.country); syncIso(v && v.country); city.setDisabled(!(v && v.country)); city.set(v && v.city); },
      validate() { return country.validate() || city.validate(); },
      persistCity() { const v = api.get(); if (v.country && v.city) Ref.addCity(v.country, v.city); },
      focus: () => country.focus(),
    };
    return api;
  }

  /* ═════ UniversityAutocomplete : référentiel validé + « Autre » ═════ */
  function UniversityAutocomplete(root, o = {}) {
    const Ref = window.SU.Ref;
    root.classList.add("ua");
    root.innerHTML = `<div class="ua-c"></div><div class="ua-other" hidden></div>`;
    const otherBox = root.querySelector(".ua-other");
    let other = null, ccs = null;
    const items = () => Ref.universities().map((u) => {
      const c = Ref.country(u.country);
      return { value: u.id, label: u.name, hint: [u.sigle, [u.city, c && c.name].filter(Boolean).join(", ")].filter(Boolean).join(" · "), keys: `${u.sigle} ${u.city}`, badge: u.status !== "validee" ? "En attente de validation" : "" };
    });
    const combo = Combo(root.querySelector(".ua-c"), {
      label: o.label || "Université / Institut supérieur", required: o.required, strict: true, placeholder: "Nom ou sigle (ex. UNIKIN, ISC…)",
      requiredMsg: "Choisissez votre établissement ou « Autre ».", strictMsg: "Choisissez un établissement dans la liste, ou « Autre ».",
      items: (q) => rank(items(), q, 30),
      labelOf: (id) => { const u = Ref.university(id); return u ? `${u.name}${u.sigle ? " (" + u.sigle + ")" : ""}` : ""; },
      footer: (q, n) => ({ html: `<b>Autre</b> — ${n ? "mon établissement n’est pas dans la liste" : `« ${esc(q || "…")} » n’est pas encore référencé`}`, hint: "Ajouter un établissement (validation par l’administrateur)" }),
      onFooter: (q) => showOther(q),
      value: o.value || null,
      onChange: (id) => { if (id) hideOther(); o.onChange && o.onChange(api.get()); },
    });
    function showOther(q) {
      combo.set(null); otherBox.hidden = false; root.classList.add("is-other");
      const d = other || { name: q || "", sigle: "", type: "", country: "CD", city: "", address: { avenue: "", numero: "", commune: "" }, website: "" };
      otherBox.innerHTML = `<div class="ua-h"><b>Ajouter mon établissement</b><button type="button" class="ua-cancel">Annuler</button></div>
        <p class="ua-p">Il sera enregistré avec le statut « en attente de validation » et vérifié par l’administrateur STEP-Up. Vous pouvez l’utiliser dès maintenant.</p>
        <div class="ua-g"><div class="field" style="grid-column:1/-1"><label>Nom complet <span class="cb-req">*</span></label><input class="input" data-o="name" value="${esc(d.name)}" placeholder="Ex. Institut Supérieur Pédagogique de la Gombe"></div>
          <div class="field"><label>Sigle</label><input class="input" data-o="sigle" value="${esc(d.sigle)}" placeholder="Ex. ISP Gombe"></div>
          <div class="field"><span class="flabel">Statut</span><div class="ua-seg" role="radiogroup"><label><input type="radio" name="ua-t-${root.dataset.k || (root.dataset.k = ++seq)}" value="public" ${d.type === "public" ? "checked" : ""}>Public</label><label><input type="radio" name="ua-t-${root.dataset.k}" value="prive" ${d.type === "prive" ? "checked" : ""}>Privé</label></div></div>
          <div class="ua-ccs" style="grid-column:1/-1"></div>
          <div class="field"><label>Avenue / rue <span class="cb-req">*</span></label><input class="input" data-o="avenue" value="${esc(d.address.avenue)}"></div>
          <div class="field"><label>Numéro</label><input class="input" data-o="numero" value="${esc(d.address.numero)}"></div>
          <div class="field"><label>Commune / quartier <span class="cb-req">*</span></label><input class="input" data-o="commune" value="${esc(d.address.commune)}"></div>
          <div class="field"><label>Site web</label><input class="input" data-o="website" type="url" value="${esc(d.website)}" placeholder="https://"></div></div>
        <div class="ua-err" role="alert"></div>`;
      ccs = CountryCitySelect(otherBox.querySelector(".ua-ccs"), { country: d.country, city: d.city, required: true, labels: { country: "Pays de l’établissement", city: "Ville" }, autoFocusCity: true });
      otherBox.querySelector(".ua-cancel").onclick = () => { other = null; hideOther(); combo.focus(); };
      otherBox.addEventListener("input", () => { other = read(); o.onChange && o.onChange(api.get()); });
      setTimeout(() => otherBox.querySelector('[data-o="name"]').focus(), 30);
      other = read();
    }
    function hideOther() { otherBox.hidden = true; otherBox.innerHTML = ""; root.classList.remove("is-other"); ccs = null; other = null; }
    function read() {
      const g = (k) => (otherBox.querySelector(`[data-o="${k}"]`) || {}).value || "";
      const t = otherBox.querySelector("input[type=radio]:checked"), cc = ccs ? ccs.get() : {};
      return { name: g("name").trim(), sigle: g("sigle").trim(), type: t ? t.value : "", country: cc.country, city: cc.city, address: { avenue: g("avenue").trim(), numero: g("numero").trim(), commune: g("commune").trim() }, website: g("website").trim() };
    }
    const api = {
      get: () => (root.classList.contains("is-other") ? { university_id: null, other: read() } : { university_id: combo.get(), other: null }),
      set(v) { if (v && v.other) { other = v.other; showOther(v.other.name); } else { hideOther(); combo.set(v && v.university_id); } },
      validate() {
        if (!root.classList.contains("is-other")) return combo.validate();
        const d = read(), err = otherBox.querySelector(".ua-err");
        const msg = d.name.length < 4 ? "Indiquez le nom complet de l’établissement." : (ccs && ccs.validate()) || (!d.address.avenue || !d.address.commune ? "Adresse : avenue et commune/quartier sont obligatoires." : "");
        err.textContent = msg; return msg;
      },
      /* enregistre l'établissement « Autre » (statut en_attente_validation) et renvoie son id */
      commit(by) { const v = api.get(); if (v.university_id) return { ok: true, id: v.university_id }; const r = Ref.proposeUniversity(v.other, by); if (r.ok) { hideOther(); combo.set(r.id); } return r; },
      focus: () => combo.focus(),
    };
    if (o.other) showOther(o.other.name);
    return api;
  }

  /* ═════ SuperAdmin · Référentiels (universités à valider, filières, villes) ═════ */
  function adminView(v, q, ctx) {
    const SU = window.SU, Ref = SU.Ref, { ic, toast } = ctx;
    let tab = q.get("tab") || "univ", ust = "en_attente_validation", fq = "";
    const ST = { en_attente_validation: ["À valider", "warn"], validee: ["Validée", "ok"], rejetee: ["Rejetée", "err"] };
    v.innerHTML = `<div class="ph"><div><span class="eyebrow">Super administrateur</span><h1>Référentiels</h1><p>Universités proposées via « Autre », filières ajoutées par les utilisateurs, villes saisies. ${Ref.countries().length} pays et territoires référencés.</p></div>
      <button class="btn btn-primary" id="addU">${ic("plus")}Ajouter une université</button></div><div class="jtabs" role="tablist" id="rt"></div><div id="rb"></div>`;
    v.querySelector("#addU").onclick = () => uniDrawer(null);
    const cn = (iso) => { const c = Ref.country(iso); return c ? `${Ref.flag(iso)} ${c.name}` : iso || ""; };
    function draw() {
      const U = SU.db.universities, pend = U.filter((u) => u.status === "en_attente_validation").length, userF = Ref.fields().filter((f) => f.source === "utilisateur").length;
      const cities = Object.entries(SU.db.customCities || {}).reduce((a, [, l]) => a + l.length, 0);
      v.querySelector("#rt").innerHTML = [["univ", "Universités", pend, true], ["fil", "Filières", userF], ["ville", "Villes ajoutées", cities]].map(([k, l, n, hot]) => `<button type="button" role="tab" data-t="${k}" aria-selected="${tab === k}">${l}<em class="${hot && n && tab !== k ? "hot" : ""}">${n}</em></button>`).join("");
      v.querySelectorAll("#rt [data-t]").forEach((b) => b.onclick = () => { tab = b.dataset.t; draw(); });
      const box = v.querySelector("#rb");
      if (tab === "univ") {
        const L = U.filter((u) => u.status === ust);
        box.innerHTML = `<div class="chips-f">${Object.entries(ST).map(([k, [l]]) => `<button type="button" data-us="${k}" aria-pressed="${ust === k}">${l} (${U.filter((u) => u.status === k).length})</button>`).join("")}</div>
          <div class="tbl-wrap"><table class="tbl"><thead><tr><th>Établissement</th><th>Localisation</th><th>Adresse</th><th>Statut</th><th>Utilisateurs</th><th>Proposé</th><th></th></tr></thead><tbody>${L.length ? L.map((u, i) => {
            const by = u.created_by && SU.user(u.created_by);
            return `<tr style="animation-delay:${i * 30}ms;cursor:pointer" data-u="${u.id}"><td><b style="font-weight:400">${esc(u.name)}</b><span class="t2">${esc(u.sigle || "")}${u.type ? " · " + (u.type === "public" ? "Public" : "Privé") : ""}${u.website ? " · " + esc(u.website) : ""}</span></td>
              <td>${esc(u.city)}<span class="t2">${cn(u.country)}</span></td><td class="muted">${esc([u.address.avenue, u.address.numero, u.address.commune].filter(Boolean).join(", ") || "—")}</td>
              <td><span class="tag tn-${ST[u.status][1]}">${ST[u.status][0]}</span></td><td class="mono">${Ref.usage(u.id)}</td><td class="muted">${by ? esc(SU.name(by)) : "Référentiel"}${u.created_at ? `<span class="t2">${ctx.fmt(u.created_at)}</span>` : ""}</td>
              <td><button type="button" class="btn ${u.status === "en_attente_validation" ? "btn-primary" : "btn-quiet"} btn-sm">${u.status === "en_attente_validation" ? "Examiner" : "Modifier"}</button></td></tr>`;
          }).join("") : `<tr><td colspan="7"><div class="empty">${ic("check")}<div>Aucun établissement dans cette liste.</div></div></td></tr>`}</tbody></table></div>`;
        box.querySelectorAll("[data-us]").forEach((b) => b.onclick = () => { ust = b.dataset.us; draw(); });
        box.querySelectorAll("[data-u]").forEach((tr) => tr.onclick = () => uniDrawer(Ref.university(tr.dataset.u)));
      } else if (tab === "fil") {
        const F = Ref.fields().filter((f) => !fq || fold(f.name).includes(fold(fq))).sort((a, b) => (a.source === b.source ? a.name.localeCompare(b.name, "fr") : a.source === "utilisateur" ? -1 : 1));
        box.innerHTML = `<div class="jtools"><div class="search">${ic("search")}<input class="input" id="fq" placeholder="Rechercher une filière" value="${esc(fq)}"></div><span class="hint">${Ref.fields().length} filières · normalisation automatique (majuscule initiale, sigles conservés, doublons détectés sans accents ni casse)</span></div>
          <div class="tbl-wrap"><table class="tbl"><thead><tr><th>Filière</th><th>Origine</th><th>Utilisations</th><th></th></tr></thead><tbody>${F.map((f, i) => `<tr style="animation-delay:${Math.min(i, 20) * 20}ms"><td>${esc(f.name)}</td><td><span class="tag ${f.source === "utilisateur" ? "tn-warn" : "plain"}">${f.source === "utilisateur" ? "Ajoutée par un utilisateur" : "Référentiel"}</span></td><td class="mono">${f.uses || 0}</td>
            <td style="white-space:nowrap"><button type="button" class="btn btn-quiet btn-sm" data-merge="${f.id}">Fusionner…</button>${f.source === "utilisateur" ? `<button type="button" class="btn btn-quiet btn-sm" data-rmf="${f.id}" style="color:var(--err)">Supprimer</button>` : ""}</td></tr>`).join("")}</tbody></table></div>`;
        const fi = box.querySelector("#fq"); fi.oninput = (e) => { fq = e.target.value; const p = fi.selectionStart; draw(); const n = v.querySelector("#fq"); n.focus(); n.setSelectionRange(p, p); };
        box.querySelectorAll("[data-rmf]").forEach((b) => b.onclick = async () => { if (await ctx.confirmBox("Supprimer cette filière ?", "Elle ne sera plus proposée. Les profils qui l’utilisent la conservent.", "Supprimer", true)) { Ref.removeField(b.dataset.rmf); toast("Filière supprimée"); draw(); } });
        box.querySelectorAll("[data-merge]").forEach((b) => b.onclick = () => {
          const f = Ref.fields().find((x) => x.id === b.dataset.merge);
          const m = ctx.modal(`<h3>Fusionner « ${esc(f.name)} »</h3><p>Les profils et offres qui l’utilisent passeront sur la filière choisie.</p><div id="mt" style="margin-top:14px"></div><div class="actions"><button type="button" class="btn btn-quiet" data-close>Annuler</button><button type="button" class="btn btn-primary" id="mOk">Fusionner</button></div>`);
          const sel = IncrementalSelect(m.el.querySelector("#mt"), { label: "Fusionner dans", required: true, items: Ref.fields().filter((x) => x.id !== f.id).map((x) => ({ value: x.id, label: x.name })) });
          m.el.querySelector("#mOk").onclick = () => { if (sel.validate()) return; Ref.mergeField(f.id, sel.get()); m.close(); toast("Filières fusionnées"); draw(); };
        });
      } else {
        const C = Object.entries(SU.db.customCities || {}).filter(([, l]) => l.length);
        box.innerHTML = C.length ? `<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Pays</th><th>Villes saisies par les utilisateurs</th></tr></thead><tbody>${C.map(([iso, l]) => `<tr><td>${cn(iso)}</td><td>${l.map((c) => `<span class="tag plain" style="margin:2px">${esc(c)}</span>`).join("")}</td></tr>`).join("")}</tbody></table></div>`
          : `<div class="empty">${ic("check")}<div>Aucune ville ajoutée hors référentiel pour l’instant.</div></div>`;
      }
    }
    function uniDrawer(u) {
      const isNew = !u; u = u || { name: "", sigle: "", type: "", country: "CD", city: "", address: { avenue: "", numero: "", commune: "" }, website: "", status: "validee" };
      const pending = u.status === "en_attente_validation", by = u.created_by && SU.user(u.created_by);
      const d = ctx.drawer(isNew ? "Ajouter une université" : pending ? "Université à valider" : "Modifier l’université", `
        ${pending ? `<div class="alert warn">${ic("pen")}<span>Proposée par ${by ? esc(SU.name(by)) : "un utilisateur"} le ${ctx.fmtLong(u.created_at)} · utilisée par ${Ref.usage(u.id)} profil(s) ou dossier(s). Vérifiez l’orthographe et l’adresse, puis validez, rejetez ou fusionnez avec un établissement existant.</span></div>` : ""}
        <div class="field"><label>Nom complet <span class="cb-req">*</span></label><input class="input" data-e="name" value="${esc(u.name)}"></div>
        <div class="grid2"><div class="field"><label>Sigle</label><input class="input" data-e="sigle" value="${esc(u.sigle)}"></div><div class="field"><label>Statut</label><select class="input" data-e="type"><option value="">—</option><option value="public" ${u.type === "public" ? "selected" : ""}>Public</option><option value="prive" ${u.type === "prive" ? "selected" : ""}>Privé</option></select></div></div>
        <div id="eL"></div>
        <div class="grid2"><div class="field"><label>Avenue / rue</label><input class="input" data-e="avenue" value="${esc(u.address.avenue)}"></div><div class="field"><label>Numéro</label><input class="input" data-e="numero" value="${esc(u.address.numero)}"></div></div>
        <div class="grid2"><div class="field"><label>Commune / quartier</label><input class="input" data-e="commune" value="${esc(u.address.commune)}"></div><div class="field"><label>Site web</label><input class="input" data-e="website" value="${esc(u.website)}"></div></div>
        ${pending ? `<div class="blk"><h5>Doublon ?</h5><div id="eM"></div></div>` : ""}<div id="eE"></div>`,
        pending ? `<button type="button" class="btn btn-danger" id="eRej">Rejeter</button><button type="button" class="btn btn-ghost" id="eMer">Fusionner</button><button type="button" class="btn btn-primary" id="eOk">${ic("check")}Valider</button>`
          : `<button type="button" class="btn btn-quiet" data-close>Annuler</button><button type="button" class="btn btn-primary" id="eOk">Enregistrer</button>`);
      d.el.classList.add("wide");
      const el = d.el, g = (k) => el.querySelector(`[data-e="${k}"]`).value.trim();
      const loc = CountryCitySelect(el.querySelector("#eL"), { country: u.country, city: u.city, required: true, labels: { country: "Pays", city: "Ville" } });
      const mer = pending ? IncrementalSelect(el.querySelector("#eM"), { label: "Fusionner avec un établissement validé", placeholder: "Rechercher…", items: Ref.universities().filter((x) => x.status === "validee").map((x) => ({ value: x.id, label: x.name, hint: [x.sigle, x.city].filter(Boolean).join(" · "), keys: x.sigle })) }) : null;
      const edits = () => { const l = loc.get(); return { name: g("name"), sigle: g("sigle"), type: g("type"), country: l.country, city: l.city, address: { avenue: g("avenue"), numero: g("numero"), commune: g("commune") }, website: g("website") }; };
      const err = (t) => (el.querySelector("#eE").innerHTML = `<div class="alert err">${esc(t)}</div>`);
      el.querySelector("#eOk").onclick = () => {
        const e = edits(); if (e.name.length < 4) return err("Nom complet obligatoire."); if (loc.validate()) return;
        if (isNew) { const r = Ref.proposeUniversity(Object.assign({}, e, { address: { avenue: e.address.avenue || "—", numero: e.address.numero, commune: e.address.commune || "—" } })); if (!r.ok) return err(r.err); if (r.existing) { d.close(); toast("Établissement déjà référencé"); return; } Ref.reviewUniversity(r.id, "validee", { edits: e }); }
        else Ref.reviewUniversity(u.id, "validee", { edits: e });
        Ref.addCity(e.country, e.city); d.close(); toast(isNew ? "Université ajoutée au référentiel" : pending ? "Université validée · visible par tous" : "Université mise à jour"); draw(); ctx.refreshChrome && ctx.refreshChrome();
      };
      const rej = el.querySelector("#eRej"); if (rej) rej.onclick = async () => { if (await ctx.confirmBox("Rejeter cet établissement ?", "Il ne sera plus proposé. Les profils qui l’utilisent devront le corriger.", "Rejeter", true)) { Ref.reviewUniversity(u.id, "rejetee"); d.close(); toast("Établissement rejeté"); draw(); } };
      const mb = el.querySelector("#eMer"); if (mb) mb.onclick = () => { if (!mer.get()) { mer.setError("Choisissez l’établissement de destination."); mer.focus(); return; } const r = Ref.reviewUniversity(u.id, "merge", { mergeInto: mer.get() }); if (!r.ok) return err(r.err); d.close(); toast("Fusionné : profils et dossiers mis à jour"); draw(); };
    }
    draw();
  }

  window.SURef = { Combo, IncrementalSelect, AssistedInput, CountryCitySelect, UniversityAutocomplete, rank, mark, adminView };
})();
