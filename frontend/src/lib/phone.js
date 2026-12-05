/* Téléphone : indicatifs E.164, détection du pays et mise en forme (ex-js/phone.js, désormais module).
   Utilisé par le composant React PhoneInput (components/ui.jsx). */
export const DIAL = ("AF93 AL355 DZ213 AS1684 AD376 AO244 AI1264 AG1268 AR54 AM374 AW297 AU61 AT43 AZ994 BS1242 BH973 BD880 BB1246 BY375 BE32 " +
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
export const PREFERRED = { 1: "US", 7: "RU", 44: "GB", 262: "RE", 590: "GP", 599: "CW", 212: "MA", 39: "IT" };
// Longueur du numéro national (sans indicatif) quand elle est fixe et connue
export const LEN = { CD: [9], CG: [9], AO: [9], CM: [9], CI: [10], SN: [9], RW: [9], BI: [8], UG: [9], KE: [9], TZ: [9], ZM: [9], ZA: [9],
  FR: [9], BE: [8, 9], CH: [9], US: [10], CA: [10], GB: [10], DE: [10, 11], NG: [10], GA: [8], CF: [8], TD: [8], GH: [9], MA: [9], TN: [8] };
export const TOP = ["CD", "CG", "AO", "BE", "FR", "CM", "RW", "BI", "UG", "ZA", "US"]; // en tête de liste
export const flag = (iso) => iso.replace(/./g, (c) => String.fromCodePoint(127397 + c.charCodeAt(0)));
const byCode = Object.entries(DIAL).sort((a, b) => b[1].length - a[1].length); // indicatifs les plus longs d'abord

/** Pays déduit d'un numéro international (+243…), ou null : { iso, code, rest } */
export function detect(raw) {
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
/** Numéro national groupé selon les usages du pays */
export function group(iso, n) {
  if (!n) return "";
  if (iso === "US" || iso === "CA") return [n.slice(0, 3), n.slice(3, 6), n.slice(6)].filter(Boolean).join(" ");
  if (iso === "FR" || iso === "BE") return [n.slice(0, 1), n.slice(1, 3), n.slice(3, 5), n.slice(5, 7), n.slice(7)].filter(Boolean).join(" ");
  return n.replace(/(\d{3})(?=\d)/g, "$1 ");
}
