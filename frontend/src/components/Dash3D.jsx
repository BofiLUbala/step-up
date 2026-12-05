import React, { useEffect, useRef, useState } from "react";

/* Vue 3D du flux du programme (ex-js/dash3d.js, Three.js r128) : histogramme 6 périodes × 4 étapes,
   hauteur = nombre de candidatures. Rotation lente, pause au bouton, arrêt automatique en mode lecture,
   onglet masqué ou « réduire les animations ». Three.js est chargé à la demande depuis cdnjs avec SRI. */
const SRC = "https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js";
const SRI = "sha384-CI3ELBVUz9XQO+97x6nwMDPosPR5XvsxW2ua7N1Xeygeh1IxtgqtCkGfQY9WWdHu";
const COLORS = [0x1f5fbf, 0x1594a8, 0xf5a524, 0x1e8e5a]; // déposées, transmises, entretiens, retenues
const t = (s) => (window.SUi18n ? window.SUi18n.t(s) : s);
let loader = null;
function loadThree() {
  if (window.THREE) return Promise.resolve(window.THREE);
  if (!loader) loader = new Promise((res, rej) => {
    const s = document.createElement("script");
    s.src = SRC; s.integrity = SRI; s.crossOrigin = "anonymous"; s.referrerPolicy = "no-referrer";
    s.onload = () => res(window.THREE); s.onerror = () => { loader = null; rej(new Error("three.js")); };
    document.head.appendChild(s);
  });
  return loader;
}
const webgl = () => { try { const c = document.createElement("canvas"); return !!(c.getContext("webgl") || c.getContext("experimental-webgl")); } catch (_) { return false; } };
const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const reading = () => document.documentElement.getAttribute("data-mode") === "reading";
const hex = (c) => "#" + c.toString(16).padStart(6, "0");

export default function Dash3D({ columns, stages }) {
  const box = useRef(null), ctl = useRef(null);
  const [paused, setPaused] = useState(() => reduced() || reading()), [fail, setFail] = useState(""), [ready, setReady] = useState(false);
  const key = JSON.stringify(columns);
  useEffect(() => {
    const el = box.current; let alive = true, cleanup = () => {};
    setFail(""); setReady(false);
    if (!webgl()) { setFail("Vue 3D indisponible (WebGL non pris en charge)."); return; }
    loadThree().then((THREE) => {
      if (!alive || !el.isConnected) return;
      const W = el.clientWidth || 600, H = el.clientHeight || 300;
      const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
      renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1)); renderer.setSize(W, H);
      renderer.domElement.setAttribute("role", "img");
      renderer.domElement.setAttribute("aria-label", t("Vue 3D · flux du programme") + " — " + stages.map((s, z) => `${s} : ${columns.reduce((a, c) => a + c[z], 0)}`).join(", "));
      el.prepend(renderer.domElement);
      const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(40, W / H, 0.1, 200);
      scene.add(new THREE.AmbientLight(0xffffff, 0.55));
      const sun = new THREE.DirectionalLight(0xffffff, 0.85); sun.position.set(8, 14, 10); scene.add(sun);
      const group = new THREE.Group(); scene.add(group);
      const P = columns.length, Z = stages.length, gap = 1.6, max = Math.max(1, ...columns.flat());
      const floor = new THREE.Mesh(new THREE.BoxGeometry(P * gap + 0.8, 0.08, Z * gap + 0.8), new THREE.MeshStandardMaterial({ color: 0x1a2c47, metalness: 0.2, roughness: 0.8 }));
      floor.position.y = -0.04; group.add(floor);
      const grid = new THREE.GridHelper(Math.max(P, Z) * gap + 2, Math.max(P, Z) * 2, 0x2f4a70, 0x22385a); grid.position.y = 0.002; group.add(grid);
      const geos = [], mats = [];
      columns.forEach((col, x) => col.forEach((v, z) => {
        const h = Math.max(0.06, (v / max) * 4.2), geo = new THREE.BoxGeometry(0.9, 1, 0.9);
        const mat = new THREE.MeshStandardMaterial({ color: COLORS[z % COLORS.length], metalness: 0.35, roughness: 0.45, emissive: COLORS[z % COLORS.length], emissiveIntensity: 0.08 });
        const m = new THREE.Mesh(geo, mat);
        m.position.set((x - (P - 1) / 2) * gap, h / 2, (z - (Z - 1) / 2) * gap); m.scale.y = 0.001; m.userData.h = h;
        group.add(m); geos.push(geo); mats.push(mat);
      }));
      let angle = 0.6, raf = 0, grow = 0, last = performance.now();
      const isPaused = () => ctl.current.paused;
      function frame(now) {
        const dt = Math.min(0.05, (now - last) / 1000); last = now;
        if (grow < 1) { grow = Math.min(1, grow + dt * 1.2); group.children.forEach((m) => { if (m.userData.h) { m.scale.y = m.userData.h * (1 - Math.pow(1 - grow, 3)); m.position.y = m.scale.y / 2; } }); }
        if (!isPaused()) angle += dt * 0.25;
        camera.position.set(Math.cos(angle) * 13, 7.5, Math.sin(angle) * 13); camera.lookAt(0, 1.2, 0);
        renderer.render(scene, camera);
      }
      function loop() { cancelAnimationFrame(raf); last = performance.now(); const step = (now) => { frame(now); if ((!isPaused() || grow < 1) && !document.hidden) raf = requestAnimationFrame(step); }; raf = requestAnimationFrame(step); }
      ctl.current.loop = loop;
      const onVis = () => { if (!document.hidden) loop(); };
      document.addEventListener("visibilitychange", onVis);
      const ro = new ResizeObserver(() => { const w = el.clientWidth, h = el.clientHeight; if (w && h) { renderer.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix(); frame(performance.now()); } });
      ro.observe(el); loop(); setReady(true);
      cleanup = () => { cancelAnimationFrame(raf); ro.disconnect(); document.removeEventListener("visibilitychange", onVis); geos.forEach((g) => g.dispose()); mats.forEach((m) => m.dispose()); floor.geometry.dispose(); floor.material.dispose(); renderer.dispose(); renderer.domElement.remove(); ctl.current.loop = null; };
    }).catch(() => alive && setFail("Vue 3D indisponible (WebGL non pris en charge)."));
    return () => { alive = false; cleanup(); };
  }, [key]); // eslint-disable-line
  // l'état « pause » est lu par la boucle d'animation via une ref
  if (!ctl.current) ctl.current = {};
  ctl.current.paused = paused;
  useEffect(() => { if (!paused && ctl.current.loop) ctl.current.loop(); }, [paused]);
  return (
    <div className="ind-3d" ref={box}>
      {fail && <div className="fallback">{t(fail)}</div>}
      {ready && <>
        <div className="cap">{stages.map((s, z) => <span key={s}><i style={{ background: hex(COLORS[z]) }} />{s}</span>)}</div>
        <div className="ctl"><button type="button" aria-pressed={paused} onClick={() => setPaused((p) => !p)}>{t(paused ? "Lecture" : "Pause")}</button></div>
      </>}
    </div>
  );
}
