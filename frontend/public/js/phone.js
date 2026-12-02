/* ─────────────────────────────────────────────────────────────
   STEP-Up · saisie du numéro de téléphone avec indicatif pays
   S'applique automatiquement à tout <input type="tel"> (y compris ceux
   rendus plus tard). Ajoute un sélecteur d'indicatif (liste native, pratique
   sur mobile) et :
   · présélectionne le pays : numéro déjà saisi → pays choisi dans le
     formulaire → pays du profil → RD Congo (ou data-default-country) ;
   · sélection automatique quand l'utilisateur tape « +33… » ou colle un numéro ;
   · « 0812… » saisi en RDC devient « +243 812… » (zéro national retiré) ;
   · mise en forme par groupes et contrôle de longueur en direct.
   La valeur du champ reste un numéro international complet (« +243 812 345 678 ») :
   le code existant qui lit input.value n'a rien à changer.
   ───────────────────────────────────────────────────────────── */
(function () {
  // Indicatifs E.164 par code pays ISO 3166-1 alpha-2
  const DIAL = ("AF93 AL355 DZ213 AS1684 AD376 AO244 AI1264 AG1268 AR54 AM374 AW297 AU61 AT43 AZ994 BS1242 BH973 BD880 BB1246 BY375 BE32 " +
    "BZ501 BJ229 BM1441 BT975 BO591 BA387 BW267 BR55 BN673 BG359 BF226 BI257 KH855 CM237 CA1 CV238 KY1345 CF236 TD235 CL56 CN86 CO57 " +
    "KM269 CG242 CD243 CK682 CR506 CI225 HR385 CU53 CY357 CZ420 DK45 DJ253 DM1767 DO1809 EC593 EG20 SV503 GQ240 ER291 EE372 SZ268 ET251 " +
    "FJ679 FI358 FR33 GF594 PF689 GA241 GM220 GE995 DE49 GH233 GI350 GR30 GL299 GD1473 GP590 GU1671 GT502 GN224 GW245 GY592 HT509 HN504 " +
    "HK852 HU36 IS354 IN91 ID62 IR98 IQ964 IE353 IL972 IT39 JM1876 JP81 JO962 KZ7 KE254 KI686 KP850 KR82 KW965 KG996 LA856 LV371 LB961 " +
    "LS266 LR231 LY218 LI423 LT370 LU352 MO853 MG261 MW265 MY60 MV960 ML223 MT356 MH692 MQ596 MR222 MU230 YT262 MX52 FM691 MD373 MC377 " +
    "MN976 ME382 MS1664 MA212 MZ258 MM95 NA264 NR674 NP977 NL31 NC687 NZ64 NI505 NE227 NG234 MK389 NO47 OM968 PK92 PW680 PS970 PA507 " +
    "PG675 PY595 PE51 PH63 PL48 PT351 PR1787 QA974 RE262 RO40 RU7 RW250 KN1869 LC1758 VC1784 WS685 SM378 ST239 SA966 SN221 RS381 SC248 " +
    "SL232 SG65 SK421 SI386 SB677 SO252 ZA27 SS211 ES34 LK94 SD249 SR597 SE46 CH41 SY963 TW886 TJ992 TZ255 TH66 TL670 TG228 TO676 TT1868 " +
    "TN216 TR90 TM993 UG256 UA380 AE971 GB44 US1 UY598 UZ998 VU678 VA39 VE58 VN84 YE967 ZM260 ZW263 XK383 CW599 VG1284 VI1340 FO298 " +
    "FK500 PM508 WF681 TC1649 MP1670 NU683 TV688 IM44 JE44 GG44 EH212").split(" ").reduce((m, s) => { m[s.slice(0, 2)] = s.slice(2); return m; }, {});
  // Pays qui partagent un indicatif : celui retenu quand on tape le préfixe
  const PREFERRED = { 1: "US", 7: "RU", 44: "GB", 262: "RE", 590: "GP", 599: "CW", 212: "MA", 39: "IT" };
  // Longueur du numéro national (sans indicatif) quand elle est fixe et connue
  const LEN = { CD: [9], CG: [9], AO: [9], CM: [9], CI: [10], SN: [9], RW: [9], BI: [8], UG: [9], KE: [9], TZ: [9], ZM: [9], ZA: [9],
    FR: [9], BE: [8, 9], CH: [9], US: [10], CA: [10], GB: [10], DE: [10, 11], NG: [10], GA: [8], CF: [8], TD: [8], GH: [9], MA: [9], TN: [8] };
  const TOP = ["CD", "CG", "AO", "BE", "FR", "CM", "RW", "BI", "UG", "ZA", "US"]; // en tête de liste
  const t = (s) => (window.SUi18n ? window.SUi18n.t(s) : s);
  const flag = (iso) => iso.replace(/./g, (c) => String.fromCodePoint(127397 + c.charCodeAt(0)));
  function nameOf(iso) {
    const c = window.SUData && window.SUData.countries.find((x) => x.iso === iso);
    if (c) return c.name;
    try { return new Intl.DisplayNames([document.documentElement.lang || "fr"], { type: "region" }).of(iso); } catch (_) { return iso; }
  }
  const byCode = Object.entries(DIAL).sort((a, b) => b[1].length - a[1].length); // indicatifs les plus longs d'abord

  /** Pays déduit d'un numéro international (+243…), ou null */
  function detect(raw) {
    const d = String(raw || "").replace(/[^\d+]/g, "");
    if (!d.startsWith("+")) return null;
    const digits = d.slice(1);
    for (const [, code] of byCode) {
      if (digits.startsWith(code)) {
        const all = Object.keys(DIAL).filter((k) => DIAL[k] === code);
        return { iso: PREFERRED[code] && all.includes(PREFERRED[code]) ? PREFERRED[code] : all[0], code, rest: digits.slice(code.length) };
      }
    }
    return null;
  }
  function group(iso, n) {
    if (!n) return "";
    if (iso === "US" || iso === "CA") return [n.slice(0, 3), n.slice(3, 6), n.slice(6)].filter(Boolean).join(" ");
    if (iso === "FR" || iso === "BE") return [n.slice(0, 1), n.slice(1, 3), n.slice(3, 5), n.slice(5, 7), n.slice(7)].filter(Boolean).join(" ");
    return n.replace(/(\d{3})(?=\d)/g, "$1 ");
  }
  function contextCountry(input) {
    const form = input.closest("form, .modal, .drawer, .view") || document;
    // 1. pays choisi dans le même formulaire (référentiel des pays ou <select>)
    const sel = form.querySelector("[data-iso-country]");
    const v = sel && sel.dataset.isoCountry;
    if (v && DIAL[v]) return v;
    // 2. pays du profil connecté
    try { const u = window.SU && window.SU.current && window.SU.current(); if (u && DIAL[u.pays]) return u.pays; } catch (_) {}
    // 3. pays par défaut de la plateforme (attribut data-default-country, sinon RD Congo).
    //    La région de la langue du navigateur n'est pas utilisée : « en-US » est le réglage
    //    d'usine de nombreux PC et proposerait +1 à des utilisateurs basés en RDC.
    const def = (input.dataset.defaultCountry || document.documentElement.dataset.defaultCountry || "CD").toUpperCase();
    return DIAL[def] ? def : "CD";
  }

  function enhance(input) {
    // Champs gérés par React (composant PhoneInput) : ne pas déplacer leurs nœuds DOM.
    if (input.closest("[data-react]") && !input.closest("[data-legacy]")) return;
    if (input.dataset.phone) return;
    input.dataset.phone = "1";
    input.setAttribute("inputmode", "tel");
    if (!input.getAttribute("autocomplete")) input.setAttribute("autocomplete", "tel");
    input.removeAttribute("placeholder");
    const wrap = document.createElement("div");
    wrap.className = "tel-wrap";
    const sel = document.createElement("select");
    sel.className = "tel-cc";
    sel.setAttribute("aria-label", t("Indicatif du pays"));
    const isos = [...TOP, ...Object.keys(DIAL).filter((k) => !TOP.includes(k)).sort((a, b) => nameOf(a).localeCompare(nameOf(b), "fr"))];
    sel.innerHTML = isos.map((iso, i) => `<option value="${iso}">${flag(iso)} +${DIAL[iso]} · ${nameOf(iso).replace(/[<>&"]/g, "")}</option>` +
      (i === TOP.length - 1 ? "<option disabled>──────────</option>" : "")).join("");
    const msg = document.createElement("span");
    msg.className = "tel-msg"; msg.setAttribute("aria-live", "polite");
    msg.id = (input.id || "tel" + Math.random().toString(36).slice(2, 7)) + "-msg";
    input.setAttribute("aria-describedby", [input.getAttribute("aria-describedby"), msg.id].filter(Boolean).join(" "));
    // Affichage compact (drapeau + indicatif) au-dessus de la liste native transparente :
    // la liste reste celle du système (pratique sur mobile) et accessible au clavier.
    const box = document.createElement("span");
    box.className = "tel-cc-box";
    const shown = document.createElement("span");
    shown.className = "tel-cc-v"; shown.setAttribute("aria-hidden", "true");
    box.append(shown, sel);
    input.parentNode.insertBefore(wrap, input);
    wrap.append(box, input);
    wrap.after(msg);
    const paint = () => { shown.textContent = `${flag(sel.value)} +${DIAL[sel.value]}`; };
    sel.addEventListener("change", paint);

    const found = detect(input.value);
    sel.value = found ? found.iso : contextCountry(input);
    let userPicked = !!found;

    function validate(iso, national) {
      const L = LEN[iso];
      let text = "";
      if (national) {
        if (L && !L.includes(national.length)) text = `${t("Numéro attendu")} : ${L.join(" " + t("ou") + " ")} ${t("chiffres après l’indicatif")} +${DIAL[iso]}.`;
        else if (!L && (national.length < 6 || national.length > 12)) text = t("Numéro incomplet ou trop long.");
      }
      msg.textContent = text;
      msg.className = "tel-msg" + (text ? " ko" : "");
      input.setAttribute("aria-invalid", text ? "true" : "false");
      wrap.classList.toggle("bad", !!text);
    }
    function render(fromSelect) {
      const raw = input.value.trim();
      const d = detect(raw);
      let national;
      if (d && !fromSelect) {
        if (DIAL[sel.value] !== d.code) sel.value = d.iso; // sélection automatique d'après le préfixe tapé ou collé
        national = d.rest; userPicked = true;
      } else if (d && fromSelect) national = d.rest;
      else national = raw.replace(/\D/g, "").replace(/^00/, "");
      paint();
      const iso = sel.value, code = DIAL[iso], L = LEN[iso];
      if (!d && national.startsWith(code) && L && national.length === code.length + L[0]) national = national.slice(code.length); // « 243812… » sans « + »
      national = national.replace(/^0+/, ""); // zéro de numérotation nationale (0812… → 812…)
      const out = national ? `+${code} ${group(iso, national)}` : fromSelect && raw ? `+${code} ` : "";
      if (input.value !== out && (national || fromSelect)) {
        input.value = out;
        input.dispatchEvent(new Event("input", { bubbles: true })); // autosave et validations existantes
      }
      validate(iso, national);
    }
    sel.addEventListener("change", () => { userPicked = true; render(true); input.focus(); });
    input.addEventListener("focus", () => {
      if (!input.value) { if (!userPicked) sel.value = contextCountry(input); paint(); input.value = `+${DIAL[sel.value]} `; }
    });
    input.addEventListener("input", (e) => { if (e.isTrusted) render(false); });
    input.addEventListener("blur", () => {
      if (input.value.trim() === `+${DIAL[sel.value]}`) { input.value = ""; input.dispatchEvent(new Event("input", { bubbles: true })); validate(sel.value, ""); }
      else render(false);
    });
    // Le pays du formulaire change (inscription) : on suit tant que l'utilisateur n'a rien choisi lui-même
    document.addEventListener("su:country", (e) => {
      if (userPicked || !DIAL[e.detail] || !input.isConnected) return;
      const scope = input.closest("form, .modal, .drawer, .view");
      if (scope && e.target !== document && !scope.contains(e.target)) return;
      sel.value = e.detail; paint(); if (input.value) render(true);
    });
    paint();
    if (input.value) render(false);
  }

  function scan(root) { if (root.querySelectorAll) root.querySelectorAll('input[type="tel"]').forEach(enhance); }
  function start() {
    scan(document);
    new MutationObserver((ms) => ms.forEach((m) => m.addedNodes.forEach((n) => {
      if (n.nodeType !== 1) return;
      if (n.matches('input[type="tel"]')) enhance(n); else scan(n);
    }))).observe(document.body, { childList: true, subtree: true });
  }
  window.SUPhone = { detect, dial: DIAL, enhance };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
