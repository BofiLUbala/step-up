/* ─────────────────────────────────────────────────────────────
   STEP-Up · CVCore — schéma des sections et rendu des 3 modèles.
   Partagé par l'éditeur (aperçu live), la page publique et l'export PDF :
   les mêmes données produisent toujours le même CV, photo comprise.
   ───────────────────────────────────────────────────────────── */
(function () {
  const LEVELS = ["Langue maternelle", "C2 · Bilingue", "C1 · Avancé", "B2 · Intermédiaire supérieur", "B1 · Intermédiaire", "A2 · Élémentaire", "A1 · Débutant"];
  // [champ, libellé, type, options]  — le 1er champ sert de titre à l'entrée dans l'éditeur
  const SECTIONS = {
    experience: { title: "Expériences professionnelles et stages", add: "Ajouter une expérience", side: false,
      fields: [["role", "Poste", "text"], ["company", "Entreprise ou organisation", "text"], ["city", "Ville", "text"], ["start", "Début", "month"], ["end", "Fin", "month"], ["current", "Poste actuel", "check"], ["description", "Missions et résultats", "textarea"]] },
    education: { title: "Parcours académique", add: "Ajouter une formation", side: false,
      fields: [["diploma", "Diplôme ou formation", "text"], ["school", "Établissement", "text"], ["city", "Ville", "text"], ["start", "Début", "month"], ["end", "Fin", "month"], ["current", "En cours", "check"], ["description", "Description", "textarea"]] },
    skills: { title: "Compétences", add: "Ajouter une compétence", side: true,
      fields: [["name", "Compétence", "text"], ["level", "Niveau", "level"]] },
    languages: { title: "Langues", add: "Ajouter une langue", side: true,
      fields: [["name", "Langue", "text"], ["level", "Niveau", "select", LEVELS]] },
    projects: { title: "Projets et publications", add: "Ajouter un projet", side: false,
      fields: [["title", "Titre", "text"], ["link", "Lien", "url"], ["date", "Date", "month"], ["description", "Description", "textarea"]] },
    references: { title: "Références", add: "Ajouter une référence", side: false,
      fields: [["name", "Nom", "text"], ["role", "Fonction", "text"], ["company", "Organisation", "text"], ["contact", "Contact (e-mail ou téléphone)", "text"]] },
  };
  const TEMPLATES = { classique: "Classique académique", moderne: "Moderne corporate", minimal: "Minimaliste" };
  const COLORS = ["#533afd", "#0e2a47", "#1f7ae0", "#0f7b4f", "#b4232c", "#7a3fb8", "#b7791f", "#334155"];
  const PHOTO = { ratio: 3 / 4, minW: 300, minH: 400, maxBytes: 5 * 1024 * 1024, types: ["image/jpeg", "image/png", "image/webp"] };

  const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const para = (s) => esc(s).replace(/\n/g, "<br>");
  const uid = () => "i" + Math.random().toString(36).slice(2, 9);
  function fmtMonth(m) {
    if (!m) return ""; const [y, mo] = String(m).split("-");
    if (!mo) return y;
    return new Date(+y, +mo - 1, 1).toLocaleDateString("fr-FR", { month: "short", year: "numeric" });
  }
  function period(i) {
    const a = fmtMonth(i.start), b = i.current ? "aujourd’hui" : fmtMonth(i.end);
    return a && b ? `${a} – ${b}` : a || b || "";
  }
  function safeUrl(u) {
    u = String(u || "").trim(); if (!u) return "";
    if (!/^[a-z]+:\/\//i.test(u)) u = "https://" + u;
    try { const x = new URL(u); return /^https?:$/.test(x.protocol) ? x.href : ""; } catch (_) { return ""; }
  }
  const shortUrl = (u) => u.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "");

  /* ── recadrage : tout en % du cadre 3:4, indépendant de la taille d'affichage ── */
  function cropSize(c) {
    const f = PHOTO.ratio, r = c.w / c.h;
    return { wp: 100 * c.zoom * Math.max(1, r / f), hp: 100 * c.zoom * Math.max(1, f / r) };
  }
  function clampCrop(c) {
    c.zoom = Math.min(4, Math.max(1, +c.zoom || 1));
    const { wp, hp } = cropSize(c);
    const mx = 50 / wp, my = 50 / hp;
    c.cx = Math.min(1 - mx, Math.max(mx, +c.cx)); c.cy = Math.min(1 - my, Math.max(my, +c.cy));
    if (!isFinite(c.cx)) c.cx = .5; if (!isFinite(c.cy)) c.cy = .5;
    return c;
  }
  function cropStyle(c) {
    const { wp, hp } = cropSize(c);
    return `width:${wp.toFixed(3)}%;height:${hp.toFixed(3)}%;left:${(50 - c.cx * wp).toFixed(3)}%;top:${(50 - c.cy * hp).toFixed(3)}%`;
  }

  /* ── icônes (trait 1.5, couleur héritée) ── */
  const I = {
    phone: '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a1 1 0 0 1-1 1A16 16 0 0 1 4 5a1 1 0 0 1 1-1z"/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="1"/><path d="M3 7l9 6 9-6"/>',
    pin: '<path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
    in: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M8 10v7M8 7v.01M12 17v-4a2 2 0 0 1 4 0v4M12 10v7"/>',
    gh: '<path d="M9 19c-4 1.2-4-2-6-2.5M15 21v-3.5a3 3 0 0 0-.9-2.3c3-.3 6.1-1.5 6.1-6.6a5 5 0 0 0-1.4-3.6 4.7 4.7 0 0 0-.1-3.5s-1.1-.3-3.6 1.4a12.4 12.4 0 0 0-6.4 0C6.2 1.3 5.1 1.6 5.1 1.6a4.7 4.7 0 0 0-.1 3.5 5 5 0 0 0-1.4 3.6c0 5.1 3.1 6.3 6.1 6.6a3 3 0 0 0-.9 2.3V21"/>',
    web: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3z"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/>',
  };
  const ico = (n) => `<svg class="cv-i" viewBox="0 0 24 24" aria-hidden="true">${I[n]}</svg>`;

  /* ── blocs ── */
  function photoHTML(cv, src, o) {
    if (!cv.show_passport_photo) return "";
    const frame = cv.photo_frame === "rounded" ? "rounded" : "rect";
    if (!src || !cv.passport_crop_data) {
      return o.placeholder ? `<div class="cv-photo ${frame} is-empty" data-photo-slot>${ico("user")}<b>Photo passeport</b><small>35 × 45 mm · 3:4</small></div>` : "";
    }
    return `<div class="cv-photo ${frame}" data-photo-slot><img src="${esc(src)}" alt="Photo de ${esc(cv.personal.full_name)}" style="${cropStyle(cv.passport_crop_data)}"></div>`;
  }
  function contactHTML(p) {
    const L = [];
    if (p.phone) L.push(`<li>${ico("phone")}<span>${esc(p.phone)}</span></li>`);
    if (p.email) L.push(`<li>${ico("mail")}<a href="mailto:${esc(p.email)}">${esc(p.email)}</a></li>`);
    const loc = [p.city, p.country].filter(Boolean).join(", ");
    if (loc) L.push(`<li>${ico("pin")}<span>${esc(loc)}</span></li>`);
    [["linkedin", "in"], ["github", "gh"], ["portfolio", "web"]].forEach(([k, i]) => { const u = safeUrl(p[k]); if (u) L.push(`<li>${ico(i)}<a href="${esc(u)}" target="_blank" rel="noopener">${esc(shortUrl(u))}</a></li>`); });
    return L.length ? `<ul class="cv-contact">${L.join("")}</ul>` : "";
  }
  function itemsHTML(key, items) {
    if (key === "skills") return `<div class="cv-skills">${items.map((i) => `<div class="cv-skill cv-entry"><span>${esc(i.name)}</span><i class="cv-dots" aria-label="Niveau ${+i.level || 0} sur 5">${[1, 2, 3, 4, 5].map((n) => `<b class="${n <= (+i.level || 0) ? "on" : ""}"></b>`).join("")}</i></div>`).join("")}</div>`;
    if (key === "languages") return `<div class="cv-langs">${items.map((i) => `<div class="cv-lang cv-entry"><b>${esc(i.name)}</b><span>${esc(i.level)}</span></div>`).join("")}</div>`;
    if (key === "references") return `<div class="cv-refs">${items.map((i) => `<div class="cv-ref cv-entry"><b>${esc(i.name)}</b><span>${esc([i.role, i.company].filter(Boolean).join(" · "))}</span><span class="cv-muted">${esc(i.contact)}</span></div>`).join("")}</div>`;
    return items.map((i) => {
      let main, org, when, desc = i.description, link = "";
      if (key === "experience") { main = i.role; org = [i.company, i.city].filter(Boolean).join(" · "); when = period(i); }
      else if (key === "education") { main = i.diploma; org = [i.school, i.city].filter(Boolean).join(" · "); when = period(i); }
      else { main = i.title; org = ""; when = fmtMonth(i.date); const u = safeUrl(i.link); if (u) link = `<a class="cv-link" href="${esc(u)}" target="_blank" rel="noopener">${esc(shortUrl(u))}</a>`; }
      return `<div class="cv-entry"><div class="cv-when">${esc(when)}</div><div class="cv-what"><b>${esc(main)}</b>${org ? `<span class="cv-org">${esc(org)}</span>` : ""}${link}${desc ? `<p>${para(desc)}</p>` : ""}</div></div>`;
    }).join("");
  }
  function sectionHTML(s) {
    const meta = SECTIONS[s.key]; if (!meta || !s.visible) return "";
    const items = (s.items || []).filter((i) => i.visible !== false && Object.entries(i).some(([k, v]) => !["id", "visible", "current", "level"].includes(k) && String(v || "").trim()));
    if (!items.length) return "";
    return `<section class="cv-sec cv-sec-${s.key}"><h2 class="cv-sec-title">${esc(meta.title)}</h2><div class="cv-sec-body">${itemsHTML(s.key, items)}</div></section>`;
  }

  /* ── rendu complet ── */
  function render(cv, o = {}) {
    const p = cv.personal || {}, src = o.photoSrc || null;
    const tpl = TEMPLATES[cv.template] ? cv.template : "moderne";
    const color = /^#[0-9a-f]{6}$/i.test(cv.color) ? cv.color : "#533afd";
    const photo = photoHTML(cv, src, o);
    const summary = p.summary ? `<section class="cv-sec cv-summary"><h2 class="cv-sec-title">Profil</h2><div class="cv-sec-body"><p>${para(p.summary)}</p></div></section>` : "";
    const ident = `<h1 class="cv-name">${esc(p.full_name || "Votre nom")}</h1>${p.title ? `<div class="cv-title">${esc(p.title)}</div>` : ""}`;
    const secs = cv.sections || [];
    let body;
    if (tpl === "moderne") {
      const side = secs.filter((s) => SECTIONS[s.key] && SECTIONS[s.key].side).map(sectionHTML).join("");
      const main = secs.filter((s) => SECTIONS[s.key] && !SECTIONS[s.key].side).map(sectionHTML).join("");
      const contact = contactHTML(p);
      body = `<aside class="cv-side">${photo}${contact ? `<section class="cv-sec"><h2 class="cv-sec-title">Contact</h2><div class="cv-sec-body">${contact}</div></section>` : ""}${side}</aside>
        <div class="cv-main"><header class="cv-head"><div class="cv-id">${ident}</div></header>${summary}${main}</div>`;
    } else {
      body = `<header class="cv-head">${tpl === "minimal" ? photo : ""}<div class="cv-id">${ident}${contactHTML(p)}</div>${tpl === "classique" ? photo : ""}</header>${summary}${secs.map(sectionHTML).join("")}`;
    }
    return `<article class="cv-sheet t-${tpl}" style="--cv-accent:${color}">${body}</article>`;
  }

  window.CVCore = { SECTIONS, TEMPLATES, COLORS, LEVELS, PHOTO, render, cropStyle, clampCrop, cropSize, fmtMonth, safeUrl, esc, uid };
})();
