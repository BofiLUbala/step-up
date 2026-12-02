import React, { useEffect, useMemo, useRef, useState } from "react";
import { ICONS } from "../lib/legacy.js";

export const Icon = ({ name, className = "ico" }) => (
  <svg className={className} viewBox="0 0 24 24" aria-hidden="true" dangerouslySetInnerHTML={{ __html: ICONS[name] || "" }} />
);

/** Bouton avec retour immédiat : état pressé, chargement (aria-busy), désactivé pendant l'action asynchrone. */
export function Button({ variant = "primary", size, icon, onClick, busyLabel, children, className = "", type = "button", ...rest }) {
  const [busy, setBusy] = useState(false);
  const alive = useRef(true);
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []); // StrictMode : monté deux fois
  async function handle(e) {
    if (!onClick || busy) return;
    const r = onClick(e);
    if (r && typeof r.then === "function") { setBusy(true); try { await r; } finally { if (alive.current) setBusy(false); } }
  }
  const cls = `btn btn-${variant}${size ? " btn-" + size : ""} ${className}`;
  return (
    <button type={type} className={cls} onClick={handle} disabled={busy || rest.disabled} aria-busy={busy || undefined} {...rest}>
      {busy ? <span className="spin" aria-hidden="true" /> : icon ? <Icon name={icon} /> : null}
      {busy && busyLabel ? busyLabel : children}
    </button>
  );
}

export function Field({ label, id, hint, error, children, optional }) {
  return (
    <div className={`field${error ? " bad" : ""}`}>
      {label && <label htmlFor={id}>{label}{optional && <span className="opt"> · facultatif</span>}</label>}
      {children}
      {error ? <span className="err-msg" role="alert">{error}</span> : hint ? <span className="hint">{hint}</span> : null}
    </div>
  );
}

const RULES = [["8 caractères", (v) => v.length >= 8], ["une lettre", (v) => /[A-Za-z]/.test(v)], ["un chiffre", (v) => /\d/.test(v)]];
/** Mot de passe + confirmation, contrôlés à chaque frappe. */
export function PasswordPair({ value, confirm, onChange, onConfirm, showRules = true, labels = ["Mot de passe", "Confirmer le mot de passe"], idp = "pw" }) {
  const [show, setShow] = useState(false);
  const match = confirm ? confirm === value : null;
  return (
    <>
      <Field label={labels[0]} id={idp}>
        <div className="pw-wrap">
          <input className="input" id={idp} type={show ? "text" : "password"} autoComplete="new-password" value={value} onChange={(e) => onChange(e.target.value)} aria-describedby={idp + "-rules"} />
          <button type="button" className="icon-btn" onClick={() => setShow((s) => !s)} aria-label={show ? "Masquer le mot de passe" : "Afficher le mot de passe"}><Icon name="eye" /></button>
        </div>
        {showRules && <ul className="pw-rules" id={idp + "-rules"} aria-live="polite">{RULES.map(([l, f]) => <li key={l} data-ok={f(value) ? "1" : "0"}><i aria-hidden="true" />{l}</li>)}</ul>}
      </Field>
      <Field label={labels[1]} id={idp + "2"}>
        <input className={`input${match === false ? " is-bad" : match ? " is-good" : ""}`} id={idp + "2"} type={show ? "text" : "password"} autoComplete="new-password" value={confirm} onChange={(e) => onConfirm(e.target.value)} aria-invalid={match === false} aria-describedby={idp + "2-m"} />
        <span id={idp + "2-m"} className={`pw-match ${match === null ? "" : match ? "ok" : "ko"}`} role="status">{match === null ? "" : match ? "Les mots de passe correspondent." : "Les mots de passe ne correspondent pas."}</span>
      </Field>
    </>
  );
}
export const pwValid = (v) => RULES.every(([, f]) => f(v));

/** Téléphone : indicatif pays (auto-sélection) + numéro mis en forme. S'appuie sur window.SUPhone (js/phone.js). */
export function PhoneInput({ id = "tel", value, onChange, country = "CD", label = "Téléphone", optional }) {
  const P = window.SUPhone, dial = P.dial;
  const isos = useMemo(() => {
    const top = ["CD", "CG", "AO", "BE", "FR", "CM", "RW", "BI", "UG", "ZA", "US"];
    const name = (iso) => (window.SUData.countries.find((c) => c.iso === iso) || { name: iso }).name;
    return [...top, ...Object.keys(dial).filter((k) => !top.includes(k)).sort((a, b) => name(a).localeCompare(name(b), "fr"))].map((iso) => [iso, name(iso)]);
  }, [dial]);
  const det = P.detect(value || "");
  const [cc, setCc] = useState(det ? det.iso : dial[country] ? country : "CD");
  useEffect(() => { if (!value && dial[country]) setCc(country); }, [country]); // suit le pays du formulaire tant que rien n'est saisi
  const national = det ? det.rest : String(value || "").replace(/\D/g, "");
  const LEN = { CD: 9, CG: 9, AO: 9, CM: 9, RW: 9, UG: 9, ZA: 9, FR: 9, US: 10 };
  const exp = LEN[cc];
  const err = national && exp && national.length !== exp ? `${exp} chiffres attendus après +${dial[cc]}` : "";
  function emit(raw, iso = cc) {
    let d = String(raw).trim();
    const found = d.startsWith("+") ? P.detect(d) : null;
    let n; if (found) { iso = found.iso; setCc(iso); n = found.rest; } else n = d.replace(/\D/g, "").replace(/^00/, "");
    n = n.replace(/^0+/, "");
    onChange(n ? `+${dial[iso]} ${n.replace(/(\d{3})(?=\d)/g, "$1 ")}` : "");
  }
  return (
    <Field label={label} id={id} error={err} optional={optional}>
      <div className={`tel-wrap${err ? " bad" : ""}`}>
        <span className="tel-cc-box"><span className="tel-cc-v" aria-hidden="true">{cc} +{dial[cc]}</span>
          <select className="tel-cc" aria-label="Indicatif du pays" value={cc} onChange={(e) => { setCc(e.target.value); emit(national, e.target.value); }}>
            {isos.map(([iso, n]) => <option key={iso} value={iso}>+{dial[iso]} · {n}</option>)}
          </select>
        </span>
        <input className="input" id={id} type="tel" inputMode="tel" autoComplete="tel" placeholder="812 345 678" value={det ? national.replace(/(\d{3})(?=\d)/g, "$1 ") : value || ""} onChange={(e) => emit(e.target.value)} aria-invalid={!!err} />
      </div>
    </Field>
  );
}

export function Kpi({ label, value, tone = "", note, delta, href }) {
  const Tag = href ? "a" : "div";
  return (
    <Tag className={`kpi ${tone}`} href={href}>
      <span className="l">{label}</span><span className="v">{value}</span>
      {(delta || note) && <span className="d">{delta && <b className={delta[0]}>{delta[1]}</b>}{note && <span>{note}</span>}</span>}
    </Tag>
  );
}

export function Seg({ options, value, onChange, label }) {
  return (
    <span className="ind-seg" role="group" aria-label={label}>
      {options.map(([v, l]) => <button key={String(v)} type="button" aria-pressed={v === value} onClick={() => onChange(v)}>{l}</button>)}
    </span>
  );
}

export const Empty = ({ children }) => <p className="sec-empty">{children}</p>;
