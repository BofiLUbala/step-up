/* Mise en forme (dates, échappement) et événements globaux de l'application. */
export const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
export function fmt(iso) {
  if (!iso) return "Jamais";
  const d = new Date(iso), n = new Date();
  if (d.toDateString() === n.toDateString()) return d.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
  if (new Date(n - 864e5).toDateString() === d.toDateString()) return "Hier";
  return d.toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: d.getFullYear() !== n.getFullYear() ? "numeric" : undefined });
}
export const fmtLong = (iso) => (iso ? new Date(iso).toLocaleString("fr-FR", { dateStyle: "long", timeStyle: "short" }) : "Jamais");
/** Ouvre la fenêtre « Nouveau message » (écoutée par la page Messages). */
export const compose = (init = {}) => window.dispatchEvent(new CustomEvent("su:compose", { detail: init }));
/** Demande aux écrans abonnés (useSUData) de se rafraîchir après une action. */
export const refreshChrome = () => window.dispatchEvent(new Event("su:refresh"));
