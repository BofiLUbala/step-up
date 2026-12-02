import React, { useEffect, useRef } from "react";
import { useLocation } from "react-router-dom";
import { legacyCtx } from "../lib/legacy.js";

/** Affiche un module métier non encore migré (vanilla JS) dans l'application React, sans le modifier. */
export default function Legacy({ render }) {
  const ref = useRef(null);
  const loc = useLocation();
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.innerHTML = ""; el.className = "view";
    try { render(el, new URLSearchParams(loc.search), legacyCtx()); }
    catch (e) { el.innerHTML = `<div class="alert err">Ce module n’a pas pu s’afficher : ${String(e.message).replace(/</g, "&lt;")}</div>`; console.error(e); }
    return () => { el.innerHTML = ""; };
  }, [render, loc.pathname, loc.search]);
  return <div ref={ref} data-legacy className="view" />;
}
