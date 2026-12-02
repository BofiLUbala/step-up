/* STEP-Up · contrôle du mot de passe en direct (inscription et changement de mot de passe).
   Règles : 8 caractères minimum, au moins une lettre et un chiffre. Pendant la frappe,
   la liste des règles se met à jour et la confirmation signale immédiatement un écart. */
(function () {
  const PAIRS = [["rPw", "rPw2"], ["sNew", "sNew2"]]; // [mot de passe, confirmation]
  const t = (s) => (window.SUi18n ? window.SUi18n.t(s) : s);
  const RULES = [["8 caractères minimum", (v) => v.length >= 8], ["Au moins une lettre", (v) => /[A-Za-z]/.test(v)],
    ["Au moins un chiffre", (v) => /\d/.test(v)]];

  function ensureUi(pw, cf) {
    if (!pw.dataset.pwLive) {
      pw.dataset.pwLive = "1";
      const ul = document.createElement("ul");
      ul.className = "pw-rules"; ul.id = pw.id + "-rules"; ul.setAttribute("aria-live", "polite");
      ul.innerHTML = RULES.map(([l]) => `<li data-ok="0"><i aria-hidden="true"></i><span>${l}</span></li>`).join("");
      (pw.closest(".field") || pw.parentElement).appendChild(ul);
      pw.setAttribute("aria-describedby", ul.id);
    }
    if (!cf.dataset.pwLive) {
      cf.dataset.pwLive = "1";
      const m = document.createElement("span");
      m.className = "pw-match"; m.id = cf.id + "-match"; m.setAttribute("role", "status"); m.setAttribute("aria-live", "polite");
      (cf.closest(".field") || cf.parentElement).appendChild(m);
      cf.setAttribute("aria-describedby", m.id);
    }
  }
  function update(pw, cf) {
    ensureUi(pw, cf);
    const v = pw.value;
    document.querySelectorAll(`#${pw.id}-rules li`).forEach((li, i) => li.setAttribute("data-ok", RULES[i][1](v) ? "1" : "0"));
    const m = document.getElementById(cf.id + "-match"), field = cf.closest(".field");
    if (!cf.value) { m.textContent = ""; m.className = "pw-match"; cf.removeAttribute("aria-invalid"); field && field.classList.remove("bad", "good"); return; }
    const same = cf.value === v;
    m.textContent = t(same ? "Les mots de passe correspondent." : "Les mots de passe ne correspondent pas.");
    m.className = "pw-match " + (same ? "ok" : "ko");
    cf.setAttribute("aria-invalid", same ? "false" : "true");
    if (field) { field.classList.toggle("good", same); field.classList.toggle("bad", !same); }
  }
  // Délégation : fonctionne aussi pour les formulaires rendus après le chargement (page profil).
  document.addEventListener("input", (e) => {
    for (const [a, b] of PAIRS) {
      if (e.target.id === a || e.target.id === b) {
        const pw = document.getElementById(a), cf = document.getElementById(b);
        if (pw && cf) update(pw, cf);
      }
    }
  });
  document.addEventListener("focusin", (e) => {
    for (const [a, b] of PAIRS) {
      if (e.target.id === a || e.target.id === b) { const pw = document.getElementById(a), cf = document.getElementById(b); if (pw && cf) ensureUi(pw, cf); }
    }
  });
})();
