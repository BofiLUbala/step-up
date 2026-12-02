/* ─────────────────────────────────────────────────────────────
   STEP-Up · vue 3D du flux du programme (Three.js r128)
   Histogramme 3D : 6 périodes (axe X) × 4 étapes du pipeline (axe Z),
   hauteur = nombre de candidatures. Rotation lente, pause au clic, arrêt
   automatique en mode lecture, onglet masqué ou « réduire les animations ».
   Three.js est chargé à la demande depuis cdnjs avec contrôle d'intégrité (SRI).
   ───────────────────────────────────────────────────────────── */
(function () {
  const SRC = "https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js";
  const SRI = "sha384-CI3ELBVUz9XQO+97x6nwMDPosPR5XvsxW2ua7N1Xeygeh1IxtgqtCkGfQY9WWdHu";
  const COLORS = [0x1f5fbf, 0x1594a8, 0xf5a524, 0x1e8e5a]; // déposées, transmises, entretiens, retenues
  const t = (s) => (window.SUi18n ? window.SUi18n.t(s) : s);
  let loader = null, inst = null;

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
  function webgl() { try { const c = document.createElement("canvas"); return !!(c.getContext("webgl") || c.getContext("experimental-webgl")); } catch (_) { return false; } }
  const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  const reading = () => document.documentElement.getAttribute("data-mode") === "reading";

  function fallback(el, msg) { el.querySelectorAll(".fallback").forEach((n) => n.remove()); const d = document.createElement("div"); d.className = "fallback"; d.textContent = t(msg); el.appendChild(d); }

  async function mount(el, data) {
    unmount();
    if (!el) return;
    if (!webgl()) return fallback(el, "Vue 3D indisponible (WebGL non pris en charge).");
    let THREE;
    try { THREE = await loadThree(); } catch (_) { return fallback(el, "Vue 3D indisponible (WebGL non pris en charge)."); }
    if (!el.isConnected) return;
    const W = el.clientWidth || 600, H = el.clientHeight || 300;
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    renderer.setSize(W, H);
    renderer.domElement.setAttribute("role", "img");
    const totals = data.stages.map((s, z) => `${s} : ${data.columns.reduce((a, c) => a + c[z], 0)}`).join(", ");
    renderer.domElement.setAttribute("aria-label", t("Vue 3D · flux du programme") + " — " + totals);
    el.prepend(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(40, W / H, 0.1, 200);
    scene.add(new THREE.AmbientLight(0xffffff, 0.55));
    const sun = new THREE.DirectionalLight(0xffffff, 0.85); sun.position.set(8, 14, 10); scene.add(sun);
    const group = new THREE.Group(); scene.add(group);

    const P = data.columns.length, Z = data.stages.length, gap = 1.6;
    const max = Math.max(1, ...data.columns.flat());
    const floor = new THREE.Mesh(new THREE.BoxGeometry(P * gap + 0.8, 0.08, Z * gap + 0.8), new THREE.MeshStandardMaterial({ color: 0x1a2c47, metalness: 0.2, roughness: 0.8 }));
    floor.position.y = -0.04; group.add(floor);
    const grid = new THREE.GridHelper(Math.max(P, Z) * gap + 2, Math.max(P, Z) * 2, 0x2f4a70, 0x22385a); grid.position.y = 0.002; group.add(grid);
    const geos = [], mats = [];
    data.columns.forEach((col, x) => col.forEach((v, z) => {
      const h = Math.max(0.06, (v / max) * 4.2);
      const geo = new THREE.BoxGeometry(0.9, 1, 0.9);
      const mat = new THREE.MeshStandardMaterial({ color: COLORS[z % COLORS.length], metalness: 0.35, roughness: 0.45, emissive: COLORS[z % COLORS.length], emissiveIntensity: 0.08 });
      const m = new THREE.Mesh(geo, mat);
      m.position.set((x - (P - 1) / 2) * gap, h / 2, (z - (Z - 1) / 2) * gap);
      m.scale.y = 0.001; m.userData.h = h;
      group.add(m); geos.push(geo); mats.push(mat);
    }));

    const cap = document.createElement("div"); cap.className = "cap";
    cap.innerHTML = data.stages.map((s, z) => `<span><i style="background:#${COLORS[z].toString(16).padStart(6, "0")}"></i>${s}</span>`).join("");
    const ctl = document.createElement("div"); ctl.className = "ctl";
    const btn = document.createElement("button"); btn.type = "button";
    ctl.appendChild(btn); el.append(cap, ctl);

    let angle = 0.6, raf = 0, paused = reduced() || reading(), grow = 0, last = performance.now();
    const label = () => { btn.textContent = t(paused ? "Lecture" : "Pause"); btn.setAttribute("aria-pressed", paused ? "true" : "false"); };
    btn.onclick = () => { paused = !paused; label(); if (!paused) loop(); };
    label();
    function frame(now) {
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      if (grow < 1) { grow = Math.min(1, grow + dt * 1.2); group.children.forEach((m) => { if (m.userData.h) { m.scale.y = m.userData.h * (1 - Math.pow(1 - grow, 3)); m.position.y = m.scale.y / 2; } }); }
      if (!paused) angle += dt * 0.25;
      const r = 13;
      camera.position.set(Math.cos(angle) * r, 7.5, Math.sin(angle) * r); camera.lookAt(0, 1.2, 0);
      renderer.render(scene, camera);
    }
    function loop() { cancelAnimationFrame(raf); const step = (now) => { frame(now); if ((!paused || grow < 1) && !document.hidden) raf = requestAnimationFrame(step); }; raf = requestAnimationFrame(step); }
    const onVis = () => { if (!document.hidden) loop(); };
    document.addEventListener("visibilitychange", onVis);
    const ro = new ResizeObserver(() => { const w = el.clientWidth, h = el.clientHeight; if (w && h) { renderer.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix(); frame(performance.now()); } });
    ro.observe(el);
    loop();
    inst = {
      pause(v) { paused = v || reduced(); label(); if (!paused) loop(); },
      destroy() { cancelAnimationFrame(raf); ro.disconnect(); document.removeEventListener("visibilitychange", onVis); geos.forEach((g) => g.dispose()); mats.forEach((m) => m.dispose()); floor.geometry.dispose(); floor.material.dispose(); renderer.dispose(); renderer.domElement.remove(); cap.remove(); ctl.remove(); },
    };
  }
  function unmount() { if (inst) { inst.destroy(); inst = null; } }
  window.SUDash3D = { mount, unmount, pause(v) { if (inst) inst.pause(v); } };
})();
