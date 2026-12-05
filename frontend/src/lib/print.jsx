import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";

/* Impression / PDF d'un document React (CV, lettre de stage) : rendu dans #cvPrint, seul visible à l'impression (css/cv.css). */
let root = null;
export function printNode(node, title) {
  let el = document.getElementById("cvPrint");
  if (!el) { el = document.createElement("div"); el.id = "cvPrint"; document.body.appendChild(el); root = null; }
  if (!root) root = createRoot(el);
  flushSync(() => root.render(node));
  const t = document.title; document.title = title; document.body.classList.add("cv-printing");
  const done = () => { document.body.classList.remove("cv-printing"); document.title = t; removeEventListener("afterprint", done); };
  addEventListener("afterprint", done); setTimeout(() => print(), 80);
}
