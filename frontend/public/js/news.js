/* ─────────────────────────────────────────────────────────────
   STEP-Up · Actualités et e-Valve
     NewsUI.page   (#/actualites, #/actualites?id=…) : carrousel « À la une », grille filtrable, article
                   publication réservée à la Coordination STEP-Up
     NewsUI.valve  (#/e-valve?t=student|public)      : avis JPEG/PDF, visionneuse intégrée
                   Student Valve : Université → ses étudiants uniquement · Public Valve : Coordination → tous
   ───────────────────────────────────────────────────────────── */
(function () {
  const day = (s) => (s ? new Date(s.length === 10 ? s + "T12:00" : s).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" }) : "—");
  const size = (b) => (b >= 1048576 ? (b / 1048576).toFixed(1).replace(".", ",") + " Mo" : Math.max(1, Math.round(b / 1024)) + " Ko");
  const readTime = (t) => Math.max(1, Math.round(String(t).split(/\s+/).length / 200));
  const urls = new Map(); // id de fichier → URL objet (couvertures, miniatures)
  async function blobUrl(key, getter) {
    if (urls.has(key)) return urls.get(key);
    const b = await getter(); if (!b) return null;
    const u = URL.createObjectURL(b); urls.set(key, u); return u;
  }
  const art = (n, esc) => `<div class="nw-art cat-${n.category}" data-cover="${n.cover_file_id || ""}"><span class="st"><i></i><i></i><i></i><i></i></span></div>`;
  async function hydrateCovers(root, SU) {
    for (const el of root.querySelectorAll("[data-cover]")) {
      const id = el.dataset.cover; if (!id || el.querySelector("img")) continue;
      const u = await blobUrl(id, () => SU.News.cover(id)); if (u) { const im = new Image(); im.alt = ""; im.src = u; el.appendChild(im); }
    }
  }

  /* ═════════════════ ACTUALITÉS ═════════════════ */
  let carTimer = null;
  function page(v, q, ctx) {
    const { SU, esc, ic } = ctx, N = SU.News;
    clearTimeout(carTimer);
    const id = q.get("id");
    if (id) return article(v, id, ctx);
    const canPub = N.canPublish();
    let cat = q.get("cat") || "", query = "";
    v.innerHTML = `<div class="ph"><div><span class="eyebrow">Actualités STEP-Up</span><h1>Actualités</h1><p>Annonces officielles, opportunités, partenariats, événements et parcours inspirants : toute la vie du programme, publiée par la Coordination STEP-Up.</p></div>
      ${canPub ? `<div class="ph-a"><button type="button" class="btn btn-primary" id="nwNew">${ic("plus")}Publier une actualité</button></div>` : ""}</div>
      <div id="nwCar"></div>
      <div class="nw-bar"><div class="chips-f" id="nwCats" role="toolbar" aria-label="Filtrer par type d’actualité"></div>
        <label class="nw-search">${ic("search")}<input class="input" type="search" id="nwQ" placeholder="Rechercher une actualité" aria-label="Rechercher une actualité"></label></div>
      <div id="nwGrid"></div>`;
    carousel(v.querySelector("#nwCar"), ctx);
    const grid = v.querySelector("#nwGrid"), cats = v.querySelector("#nwCats");
    function draw() {
      const all = N.list({ q: query }), L = cat ? all.filter((n) => n.category === cat) : all;
      cats.innerHTML = [["", "Tous", all.length], ...Object.entries(N.CAT).map(([k, l]) => [k, l, all.filter((n) => n.category === k).length])]
        .map(([k, l, c]) => `<button type="button" data-cat="${k}" aria-pressed="${cat === k}">${esc(l)}<em>${c}</em></button>`).join("");
      cats.querySelectorAll("[data-cat]").forEach((b) => b.onclick = () => { cat = b.dataset.cat; history.replaceState(null, "", `#/actualites${cat ? "?cat=" + cat : ""}`); draw(); });
      const me = SU.current();
      grid.innerHTML = L.length ? `<div class="nw-grid">${L.map((n, i) => `<article class="nw-card" role="link" tabindex="0" data-open="${n.id}" style="animation-delay:${Math.min(i, 8) * 50}ms">
          <div class="flags">${n.status === "brouillon" ? '<span class="dr">Brouillon</span>' : ""}${n.is_featured ? "<span>À la une</span>" : ""}${n.status === "publie" && !(n.viewers || []).includes(me.id) && n.published_at > new Date(Date.now() - 14 * 864e5).toISOString() ? '<span class="new">Nouveau</span>' : ""}</div>
          ${canPub ? `<div class="mg"><button type="button" class="icon-btn" data-mg="${n.id}" aria-label="Gérer « ${esc(n.title)} »">${ic("dots")}</button></div>` : ""}
          ${art(n, esc)}
          <div class="bd"><span class="nw-tag cat-${n.category}">${esc(n.category_label)}</span><h3>${esc(n.title)}</h3><p>${esc(n.excerpt)}</p>
            <div class="ft"><span>${day(n.published_at || n.updated_at)}</span><span class="sp"></span><span>${readTime(n.body)} min de lecture</span></div></div></article>`).join("")}</div>`
        : `<div class="nw-empty">Aucune actualité${cat ? " dans « " + esc(N.CAT[cat]) + " »" : ""}${query ? " pour « " + esc(query) + " »" : ""}.</div>`;
      grid.querySelectorAll("[data-open]").forEach((c) => {
        c.onclick = (e) => { if (!e.target.closest(".mg")) location.hash = "#/actualites?id=" + c.dataset.open; };
        c.onkeydown = (e) => { if (e.key === "Enter") location.hash = "#/actualites?id=" + c.dataset.open; };
      });
      grid.querySelectorAll("[data-mg]").forEach((b) => b.onclick = (e) => { e.stopPropagation(); manageMenu(b, b.dataset.mg, ctx, () => { draw(); carousel(v.querySelector("#nwCar"), ctx); }); });
      hydrateCovers(grid, SU);
    }
    let t = 0; v.querySelector("#nwQ").oninput = (e) => { clearTimeout(t); t = setTimeout(() => { query = e.target.value; draw(); }, 160); };
    if (canPub) v.querySelector("#nwNew").onclick = () => editor(null, ctx, (n) => { location.hash = "#/actualites?id=" + n.id; });
    draw();
  }

  /* carrousel : lecture automatique, pause au survol / focus, flèches, pagination, clavier, glisser */
  function carousel(box, ctx) {
    const { SU, esc, ic } = ctx, F = SU.News.featured(), DUR = 6000;
    clearTimeout(carTimer);
    if (!F.length) { box.innerHTML = ""; return; }
    box.innerHTML = `<section class="nw-car" tabindex="0" aria-roledescription="carrousel" aria-label="Actualités à la une" style="--dur:${DUR}ms">
      ${F.map((n, i) => `<article class="nw-slide" role="group" aria-roledescription="diapositive" aria-label="${i + 1} sur ${F.length}" aria-hidden="true">
        ${art(n, esc)}<div class="shade"></div>
        <div class="nw-sc"><span class="nw-tag light">${esc(n.category_label)}</span><h2>${esc(n.title)}</h2><p>${esc(n.excerpt)}</p>
          <div><a class="btn" href="#/actualites?id=${n.id}" tabindex="-1">Lire l’article</a><span class="meta">${day(n.published_at)}${n.event && n.event.date ? " · le " + day(n.event.date) : ""}</span></div></div></article>`).join("")}
      <div class="nw-ctl"><div class="nw-dots" role="tablist" aria-label="Choisir une actualité">${F.map((n, i) => `<button type="button" role="tab" aria-label="${esc(n.title)}"><i></i></button>`).join("")}</div>
        <span class="nw-pz">En pause</span><span class="nw-count"></span>
        ${F.length > 1 ? `<button type="button" class="nw-arr nw-prev" aria-label="Actualité précédente">${ic("back")}</button><button type="button" class="nw-arr nw-next" aria-label="Actualité suivante">${ic("back")}</button>` : ""}</div></section>`;
    const car = box.querySelector(".nw-car"), slides = [...car.querySelectorAll(".nw-slide")], dots = [...car.querySelectorAll(".nw-dots button")], cnt = car.querySelector(".nw-count");
    let cur = 0, paused = false, startedAt = 0, remaining = DUR;
    function go(i) {
      cur = (i + slides.length) % slides.length;
      slides.forEach((s, k) => { s.classList.toggle("on", k === cur); s.setAttribute("aria-hidden", String(k !== cur)); s.querySelectorAll("a").forEach((a) => a.tabIndex = k === cur ? 0 : -1); });
      dots.forEach((d, k) => { d.classList.toggle("on", k === cur); d.classList.toggle("done", k < cur); d.setAttribute("aria-selected", String(k === cur)); const bar = d.querySelector("i"); bar.style.animation = "none"; void bar.offsetWidth; bar.style.animation = ""; });
      cnt.textContent = `${String(cur + 1).padStart(2, "0")} / ${String(slides.length).padStart(2, "0")}`;
      remaining = DUR; schedule();
    }
    function schedule() { clearTimeout(carTimer); if (paused || slides.length < 2 || !document.body.contains(car)) return; startedAt = Date.now(); carTimer = setTimeout(() => go(cur + 1), remaining); }
    function pause(on) {
      if (on === paused) return; paused = on; car.classList.toggle("paused", on);
      if (on) { clearTimeout(carTimer); remaining = Math.max(400, remaining - (Date.now() - startedAt)); } else schedule();
    }
    dots.forEach((d, k) => d.onclick = () => go(k));
    const pv = car.querySelector(".nw-prev"), nx = car.querySelector(".nw-next");
    if (pv) { pv.onclick = () => go(cur - 1); nx.onclick = () => go(cur + 1); }
    car.addEventListener("mouseenter", () => pause(true)); car.addEventListener("mouseleave", () => { if (!car.contains(document.activeElement)) pause(false); });
    car.addEventListener("focusin", () => pause(true)); car.addEventListener("focusout", (e) => { if (!car.contains(e.relatedTarget) && !car.matches(":hover")) pause(false); });
    car.addEventListener("keydown", (e) => { if (e.key === "ArrowLeft") { e.preventDefault(); go(cur - 1); } if (e.key === "ArrowRight") { e.preventDefault(); go(cur + 1); } });
    let x0 = null;
    car.addEventListener("pointerdown", (e) => { if (!e.target.closest("button,a")) x0 = e.clientX; });
    car.addEventListener("pointerup", (e) => { if (x0 !== null && Math.abs(e.clientX - x0) > 50) go(cur + (e.clientX < x0 ? 1 : -1)); x0 = null; });
    car.addEventListener("click", (e) => { if (!e.target.closest("button,a") && Math.abs((x0 ?? e.clientX) - e.clientX) < 5) location.hash = "#/actualites?id=" + F[cur].id; });
    document.addEventListener("visibilitychange", () => pause(document.hidden || car.matches(":hover")));
    go(0); hydrateCovers(car, SU);
  }

  function manageMenu(anchor, id, ctx, after) {
    const { SU } = ctx, n = SU.News.get(id); if (!n) return;
    const items = [{ label: "Modifier", icon: "pen", run: () => editor(n, ctx, after) },
      { label: n.is_featured ? "Retirer de la une" : "Mettre à la une", icon: "pulse", run: () => { const r = SU.News.toggleFeatured(id); ctx.toast(r.is_featured ? "Actualité mise à la une" : "Actualité retirée de la une"); after(); } }, "-",
      { label: "Supprimer", icon: "trash", danger: true, run: async () => { if (await ctx.confirmBox("Supprimer cette actualité ?", `« ${ctx.esc(n.title)} » sera retirée pour tous les utilisateurs.`, "Supprimer", true)) { await SU.News.remove(id); ctx.toast("Actualité supprimée"); after(); } } }];
    ctx.menu(anchor, items);
  }

  function article(v, id, ctx) {
    const { SU, esc, ic } = ctx, n = SU.News.get(id, { count: true });
    if (!n) { v.innerHTML = `<a class="nw-back" href="#/actualites">${ic("back")}Toutes les actualités</a><div class="nw-empty">Cette actualité n’existe plus ou n’est pas encore publiée.</div>`; return; }
    const canPub = SU.News.canPublish();
    const rel = SU.News.list().filter((x) => x.id !== n.id && x.status === "publie").sort((a, b) => (b.category === n.category) - (a.category === n.category)).slice(0, 3);
    const ev = n.event && n.event.date ? new Date(n.event.date + "T12:00") : null;
    v.innerHTML = `<a class="nw-back" href="#/actualites">${ic("back")}Toutes les actualités</a>
      <article class="nw-a"><span class="nw-tag cat-${n.category}">${esc(n.category_label)}</span>${n.status === "brouillon" ? ' <span class="tag tn-warn">Brouillon</span>' : ""}${n.is_featured ? ' <span class="tag tn-info">À la une</span>' : ""}
        <h1>${esc(n.title)}</h1>${n.body.startsWith(n.excerpt) ? "" : `<p class="lede">${esc(n.excerpt)}</p>`}
        <div class="meta"><span>Par ${esc(n.author)}</span><span>${n.published_at ? "Publié le " + day(n.published_at) : "Non publié"}</span>${n.updated_at > (n.published_at || "") && n.published_at ? `<span>Mis à jour le ${day(n.updated_at)}</span>` : ""}<span>${readTime(n.body)} min de lecture</span>${canPub ? `<span>${n.views || 0} lecture${(n.views || 0) > 1 ? "s" : ""}</span>` : ""}</div>
        <div class="cover">${art(n, esc)}</div>
        ${ev ? `<div class="nw-ev"><div class="d"><b>${ev.getDate()}</b><small>${ev.toLocaleDateString("fr-FR", { month: "short" })}</small></div><div class="i"><b>${esc(ev.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", year: "numeric" }))}</b>${esc(n.event.lieu || "Lieu communiqué prochainement")}</div><button type="button" class="btn btn-ghost btn-sm" id="nwIcs">${ic("dl")}Ajouter à mon agenda</button></div>` : ""}
        <div class="txt">${n.body.split(/\n{2,}|\n/).filter((p) => p.trim()).map((p) => `<p>${esc(p)}</p>`).join("")}</div>
        <div class="nw-acts"><button type="button" class="btn btn-quiet btn-sm" id="nwShare">${ic("ext")}Copier le lien</button>${canPub ? `<button type="button" class="btn btn-ghost btn-sm" id="nwEdit">${ic("pen")}Modifier</button><button type="button" class="btn btn-quiet btn-sm" id="nwDel">${ic("trash")}Supprimer</button>` : ""}</div>
      </article>
      ${rel.length ? `<section class="nw-rel"><h2>À lire aussi</h2><div class="nw-grid">${rel.map((r, i) => `<article class="nw-card" role="link" tabindex="0" data-open="${r.id}" style="animation-delay:${i * 60}ms">${art(r, esc)}<div class="bd"><span class="nw-tag cat-${r.category}">${esc(r.category_label)}</span><h3>${esc(r.title)}</h3><div class="ft"><span>${day(r.published_at)}</span></div></div></article>`).join("")}</div></section>` : ""}`;
    v.querySelectorAll("[data-open]").forEach((c) => { c.onclick = () => location.hash = "#/actualites?id=" + c.dataset.open; c.onkeydown = (e) => { if (e.key === "Enter") c.onclick(); }; });
    v.querySelector("#nwShare").onclick = async () => { const u = location.href; try { await navigator.clipboard.writeText(u); ctx.toast("Lien copié"); } catch (_) { ctx.toast(u); } };
    const ics = v.querySelector("#nwIcs");
    if (ics) ics.onclick = () => {
      const d = n.event.date.replace(/-/g, ""), e = new Date(new Date(n.event.date + "T12:00").getTime() + 864e5).toISOString().slice(0, 10).replace(/-/g, "");
      const s = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//STEP-Up//Actualites//FR", "BEGIN:VEVENT", `UID:${n.id}@stepup`, `DTSTART;VALUE=DATE:${d}`, `DTEND;VALUE=DATE:${e}`, `SUMMARY:${n.title.replace(/[,;]/g, " ")}`, `LOCATION:${(n.event.lieu || "").replace(/[,;]/g, " ")}`, "END:VEVENT", "END:VCALENDAR"].join("\r\n");
      const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([s], { type: "text/calendar" })); a.download = "evenement-stepup.ics"; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    };
    if (canPub) {
      v.querySelector("#nwEdit").onclick = () => editor(n, ctx, () => article(v, id, ctx));
      v.querySelector("#nwDel").onclick = async () => { if (await ctx.confirmBox("Supprimer cette actualité ?", `« ${esc(n.title)} » sera retirée pour tous les utilisateurs.`, "Supprimer", true)) { await SU.News.remove(id); ctx.toast("Actualité supprimée"); location.hash = "#/actualites"; } };
    }
    hydrateCovers(v, SU);
  }

  function editor(n, ctx, done) {
    const { SU, esc, ic } = ctx, N = SU.News; n = n || {};
    const d = ctx.drawer(n.id ? "Modifier l’actualité" : "Publier une actualité", `
      <div class="field"><label>Type d’actualité <span class="cb-req">*</span></label><div class="nw-cats">${Object.entries(N.CAT).map(([k, l]) => `<label class="cat-${k}"><input type="radio" name="nwC" value="${k}" ${n.category === k ? "checked" : ""}>${esc(l)}</label>`).join("")}</div></div>
      <div class="field"><label for="eT">Titre <span class="cb-req">*</span></label><input class="input" id="eT" maxlength="120" value="${esc(n.title || "")}"></div>
      <div class="field"><label for="eX">Chapeau <span style="color:var(--smoke)">(résumé affiché sur les cartes)</span></label><textarea class="input" id="eX" rows="2" maxlength="220">${esc(n.excerpt || "")}</textarea></div>
      <div class="field"><label for="eB">Article <span class="cb-req">*</span></label><textarea class="input" id="eB" rows="9" placeholder="Un paragraphe par ligne.">${esc(n.body || "")}</textarea></div>
      <div class="grid2" id="eEv" ${n.category === "evenements" ? "" : "hidden"}><div class="field"><label for="eD">Date de l’événement</label><input class="input" type="date" id="eD" value="${esc((n.event && n.event.date) || "")}"></div><div class="field"><label for="eL">Lieu</label><input class="input" id="eL" value="${esc((n.event && n.event.lieu) || "")}"></div></div>
      <div class="field"><label>Image de couverture <span style="color:var(--smoke)">(facultative · JPEG, PNG ou WebP, 4 Mo max.)</span></label>
        <div class="nw-cov"><div class="nw-pv" id="ePv"></div><div><input type="file" id="eF" accept="image/jpeg,image/png,image/webp" class="input"><button type="button" class="btn btn-quiet btn-sm" id="eRm" ${n.cover_file_id ? "" : "hidden"}>Retirer l’image</button></div></div></div>
      <div class="switch"><div><b>Mettre à la une</b><small>L’actualité apparaît dans le carrousel en tête de page.</small></div><input type="checkbox" class="tg" id="eFe" ${n.is_featured ? "checked" : ""} aria-label="Mettre à la une"></div>
      <div id="eErr"></div>`,
      `<button class="btn btn-quiet" data-close>Annuler</button><button class="btn btn-ghost" id="eDraft">Enregistrer en brouillon</button><button class="btn btn-primary" id="ePub">${ic("send")}${n.status === "publie" ? "Mettre à jour" : "Publier"}</button>`);
    const el = d.el, $ = (s) => el.querySelector(s);
    let file = null, removeCover = false;
    const pv = () => { const c = (el.querySelector("[name=nwC]:checked") || {}).value || "officielle"; $("#ePv").innerHTML = art({ category: c, cover_file_id: removeCover ? null : n.cover_file_id }, esc); if (file) { const im = new Image(); im.src = URL.createObjectURL(file); $("#ePv .nw-art").appendChild(im); } else hydrateCovers($("#ePv"), SU); };
    el.querySelectorAll("[name=nwC]").forEach((r) => r.onchange = () => { $("#eEv").hidden = r.value !== "evenements"; pv(); });
    $("#eF").onchange = (e) => { file = e.target.files[0] || null; removeCover = false; $("#eRm").hidden = !file && !n.cover_file_id; pv(); };
    $("#eRm").onclick = () => { file = null; removeCover = true; $("#eF").value = ""; $("#eRm").hidden = true; pv(); };
    pv();
    async function go(status, btn) {
      ctx.busy ? ctx.busy(btn, true, "Enregistrement…") : null;
      const r = await N.save({ id: n.id, title: $("#eT").value, category: (el.querySelector("[name=nwC]:checked") || {}).value, excerpt: $("#eX").value, body: $("#eB").value, is_featured: $("#eFe").checked, status, event_date: $("#eD").value, event_lieu: $("#eL").value, remove_cover: removeCover }, file);
      ctx.busy ? ctx.busy(btn, false) : null;
      if (!r.ok) { $("#eErr").innerHTML = `<div class="alert err" style="margin-top:12px">${ic("x")}<span>${esc(r.err)}</span></div>`; return; }
      d.close(); ctx.toast(status === "publie" ? "Actualité publiée" : "Brouillon enregistré"); ctx.refreshChrome && ctx.refreshChrome(); done && done(r.news);
    }
    $("#ePub").onclick = (e) => go("publie", e.currentTarget);
    $("#eDraft").onclick = (e) => go("brouillon", e.currentTarget);
  }

  /* ═════════════════ e-VALVE ═════════════════ */
  function valve(v, q, ctx) {
    const { SU, esc, ic } = ctx, V = SU.Valve, me = SU.current();
    const tabs = V.tabs();
    let t = q.get("t") || tabs[0], kind = "", query = "";
    const uni = me.university_id && SU.Ref.university(me.university_id);
    v.innerHTML = `<div class="ph"><div><span class="eyebrow">Tableau d’affichage numérique</span><h1>e-Valve</h1><p>Les avis officiels, au format PDF ou JPEG, consultables directement dans la plateforme et téléchargeables. La <b style="font-weight:400">Student Valve</b> réunit les avis de votre établissement ; la <b style="font-weight:400">Public Valve</b>, ceux de la Coordination STEP-Up pour tous.</p></div><div class="ph-a" id="vlPub"></div></div>
      <div class="jtabs" role="tablist" id="vlT"></div><div id="vlBody"></div>`;
    function drawTabs() {
      v.querySelector("#vlT").innerHTML = ["student", "public"].map((k) => {
        const allowed = tabs.includes(k), L = allowed ? V.list(k) : [], nw = L.filter((x) => x.is_new).length;
        return allowed ? `<button type="button" role="tab" data-t="${k}" aria-selected="${t === k}">${k === "student" ? lockSvg : ic("globe")}${V.CAT[k]}${k === "student" && uni ? " · " + esc(uni.sigle || uni.name) : ""}<em>${nw ? nw + " nouveau" + (nw > 1 ? "x" : "") : L.length}</em></button>` : "";
      }).join("");
      v.querySelectorAll("#vlT [data-t]").forEach((b) => b.onclick = () => { t = b.dataset.t; history.replaceState(null, "", "#/e-valve?t=" + t); drawTabs(); draw(); });
    }
    const lockSvg = '<svg class="ico" viewBox="0 0 24 24"><rect x="5" y="11" width="14" height="10" rx="1"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>';
    function draw() {
      const body = v.querySelector("#vlBody"), pub = v.querySelector("#vlPub");
      if (!tabs.includes(t)) {
        pub.innerHTML = "";
        body.innerHTML = `<div class="vl-deny">${lockSvg.replace('class="ico"', 'class="ico"')}<h2 style="font-weight:300">Accès réservé</h2><p class="muted">La Student Valve est strictement réservée aux étudiants de l’établissement qui publie les avis. Votre compte (${esc(SU.ROLES[me.role])}) n’y a pas accès.</p><a class="btn btn-ghost" href="#/e-valve?t=public">Ouvrir la Public Valve</a></div>`;
        return;
      }
      pub.innerHTML = V.canPublish(t) ? `<button type="button" class="btn btn-primary" id="vlNew">${ic("plus")}Publier un avis</button>` : "";
      const all = V.list(t, query), L = kind ? all.filter((n) => n.file.kind === kind) : all;
      const scope = t === "student"
        ? `<div class="vl-scope st">${lockSvg}<span><b>Avis réservés aux étudiants de ${esc(uni ? uni.name : "votre établissement")}.</b> Ils ne sont visibles ni par les étudiants des autres établissements, ni par les entreprises, ni par la Coordination.${SU.Valve.canPublish("student") ? " Vous publiez au nom de votre établissement." : ""}</span></div>`
        : `<div class="vl-scope">${ic("globe")}<span><b>Avis publics de la Coordination STEP-Up</b>, visibles par tous les utilisateurs connectés : étudiants, entreprises et établissements.</span></div>`;
      body.innerHTML = `${scope}
        <div class="nw-bar"><div class="chips-f" id="vlK">${[["", "Tous les formats"], ["pdf", "PDF"], ["jpeg", "Images JPEG"]].map(([k, l]) => `<button type="button" data-k="${k}" aria-pressed="${kind === k}">${l}<em>${k ? all.filter((n) => n.file.kind === k).length : all.length}</em></button>`).join("")}</div>
          <label class="nw-search">${ic("search")}<input class="input" type="search" id="vlQ" value="${esc(query)}" placeholder="Rechercher un avis" aria-label="Rechercher un avis"></label></div>
        ${L.length ? `<div class="vl-board">${L.map((n, i) => card(n, i)).join("")}</div>` : `<div class="nw-empty">Aucun avis${query ? " pour « " + esc(query) + " »" : ""} pour le moment.</div>`}`;
      body.querySelectorAll("#vlK [data-k]").forEach((b) => b.onclick = () => { kind = b.dataset.k; draw(); });
      const qi = body.querySelector("#vlQ"); let tm = 0; qi.oninput = () => { clearTimeout(tm); tm = setTimeout(() => { query = qi.value; draw(); const n = v.querySelector("#vlQ"); n.focus(); n.setSelectionRange(n.value.length, n.value.length); }, 200); };
      body.querySelectorAll("[data-view]").forEach((b) => b.onclick = () => viewer(L, L.findIndex((x) => x.id === b.dataset.view), ctx, refresh));
      body.querySelectorAll("[data-dl]").forEach((b) => b.onclick = () => download(b.dataset.dl, ctx, refresh));
      body.querySelectorAll("[data-pin]").forEach((b) => b.onclick = () => { const r = V.togglePin(b.dataset.pin); ctx.toast(r.pinned ? "Avis épinglé en tête" : "Avis désépinglé"); draw(); });
      body.querySelectorAll("[data-rm]").forEach((b) => b.onclick = async () => { const n = L.find((x) => x.id === b.dataset.rm); if (await ctx.confirmBox("Retirer cet avis ?", `« ${esc(n.title)} » et son fichier seront supprimés de la ${V.CAT[t]}.`, "Retirer", true)) { const r = await V.remove(n.id); ctx.toast(r.ok ? "Avis retiré" : r.err, r.ok ? "" : "err"); refresh(); } });
      if (pub.querySelector("#vlNew")) pub.querySelector("#vlNew").onclick = () => publishDrawer(t, ctx, refresh);
      thumbs(body);
    }
    function card(n, i) {
      return `<article class="vl-n ${n.pinned ? "pin" : ""}" style="animation-delay:${Math.min(i, 8) * 50}ms">
        <button type="button" class="vl-th" data-view="${n.id}" aria-label="Aperçu de « ${esc(n.title)} »">${n.file.kind === "jpeg" ? `<img alt="" data-thumb="${n.id}">` : '<span class="vl-pdf"><i></i><i></i><i></i><i></i><i></i><i></i><i></i></span>'}
          ${n.is_new ? '<span class="vl-new">Nouveau</span>' : ""}<span class="vl-fmt ${n.file.kind}">${n.file.kind === "pdf" ? "PDF" : "JPEG"}</span></button>
        <div class="vl-bd"><h3>${esc(n.title)}</h3>${n.description ? `<p>${esc(n.description)}</p>` : ""}<span class="who">${esc(n.publisher)} · ${day(n.published_at)} · ${size(n.file.size)}${n.can_manage ? ` · ${n.downloads || 0} téléchargement${(n.downloads || 0) > 1 ? "s" : ""}` : ""}</span>
          <div class="acts"><button type="button" class="btn btn-ghost btn-sm" data-view="${n.id}">${ic("eye")}Aperçu</button><button type="button" class="btn btn-quiet btn-sm" data-dl="${n.id}">${ic("dl")}Télécharger</button><span class="sp"></span>
            ${n.can_manage ? `<button type="button" class="icon-btn" data-pin="${n.id}" title="${n.pinned ? "Désépingler" : "Épingler en tête"}" aria-label="${n.pinned ? "Désépingler" : "Épingler en tête"}">${ic("pulse")}</button><button type="button" class="icon-btn" data-rm="${n.id}" title="Retirer l’avis" aria-label="Retirer l’avis">${ic("trash")}</button>` : ""}</div></div></article>`;
    }
    async function thumbs(root) {
      for (const im of root.querySelectorAll("[data-thumb]")) {
        const id = im.dataset.thumb; const u = await blobUrl("th:" + id, async () => { const r = await V.file(id, { thumb: true }); return r.ok ? r.blob : null; }); if (u) im.src = u;
      }
    }
    function refresh() { drawTabs(); draw(); ctx.refreshChrome && ctx.refreshChrome(); }
    drawTabs(); draw();
  }

  async function download(id, ctx, after) {
    const r = await ctx.SU.Valve.file(id, { download: true });
    if (!r.ok) return ctx.toast(r.err, "err");
    const a = document.createElement("a"); a.href = URL.createObjectURL(r.blob); a.download = r.name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    ctx.toast("Téléchargement de " + ctx.esc(r.name)); after && after();
  }

  function viewer(list, idx, ctx, after) {
    const { SU, esc, ic } = ctx;
    const m = ctx.modal(`<div class="vl-vh"><div><b id="vvT"></b><small id="vvS"></small></div><button type="button" class="btn btn-primary btn-sm" id="vvD">${ic("dl")}Télécharger</button><button type="button" class="icon-btn" data-close aria-label="Fermer">${ic("x")}</button></div>
      <div class="vl-vb" id="vvB"></div>`, { cls: "vl-view" });
    let cur = idx, url = null;
    async function show(i) {
      cur = i; const n = list[i], B = m.el.querySelector("#vvB");
      m.el.querySelector("#vvT").textContent = n.title;
      m.el.querySelector("#vvS").textContent = `${n.publisher} · ${day(n.published_at)} · ${n.file.name} · ${size(n.file.size)}`;
      B.innerHTML = '<span class="spin" style="border-color:rgba(255,255,255,.3);border-top-color:#fff"></span>';
      const r = await SU.Valve.file(n.id);
      if (!r.ok) { B.innerHTML = `<p style="color:#fff">${esc(r.err)}</p>`; return; }
      if (url) URL.revokeObjectURL(url); url = URL.createObjectURL(r.blob);
      B.innerHTML = (r.kind === "pdf" ? `<iframe src="${url}#view=FitH" title="${esc(n.title)}"></iframe>` : `<img src="${url}" alt="${esc(n.title)}">`)
        + (list.length > 1 ? `<button type="button" class="nw-arr nav p" aria-label="Avis précédent">${ic("back")}</button><button type="button" class="nw-arr nw-next nav n" aria-label="Avis suivant">${ic("back")}</button>` : "");
      const im = B.querySelector("img"); if (im) im.onclick = () => im.classList.toggle("z");
      const p = B.querySelector(".p"), nx = B.querySelector(".n");
      if (p) { p.onclick = () => show((cur - 1 + list.length) % list.length); nx.onclick = () => show((cur + 1) % list.length); }
    }
    m.el.querySelector("#vvD").onclick = () => download(list[cur].id, ctx, after);
    const key = (e) => { if (!document.body.contains(m.el)) return document.removeEventListener("keydown", key); if (list.length > 1 && e.key === "ArrowRight") show((cur + 1) % list.length); if (list.length > 1 && e.key === "ArrowLeft") show((cur - 1 + list.length) % list.length); };
    document.addEventListener("keydown", key);
    const obs = new MutationObserver(() => { if (!document.body.contains(m.el)) { obs.disconnect(); if (url) URL.revokeObjectURL(url); after && after(); } });
    obs.observe(document.body, { childList: true });
    show(idx);
  }

  function publishDrawer(cat, ctx, done) {
    const { SU, esc, ic } = ctx, V = SU.Valve, me = SU.current(), uni = me.university_id && SU.Ref.university(me.university_id);
    const d = ctx.drawer(`Publier dans la ${V.CAT[cat]}`, `
      <div class="vl-scope ${cat === "student" ? "st" : ""}">${cat === "student" ? ic("shield") : ic("globe")}<span>${cat === "student" ? `Visible <b>uniquement</b> par les étudiants de ${esc(uni ? uni.name : "votre établissement")}.` : "Visible par <b>tous les utilisateurs connectés</b> de la plateforme."}</span></div>
      <div class="field"><label for="pT">Titre de l’avis <span class="cb-req">*</span></label><input class="input" id="pT" maxlength="120" placeholder="Ex. Calendrier des examens · 1re session"></div>
      <div class="field"><label for="pD">Description <span style="color:var(--smoke)">(facultative)</span></label><textarea class="input" id="pD" rows="3" maxlength="400"></textarea></div>
      <div class="field"><label>Fichier <span class="cb-req">*</span></label>
        <label class="vl-drop" id="pDrop">${ic("dl")}<span>Déposez le fichier ici ou <u>parcourez</u></span><small>Formats acceptés : .jpeg, .jpg, .pdf · 10 Mo maximum</small><input type="file" id="pF" accept=".jpg,.jpeg,.pdf,image/jpeg,application/pdf" aria-label="Choisir le fichier de l’avis"></label>
        <div id="pFile"></div></div>
      <div class="switch"><div><b>Épingler en tête</b><small>L’avis reste affiché en premier sur la valve.</small></div><input type="checkbox" class="tg" id="pP" aria-label="Épingler en tête"></div>
      <div id="pErr"></div>`,
      `<button class="btn btn-quiet" data-close>Annuler</button><button class="btn btn-primary" id="pGo" disabled>${ic("send")}Publier l’avis</button>`);
    const el = d.el, $ = (s) => el.querySelector(s);
    let file = null;
    async function pick(f) {
      file = null; $("#pGo").disabled = true; $("#pErr").innerHTML = "";
      if (!f) { $("#pFile").innerHTML = ""; return; }
      const c = await V.check(f);
      if (!c.ok) { $("#pFile").innerHTML = `<div class="alert err" style="margin-top:10px">${ic("x")}<span>${esc(c.err)}</span></div>`; $("#pF").value = ""; return; }
      file = f; $("#pGo").disabled = false;
      const u = URL.createObjectURL(f);
      $("#pFile").innerHTML = `<div class="vl-file">${c.kind === "jpeg" ? `<img src="${u}" alt="">` : '<span class="fi">PDF</span>'}<div><b>${esc(f.name)}</b>${size(f.size)} · ${c.kind === "pdf" ? "Document PDF" : "Image JPEG"} · format vérifié</div><button type="button" class="btn btn-quiet btn-sm" id="pPrev">${ic("eye")}Aperçu</button></div>`;
      $("#pPrev").onclick = () => window.open(u, "_blank", "noopener");
      if (!$("#pT").value.trim()) $("#pT").value = f.name.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " ").replace(/^\w/, (x) => x.toUpperCase());
    }
    $("#pF").onchange = (e) => pick(e.target.files[0]);
    const drop = $("#pDrop");
    ["dragenter", "dragover"].forEach((ev) => drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.add("over"); }));
    ["dragleave", "drop"].forEach((ev) => drop.addEventListener(ev, () => drop.classList.remove("over")));
    drop.addEventListener("drop", (e) => { e.preventDefault(); pick(e.dataTransfer.files[0]); });
    $("#pGo").onclick = async (e) => {
      const btn = e.currentTarget; btn.disabled = true;
      const r = await V.publish({ category: cat, title: $("#pT").value, description: $("#pD").value, pinned: $("#pP").checked }, file);
      if (!r.ok) { btn.disabled = false; $("#pErr").innerHTML = `<div class="alert err" style="margin-top:12px">${ic("x")}<span>${esc(r.err)}</span></div>`; return; }
      d.close(); ctx.toast(`Avis publié dans la ${V.CAT[cat]}`); done && done();
    };
  }

  window.NewsUI = { page, valve, carousel };
})();
