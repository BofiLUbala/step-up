import React, { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Icon } from "./ui.jsx";

/* Modale et tiroir React : mêmes classes CSS que les anciens modal()/drawer() vanilla.
   Échap ferme la couche du dessus (sauf si une boîte héritée, ex. confirmBox, est ouverte par-dessus). */
const stack = [];
document.addEventListener("keydown", (e) => {
  if (e.key !== "Escape" || !stack.length) return;
  if (document.body.querySelector(":scope > .modal:not([data-r]), :scope > .drawer:not([data-r]), :scope > .menu")) return;
  stack[stack.length - 1].current();
});
function useLayer(onClose) {
  const fn = useRef(onClose); fn.current = onClose;
  const [show, setShow] = useState(false);
  useEffect(() => {
    stack.push(fn);
    const prev = document.activeElement;
    const r = setTimeout(() => setShow(true), 16); // (pas de requestAnimationFrame : suspendu dans un onglet en arrière-plan)
    return () => { clearTimeout(r); stack.splice(stack.indexOf(fn), 1); if (prev && prev.focus && document.body.contains(prev)) prev.focus(); };
  }, []);
  return show;
}
function useAutoFocus(ref) {
  useEffect(() => {
    const t = setTimeout(() => {
      const el = ref.current; if (!el || el.contains(document.activeElement)) return;
      const f = el.querySelector("[data-autofocus],input:not([type=hidden]):not([type=file]):not([type=radio]):not([type=checkbox]),textarea,select");
      if (f) f.focus();
    }, 60);
    return () => clearTimeout(t);
  }, []);
}

export function Modal({ onClose, className = "", label, children }) {
  const show = useLayer(onClose), ref = useRef(null);
  useAutoFocus(ref);
  return createPortal(
    <>
      <div className={`overlay${show ? " show" : ""}`} onClick={onClose} />
      <div ref={ref} data-r="" className={`modal ${className}${show ? " show" : ""}`} role="dialog" aria-modal="true" aria-label={label}>{children}</div>
    </>, document.body);
}

export function Drawer({ title, onClose, foot, className = "", children }) {
  const show = useLayer(onClose), ref = useRef(null);
  useAutoFocus(ref);
  return createPortal(
    <>
      <div className={`overlay${show ? " show" : ""}`} onClick={onClose} />
      <aside ref={ref} data-r="" className={`drawer ${className}${show ? " show" : ""}`} role="dialog" aria-modal="true" aria-label={typeof title === "string" ? title : undefined}>
        <header><h3>{title}</h3><button type="button" className="icon-btn" onClick={onClose} aria-label="Fermer"><Icon name="x" /></button></header>
        <div className="body">{children}</div>
        {foot && <footer>{foot}</footer>}
      </aside>
    </>, document.body);
}

/** Erreur affichée dans un formulaire de tiroir/modale. */
export const ErrBox = ({ msg, style }) => (msg ? <div className="alert err" role="alert" style={style || { marginTop: 12 }}><Icon name="x" /><span>{msg}</span></div> : null);
