/* Outils d'interface partagés avec les modules métier non encore migrés (cohorte, CV, offres,
   stages, actualités) : mêmes signatures que l'ancien app.js, pour qu'ils fonctionnent sans changement. */
export const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

export const ICONS = {
  home: '<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="1"/><path d="M3 7l9 6 9-6"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/>',
  users: '<circle cx="9" cy="8" r="3.5"/><path d="M2 20c0-3.5 3-5.5 7-5.5s7 2 7 5.5"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18 14.8c2.4.6 4 2.4 4 5.2"/>',
  grid: '<rect x="3" y="3" width="7.5" height="7.5" rx="1"/><rect x="13.5" y="3" width="7.5" height="7.5" rx="1"/><rect x="3" y="13.5" width="7.5" height="7.5" rx="1"/><rect x="13.5" y="13.5" width="7.5" height="7.5" rx="1"/>',
  pulse: '<path d="M3 12h4l3-8 4 16 3-8h4"/>',
  sliders: '<path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/>',
  inbox: '<path d="M3 13l3-8h12l3 8v6a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1z"/><path d="M3 13h5l1 3h6l1-3h5"/>',
  send: '<path d="M21 3L10 14M21 3l-7 18-4-7-7-4z"/>',
  trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
  pen: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13 7l4 4"/>',
  reply: '<path d="M10 8L4 13l6 5"/><path d="M4 13h10a6 6 0 0 1 6 6"/>',
  eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  dots: '<circle cx="5" cy="12" r="1.2"/><circle cx="12" cy="12" r="1.2"/><circle cx="19" cy="12" r="1.2"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7"/>',
  x: '<path d="M6 6l12 12M18 6L6 18"/>',
  key: '<circle cx="8" cy="15" r="4"/><path d="M11 12l9-9M17 6l3 3"/>',
  login: '<path d="M9 4H5a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h4M14 17l5-5-5-5M19 12H8"/>',
  logout: '<path d="M15 4h4a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-4M10 17l-5-5 5-5M5 12h11"/>',
  pause: '<circle cx="12" cy="12" r="9"/><path d="M10 9v6M14 9v6"/>',
  dl: '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>',
  shield: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/>',
  bag: '<rect x="3" y="7" width="18" height="13" rx="1"/><path d="M8 7V4h8v3M3 12h18"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3z"/>',
  cv: '<path d="M6 2h9l5 5v15H6z"/><path d="M14 2v6h6"/><circle cx="11" cy="12" r="2"/><path d="M8 17c.5-1.4 1.6-2 3-2s2.5.6 3 2"/>',
  id: '<rect x="3" y="5" width="18" height="14" rx="1"/><circle cx="9" cy="11" r="2"/><path d="M6 16c.5-1.5 1.6-2.2 3-2.2s2.5.7 3 2.2M14 10h4M14 13h3"/>',
  back: '<path d="M15 6l-6 6 6 6"/>',
  news: '<path d="M4 5h13v14a1 1 0 0 0 1 1H5a1 1 0 0 1-1-1z"/><path d="M17 9h3v10a1 1 0 0 1-2 0M7 9h7M7 13h7M7 16h4"/>',
  board: '<rect x="3" y="4" width="18" height="14" rx="1"/><path d="M8 21h8M12 18v3"/><path d="M7 8h4v6H7zM14 8h3M14 11h3M14 14h2"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  book: '<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M8 7h7M8 11h7"/>',
  panel: '<rect x="3" y="4" width="18" height="16" rx="1"/><path d="M15 4v16"/>',
};
export const ic = (n, cls = "ico") => `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true">${ICONS[n] || ""}</svg>`;

const initials = (u) => (u ? (u.role === "entreprise" && u.org ? u.org.split(/\s+/).slice(0, 2).map((w) => w[0]).join("") : (u.prenom?.[0] || "") + (u.nom?.[0] || "")).toUpperCase() : "?");
export const avatar = (u, cls = "") => `<span class="av ${u ? "r-" + u.role : ""} ${cls}">${esc(initials(u))}</span>`;
export function fmt(iso) {
  if (!iso) return "Jamais";
  const d = new Date(iso), n = new Date();
  if (d.toDateString() === n.toDateString()) return d.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
  if (new Date(n - 864e5).toDateString() === d.toDateString()) return "Hier";
  return d.toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: d.getFullYear() !== n.getFullYear() ? "numeric" : undefined });
}
export const fmtLong = (iso) => (iso ? new Date(iso).toLocaleString("fr-FR", { dateStyle: "long", timeStyle: "short" }) : "Jamais");

export function toast(msg, type = "") {
  const t = document.createElement("div");
  t.className = "toast " + type; t.setAttribute("role", type === "err" ? "alert" : "status");
  t.innerHTML = `<i></i><span>${msg}</span>`;
  document.getElementById("toasts").appendChild(t);
  setTimeout(() => { t.classList.add("out"); setTimeout(() => t.remove(), 300); }, 3200);
}
let layers = [];
function overlay(onClose) {
  const o = document.createElement("div"); o.className = "overlay"; document.body.appendChild(o);
  requestAnimationFrame(() => o.classList.add("show")); o.addEventListener("click", onClose); return o;
}
export function modal(html, { cls = "" } = {}) {
  const m = document.createElement("div"); m.className = "modal " + cls; m.setAttribute("role", "dialog"); m.setAttribute("aria-modal", "true"); m.innerHTML = html;
  const prev = document.activeElement;
  const close = () => { m.classList.remove("show"); o.classList.remove("show"); setTimeout(() => { m.remove(); o.remove(); }, 250); layers = layers.filter((x) => x !== close); if (prev && prev.focus) prev.focus(); };
  const o = overlay(close); document.body.appendChild(m);
  requestAnimationFrame(() => m.classList.add("show"));
  m.querySelectorAll("[data-close]").forEach((b) => b.addEventListener("click", close));
  layers.push(close);
  const f = m.querySelector("input,textarea,select,button:not([data-close])"); if (f) setTimeout(() => f.focus(), 60);
  return { el: m, close };
}
export function drawer(title, body, foot) {
  const d = document.createElement("aside"); d.className = "drawer"; d.setAttribute("role", "dialog"); d.setAttribute("aria-modal", "true");
  d.innerHTML = `<header><h3>${title}</h3><button class="icon-btn" data-close aria-label="Fermer">${ic("x")}</button></header><div class="body">${body}</div><footer>${foot}</footer>`;
  const close = () => { d.classList.remove("show"); o.classList.remove("show"); setTimeout(() => { d.remove(); o.remove(); }, 300); layers = layers.filter((x) => x !== close); };
  const o = overlay(close); document.body.appendChild(d);
  requestAnimationFrame(() => d.classList.add("show"));
  d.querySelectorAll("[data-close]").forEach((b) => b.addEventListener("click", close));
  layers.push(close);
  return { el: d, close };
}
export function confirmBox(title, text, ok = "Confirmer", danger = false) {
  return new Promise((res) => {
    const m = modal(`<h3>${title}</h3><p>${text}</p><div class="actions"><button class="btn btn-quiet" data-close>Annuler</button><button class="btn ${danger ? "btn-danger" : "btn-primary"}" id="okc">${ok}</button></div>`);
    let done = false;
    m.el.querySelector("#okc").addEventListener("click", () => { done = true; m.close(); res(true); });
    const obs = new MutationObserver(() => { if (!document.body.contains(m.el)) { obs.disconnect(); if (!done) res(false); } });
    obs.observe(document.body, { childList: true });
  });
}
let menuEl = null;
const closeMenu = () => { if (menuEl) { menuEl.remove(); menuEl = null; } };
export function menu(anchor, items) {
  closeMenu();
  menuEl = document.createElement("div"); menuEl.className = "menu"; menuEl.setAttribute("role", "menu");
  menuEl.innerHTML = items.map((it, i) => (it === "-" ? "<hr>" : `<button role="menuitem" data-i="${i}" class="${it.danger ? "danger" : ""}">${ic(it.icon)}${it.label}</button>`)).join("");
  document.body.appendChild(menuEl);
  const r = anchor.getBoundingClientRect(), mw = menuEl.offsetWidth, mh = menuEl.offsetHeight;
  menuEl.style.left = Math.max(8, Math.min(innerWidth - mw - 8, r.right - mw)) + "px";
  menuEl.style.top = (r.bottom + mh + 8 > innerHeight ? r.top - mh - 6 : r.bottom + 6) + "px";
  menuEl.addEventListener("click", (e) => { const b = e.target.closest("[data-i]"); if (b) { const it = items[+b.dataset.i]; closeMenu(); it.run(); } });
}
document.addEventListener("click", (e) => { if (menuEl && !menuEl.contains(e.target) && !e.target.closest("[data-menu]")) closeMenu(); });
document.addEventListener("keydown", (e) => { if (e.key === "Escape") { if (menuEl) closeMenu(); else if (layers.length) layers[layers.length - 1](); } });
export function busy(btn, on, label) {
  if (on) { btn.dataset.html = btn.innerHTML; btn.disabled = true; btn.setAttribute("aria-busy", "true"); btn.innerHTML = `<span class="spin"></span>${label}`; }
  else { btn.disabled = false; btn.removeAttribute("aria-busy"); if (btn.dataset.html) btn.innerHTML = btn.dataset.html; }
}
export const compose = (init = {}) => window.dispatchEvent(new CustomEvent("su:compose", { detail: init }));
export const refreshChrome = () => window.dispatchEvent(new Event("su:refresh"));

/** Contexte passé aux modules métier (identique à l'ancien app.js) */
export function legacyCtx() {
  return { SU: window.SU, toast, modal, confirmBox, drawer, compose, avatar, esc, ic, fmt, fmtLong, menu, busy, refreshChrome };
}
