"""Simulation d'attaque (pentest boîte grise) contre l'environnement LOCAL de STEP-Up.

Cibles : API Django (http://127.0.0.1:8000) et serveur statique (http://127.0.0.1:5173).
Usage : .venv\\Scripts\\python.exe security\\attack_sim.py  (serveurs démarrés, données seed_demo)
N'exécutez ce script que contre votre propre environnement de développement.
Chaque test affiche RÉSISTE (attaque bloquée) ou VULNÉRABLE, avec la preuve.
"""
import base64
import json
import os
import statistics
import time
import urllib.error
import urllib.parse
import urllib.request
from http.cookiejar import CookieJar

API = os.environ.get("STEPUP_API", "http://127.0.0.1:8000/api")
WEB = os.environ.get("STEPUP_WEB", "http://localhost:5173")  # le serveur statique n'accepte que l'hôte localhost
PW = os.environ.get("STEPUP_DEMO_PASSWORD", "StepUp-027!")
RESULTS = []


def req(method, url, body=None, headers=None, jar=None, raw=False):
    data = json.dumps(body).encode() if body is not None else None
    h = {"Content-Type": "application/json", "Accept": "application/json"}
    h.update(headers or {})
    r = urllib.request.Request(url, data=data, headers=h, method=method)
    handlers = [urllib.request.HTTPCookieProcessor(jar)] if jar is not None else []
    opener = urllib.request.build_opener(*handlers)
    try:
        resp = opener.open(r, timeout=15)
        status, hdrs, payload = resp.status, dict(resp.headers), resp.read()
    except urllib.error.HTTPError as e:
        status, hdrs, payload = e.code, dict(e.headers), e.read()
    if raw:
        return status, hdrs, payload
    try:
        return status, hdrs, json.loads(payload or b"{}")
    except ValueError:
        return status, hdrs, {}


def record(name, resisted, proof):
    RESULTS.append((name, resisted, proof))
    print(f"[{'RÉSISTE   ' if resisted else 'VULNÉRABLE'}] {name} — {proof}")


def login(email, pw=PW, jar=None):
    return req("POST", f"{API}/auth/login/", {"email": email, "password": pw}, jar=jar)


def b64(d):
    return base64.urlsafe_b64encode(json.dumps(d, separators=(",", ":")).encode()).rstrip(b"=").decode()


def main():
    print(f"Cible API : {API}\nCible web : {WEB}\n")
    # ── 1. Reconnaissance ─────────────────────────────────────────────
    s, h, _ = req("GET", f"{API}/offers/", headers={"Origin": "https://evil.example"})
    record("CORS : origine étrangère refusée", "Access-Control-Allow-Origin" not in h, f"ACAO={h.get('Access-Control-Allow-Origin')}")
    record("En-têtes API (nosniff, X-Frame-Options)", h.get("X-Content-Type-Options") == "nosniff" and h.get("X-Frame-Options") == "DENY",
           f"nosniff={h.get('X-Content-Type-Options')} xfo={h.get('X-Frame-Options')}")
    s, _, _ = req("GET", f"{API}/auth/admin/users/")
    record("Liste des comptes sans authentification", s == 401, f"HTTP {s}")
    s, _, _ = req("GET", f"{API}/dashboard/?days=99999")
    record("Tableau de bord sans jeton", s == 401, f"HTTP {s}")

    # ── 2. Énumération de comptes et attaque par dictionnaire ────────────
    times = {"existe": [], "inconnu": []}
    bodies = set()
    for _ in range(3):
        for k, email in (("existe", "patrick.kabongo@example.com"), ("inconnu", "nobody-xyz@example.com")):
            t0 = time.perf_counter(); s, _, b = login(email, "Mauvais123"); times[k].append(time.perf_counter() - t0)
            bodies.add((s, json.dumps(b, sort_keys=True)))
    m1, m2 = statistics.median(times["existe"]), statistics.median(times["inconnu"])
    record("Énumération par message d'erreur", len(bodies) == 1, f"{len(bodies)} réponse(s) distincte(s)")
    record("Énumération par temps de réponse", abs(m1 - m2) < max(m1, m2) * 0.5, f"médianes {m1*1000:.0f} ms / {m2*1000:.0f} ms")
    codes = []
    for i in range(12):
        s, _, _ = login("grace.mbuyi@example.com", f"essai{i}Mauvais")
        codes.append(s)
    record("Force brute (12 essais en rafale)", 429 in codes, f"codes={codes}")
    s, _, b = login("grace.mbuyi@example.com")
    record("Bon mot de passe refusé pendant le blocage", s == 429, f"HTTP {s} {b.get('detail', '')}")

    print("\n… pause de 61 s : la limite de 10 connexions/minute est atteinte (comportement attendu)\n")
    time.sleep(61)
    jar_adm, jar_etu, jar_ent = CookieJar(), CookieJar(), CookieJar()
    s1, _, a = login("admin@stepup.example", jar=jar_adm)
    s2, _, e = login("patrick.kabongo@example.com", jar=jar_etu)
    s3, _, c = login("jobs@lumen-telecom.example", jar=jar_ent)
    if any(x != 200 for x in (s1, s2, s3)):
        print(f"Connexion des comptes de test impossible ({s1}, {s2}, {s3}) — relancez dans une minute.")
        return summary()
    adm, etu, ent = a["access"], e["access"], c["access"]
    # ── 3. Injection ───────────────────────────────────────────────────
    s, _, _ = login("x' OR 1=1 --@x.com", "' OR '1'='1")
    record("Injection SQL dans la connexion", s in (400, 401), f"HTTP {s}")

    def H(tok):
        return {"Authorization": "Bearer " + tok}

    s, _, b = req("GET", f"{API}/auth/admin/users/?q=" + urllib.parse.quote("' OR 1=1 --"), headers=H(adm))
    record("Injection SQL dans la recherche (paramètre q)", s == 200 and b.get("count", -1) == 0, f"HTTP {s}, résultats={b.get('count')}")

    # ── 4. Attaques sur le JWT ─────────────────────────────────────────
    head, payload, sig = etu.split(".")
    claims = json.loads(base64.urlsafe_b64decode(payload + "=="))
    forged = dict(claims, role="superadmin", user_id=1)
    for name, tok in (
        ("JWT alg=none", b64({"alg": "none", "typ": "JWT"}) + "." + b64(forged) + "."),
        ("JWT rôle et identité falsifiés (signature conservée)", head + "." + b64(forged) + "." + sig),
        ("JWT signature tronquée", head + "." + payload + "." + sig[:-4]),
        ("JWT aléatoire", "x" * 300),
    ):
        s, _, _ = req("GET", f"{API}/auth/admin/users/", headers=H(tok))
        record(name, s == 401, f"HTTP {s}")
    old = next(ck.value for ck in jar_etu if ck.name == "su_refresh")
    s, _, _ = req("POST", f"{API}/auth/refresh/", jar=jar_etu)
    s2, _, _ = req("POST", f"{API}/auth/refresh/", headers={"Cookie": f"su_refresh={old}"})
    record("Rejeu d'un refresh token déjà utilisé", s == 200 and s2 == 401, f"rotation HTTP {s}, rejeu HTTP {s2}")
    ck = next(ck for ck in jar_adm if ck.name == "su_refresh")
    rest = {k.lower(): v for k, v in ck._rest.items()}
    record("Cookie refresh HttpOnly + SameSite=Strict", "httponly" in rest and str(rest.get("samesite", "")).lower() == "strict", f"attrs={ck._rest}")

    # ── 5. Élévation de privilèges et IDOR ─────────────────────────────
    stamp = int(time.time())
    s, _, b = req("POST", f"{API}/auth/register/", {"email": f"pirate{stamp}@example.com", "first_name": "P", "last_name": "X",
                                                   "role": "superadmin", "password": "Motdepasse2026", "password_confirm": "Motdepasse2026"})
    record("Inscription directe en super admin", s == 400, f"HTTP {s}")
    s, _, b = req("POST", f"{API}/auth/register/", {"email": f"mass{stamp}@example.com", "first_name": "M", "last_name": "A",
                                                   "role": "entreprise", "organisation": "X", "statut": "actif", "is_staff": True,
                                                   "is_superuser": True, "password": "Motdepasse2026", "password_confirm": "Motdepasse2026"})
    record("Affectation de masse (statut, is_staff, is_superuser)", s == 201 and b.get("pending") is True, f"HTTP {s} pending={b.get('pending')}")
    s, _, b = req("PATCH", f"{API}/auth/me/", {"role": "superadmin", "statut": "actif"}, headers=H(etu))
    record("Auto-promotion via PATCH /me", s == 200 and b.get("role") == "etudiant", f"HTTP {s} role={b.get('role')}")
    s, _, _ = req("GET", f"{API}/auth/admin/users/", headers=H(etu))
    record("Étudiant → liste des comptes", s == 403, f"HTTP {s}")
    s, _, _ = req("PATCH", f"{API}/auth/admin/users/1/", {"role": "etudiant"}, headers=H(etu))
    record("Étudiant → rétrograder le super admin", s == 403, f"HTTP {s}")
    found = sum(req("GET", f"{API}/messages/{i}/", headers=H(ent))[0] == 200 for i in range(1, 30))
    record("IDOR messagerie (id 1 à 29, compte entreprise)", found == 0, f"{found} message(s) d'autrui lisible(s)")
    found = sum(req("GET", f"{API}/applications/{i}/", headers=H(etu))[0] == 200 for i in range(1, 30))
    record("IDOR candidatures (id 1 à 29, compte étudiant)", found == 0, f"{found} candidature(s) d'autrui lisible(s)")
    _, _, offers = req("GET", f"{API}/offers/")
    other = next((o for o in offers.get("results", []) if o["entreprise"] != "Lumen Télécom"), None)
    if other:
        s, _, _ = req("PATCH", f"{API}/offers/{other['id']}/", {"titre": "piraté"}, headers=H(ent))
        record("Modifier l'offre d'une autre entreprise", s in (403, 404), f"HTTP {s}")
    s, _, _ = req("POST", f"{API}/applications/1/review/", {"decision": "validee"}, headers=H(ent))
    record("Entreprise → décision réservée à la Coordination", s in (403, 404), f"HTTP {s}")

    # ── 6. Contenu malveillant et abus ─────────────────────────────────
    xss = "<img src=x onerror=alert(1)>"
    s, h, _ = req("POST", f"{API}/messages/", {"to": ["admin@stepup.example"], "subject": xss, "body": xss}, headers=H(etu))
    record("XSS stockée : réponse JSON stricte (échappée à l'affichage)", h.get("Content-Type", "").startswith("application/json"), f"HTTP {s} type={h.get('Content-Type')}")
    s, _, _ = req("POST", f"{API}/messages/", {"to": ["admin@stepup.example"], "subject": "x", "body": "A" * 25000}, headers=H(etu))
    record("Message surdimensionné (25 000 caractères)", s == 400, f"HTTP {s}")
    s, _, b = req("GET", f"{API}/dashboard/?days=-5000", headers=H(adm))
    record("Paramètre days hors bornes", s == 200 and b.get("days") == 7, f"HTTP {s} days={b.get('days')}")

    # ── 7. Serveur statique ───────────────────────────────────────────
    for path in ("/serve.ps1", "/.claude/launch.json", "/backend/db.sqlite3", "/backend/.secret_key",
                 "/backend/config/settings.py", "/backend/.venv/pyvenv.cfg", "/%2e%2e/%2e%2e/Windows/win.ini"):
        s, _, _ = req("GET", WEB + path, raw=True)
        record(f"Fichier sensible servi : {path}", s in (403, 404), f"HTTP {s}")
    s, h, _ = req("GET", WEB + "/app.html", raw=True)
    record("CSP + anti-clickjacking sur le front", "Content-Security-Policy" in h and h.get("X-Frame-Options") == "SAMEORIGIN",
           f"CSP={'oui' if 'Content-Security-Policy' in h else 'non'} XFO={h.get('X-Frame-Options')}")
    s, _, _ = req("GET", API.rsplit("/api", 1)[0] + "/admin/login/", raw=True)
    dev = os.environ.get("DJANGO_DEBUG", "true").lower() == "true"
    record("Interface /admin de Django (désactivée hors DEBUG)", s != 200 or dev,
           f"HTTP {s}" + (" — accepté en développement ; désactivée par défaut en production" if s == 200 else ""))
    summary()


def summary():
    ok = sum(1 for _, r, _ in RESULTS if r)
    print(f"\nBilan : {ok}/{len(RESULTS)} attaques bloquées, {len(RESULTS) - ok} point(s) à traiter.")


if __name__ == "__main__":
    main()
