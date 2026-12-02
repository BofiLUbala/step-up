/* ─────────────────────────────────────────────────────────────
   LangSwitcher · sélecteur de langue accessible, sans dépendance
   ─────────────────────────────────────────────────────────────
   Usage :
     const ls = LangSwitcher.create({
       mount: "#lang",                 // élément où insérer le bouton
       dict: { fr: {...}, en: {...} }, // traductions par clé
       storageKey: "stepup.lang",      // persistance localStorage
       defaultLang: "fr",
     });
     ls.set("ar"); ls.get(); ls.t("cle", { n: 3 });

   Dans le HTML :
     data-i18n="cle"                       → textContent traduit
     data-i18n-attr="placeholder:cle;aria-label:cle2" → attributs traduits
     class="translatable-content" ou data-rtl-zone → zone éditoriale :
       reçoit dir="rtl|ltr" et lang="…" ; le reste de la page (header,
       logo, navigation) n'est jamais inversé.
   Événement : document « langchange » (detail = { lang, dir, locale }).
   ───────────────────────────────────────────────────────────── */
(function () {
  const LANGS = [
    { code: "en", label: "EN", native: "English", dir: "ltr", locale: "en-GB" },
    { code: "zh", label: "ZH", native: "中文", dir: "ltr", locale: "zh-CN" },
    { code: "es", label: "ES", native: "Español", dir: "ltr", locale: "es-ES" },
    { code: "ar", label: "AR", native: "العربية", dir: "rtl", locale: "ar-u-nu-latn" },
    { code: "fr", label: "FR", native: "Français", dir: "ltr", locale: "fr-FR" },
  ];
  const UI = { // libellés du composant lui-même, dans chaque langue
    en: { label: "Choose language", current: "Current language: {name}", changed: "Language: {name}" },
    zh: { label: "选择语言", current: "当前语言：{name}", changed: "语言：{name}" },
    es: { label: "Elegir idioma", current: "Idioma actual: {name}", changed: "Idioma: {name}" },
    ar: { label: "اختر اللغة", current: "اللغة الحالية: {name}", changed: "اللغة: {name}" },
    fr: { label: "Choisir la langue", current: "Langue actuelle : {name}", changed: "Langue : {name}" },
  };
  const ICON_GLOBE = '<svg class="ls-ico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3z"/></svg>';
  const ICON_CHEV = '<svg class="ls-chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>';
  const ICON_CHECK = '<svg class="ls-check" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7"/></svg>';
  let seq = 0;

  const fill = (s, vars) => String(s).replace(/\{(\w+)\}/g, (_, k) => (vars && k in vars ? vars[k] : "{" + k + "}"));
  const store = {
    get(k) { try { return localStorage.getItem(k); } catch (_) { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch (_) {} },
  };

  function create(options) {
    const o = Object.assign({
      mount: null, dict: {}, storageKey: "lang", defaultLang: "fr", languages: LANGS,
      zoneSelector: ".translatable-content,[data-rtl-zone]", onChange: null, animate: true,
    }, options);
    const mount = typeof o.mount === "string" ? document.querySelector(o.mount) : o.mount;
    if (!mount) throw new Error("LangSwitcher : élément « mount » introuvable.");
    const L = o.languages, find = (c) => L.find((l) => l.code === c);
    const id = "ls" + ++seq;
    const reduced = false; // animations toujours actives

    /* ── langue initiale : choix enregistré → langue du navigateur → défaut ── */
    function initial() {
      const saved = store.get(o.storageKey);
      if (saved && find(saved)) return saved;
      for (const nav of navigator.languages || [navigator.language || ""]) {
        const m = find(String(nav).slice(0, 2).toLowerCase());
        if (m) return m.code;
      }
      return o.defaultLang;
    }

    /* ── rendu ── */
    mount.classList.add("ls");
    mount.setAttribute("dir", "ltr"); // le composant garde sa disposition quelle que soit la langue
    mount.innerHTML = `
      <button type="button" class="ls-btn" id="${id}-btn" aria-haspopup="listbox" aria-expanded="false" aria-controls="${id}-list">
        ${ICON_GLOBE}<span class="ls-code" aria-hidden="true"></span>${ICON_CHEV}
      </button>
      <ul class="ls-list" id="${id}-list" role="listbox" tabindex="-1" hidden>
        ${L.map((l) => `<li class="ls-opt" role="option" id="${id}-${l.code}" data-lang="${l.code}" aria-selected="false">
          <span class="ls-badge" aria-hidden="true">${l.label}</span>
          <span class="ls-native" lang="${l.code}" dir="${l.dir}">${l.native}</span>
          ${ICON_CHECK}</li>`).join("")}
      </ul>
      <span class="ls-live" aria-live="polite"></span>`;
    const btn = mount.querySelector(".ls-btn"), list = mount.querySelector(".ls-list"), live = mount.querySelector(".ls-live");
    const opts = [...list.querySelectorAll(".ls-opt")];
    let current = null, active = -1, closeTimer = 0, typed = "", typedTimer = 0;

    /* ── traduction ── */
    function t(key, vars, lang = current) {
      const v = (o.dict[lang] && o.dict[lang][key]) ?? (o.dict[o.defaultLang] && o.dict[o.defaultLang][key]);
      return v == null ? null : fill(v, vars);
    }
    function translate(lang) {
      document.querySelectorAll("[data-i18n]").forEach((el) => {
        const v = t(el.dataset.i18n, el.dataset.i18nVars ? JSON.parse(el.dataset.i18nVars) : null, lang);
        if (v != null) el.textContent = v;
      });
      document.querySelectorAll("[data-i18n-attr]").forEach((el) => {
        el.dataset.i18nAttr.split(";").forEach((pair) => {
          const [attr, key] = pair.split(":").map((s) => s.trim());
          const v = t(key, null, lang); if (attr && v != null) el.setAttribute(attr, v);
        });
      });
      const title = t("meta.title", null, lang); if (title) document.title = title;
    }

    /* ── application d'une langue ── */
    function set(code, { persist = true, announce = true } = {}) {
      const lang = find(code) || find(o.defaultLang);
      if (current === lang.code) return;
      const first = current === null;
      current = lang.code;

      // 1. Langue du document — on NE touche PAS à <html dir> : la mise en page globale reste stable.
      document.documentElement.lang = lang.code;
      document.documentElement.dataset.lang = lang.code;

      // 2. Zones éditoriales uniquement : dir + lang + classe d'état.
      const zones = document.querySelectorAll(o.zoneSelector);
      const swap = () => {
        translate(lang.code);
        zones.forEach((z) => {
          z.setAttribute("dir", lang.dir);
          z.setAttribute("lang", lang.code);
          z.classList.toggle("is-rtl", lang.dir === "rtl");
        });
        emit();
      };
      if (o.animate && !reduced && !first) {
        zones.forEach((z) => z.classList.add("ls-fading"));
        setTimeout(() => { if (current !== lang.code) return; swap(); requestAnimationFrame(() => zones.forEach((z) => z.classList.remove("ls-fading"))); }, 160);
      } else swap();

      // 3. Composant : bouton, options, libellés ARIA dans la nouvelle langue.
      const ui = UI[lang.code] || UI.en;
      btn.querySelector(".ls-code").textContent = lang.label;
      btn.setAttribute("aria-label", `${ui.label} · ${fill(ui.current, { name: lang.native })}`);
      btn.title = ui.label;
      list.setAttribute("aria-label", ui.label);
      opts.forEach((op) => op.setAttribute("aria-selected", String(op.dataset.lang === lang.code)));
      if (announce && !first) live.textContent = fill(ui.changed, { name: lang.native });

      if (persist) store.set(o.storageKey, lang.code);

      // Émis une fois le contenu traduit (après le fondu éventuel).
      function emit() {
        if (current !== lang.code) return; // une autre langue a été choisie entre-temps
        const detail = { lang: lang.code, dir: lang.dir, locale: lang.locale };
        document.dispatchEvent(new CustomEvent("langchange", { detail }));
        if (o.onChange) o.onChange(detail);
      }
    }

    /* ── ouverture / fermeture ── */
    const isOpen = () => btn.getAttribute("aria-expanded") === "true";
    function setActive(i) {
      active = (i + opts.length) % opts.length;
      opts.forEach((op, k) => op.classList.toggle("is-active", k === active));
      list.setAttribute("aria-activedescendant", opts[active].id);
      opts[active].scrollIntoView({ block: "nearest" });
    }
    function open() {
      clearTimeout(closeTimer);
      list.hidden = false;
      btn.setAttribute("aria-expanded", "true");
      mount.classList.add("is-open");
      requestAnimationFrame(() => list.classList.add("is-open"));
      setActive(Math.max(0, opts.findIndex((op) => op.dataset.lang === current)));
      list.focus({ preventScroll: true });
    }
    function close(focusBtn = true) {
      if (!isOpen()) return;
      btn.setAttribute("aria-expanded", "false");
      mount.classList.remove("is-open");
      list.classList.remove("is-open");
      list.removeAttribute("aria-activedescendant");
      closeTimer = setTimeout(() => { list.hidden = true; }, reduced ? 0 : 180);
      if (focusBtn) btn.focus({ preventScroll: true });
    }
    function choose(i) { const c = opts[i].dataset.lang; close(); set(c); }

    btn.addEventListener("click", () => (isOpen() ? close() : open()));
    btn.addEventListener("keydown", (e) => {
      if (["ArrowDown", "ArrowUp", "Enter", " "].includes(e.key)) {
        e.preventDefault(); open();
        if (e.key === "ArrowUp") setActive(active - 1);
      }
    });
    list.addEventListener("keydown", (e) => {
      switch (e.key) {
        case "ArrowDown": e.preventDefault(); setActive(active + 1); break;
        case "ArrowUp": e.preventDefault(); setActive(active - 1); break;
        case "Home": e.preventDefault(); setActive(0); break;
        case "End": e.preventDefault(); setActive(opts.length - 1); break;
        case "Enter": case " ": e.preventDefault(); choose(active); break;
        case "Escape": e.preventDefault(); close(); break;
        case "Tab": close(false); break;
        default: // saisie rapide : « a » → AR, « es » → ES…
          if (e.key.length === 1 && /\S/.test(e.key)) {
            clearTimeout(typedTimer); typed += e.key.toLowerCase();
            typedTimer = setTimeout(() => (typed = ""), 600);
            const i = opts.findIndex((op) => op.dataset.lang.startsWith(typed) || op.textContent.trim().toLowerCase().includes(typed));
            if (i >= 0) setActive(i);
          }
      }
    });
    list.addEventListener("click", (e) => { const op = e.target.closest(".ls-opt"); if (op) choose(opts.indexOf(op)); });
    list.addEventListener("pointermove", (e) => { const op = e.target.closest(".ls-opt"); if (op && opts.indexOf(op) !== active) setActive(opts.indexOf(op)); });
    const outside = (e) => { if (isOpen() && !mount.contains(e.target)) close(false); };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("focusin", outside);
    const onKey = (e) => { if (e.key === "Escape" && isOpen()) close(); };
    document.addEventListener("keydown", onKey);

    set(initial(), { persist: false, announce: false });

    return {
      set: (c) => set(c), get: () => current, t: (k, v) => t(k, v),
      lang: () => find(current), languages: L, open, close,
      destroy() { document.removeEventListener("pointerdown", outside); document.removeEventListener("focusin", outside); document.removeEventListener("keydown", onKey); mount.innerHTML = ""; },
    };
  }

  window.LangSwitcher = { create, LANGS };
})();
