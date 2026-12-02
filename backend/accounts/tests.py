"""Tests de l'authentification : inscription, règles de mot de passe, JWT, verrouillage, rôles."""
from django.core.cache import cache
from django.test import override_settings
from rest_framework.test import APITestCase

from .models import Role, Statut, User

PW = "Motdepasse2026"
NO_THROTTLE = {"DEFAULT_THROTTLE_CLASSES": [], "DEFAULT_THROTTLE_RATES": {"login": None, "register": None},
               "DEFAULT_AUTHENTICATION_CLASSES": ["accounts.authentication.ActiveJWTAuthentication"],
               "DEFAULT_PERMISSION_CLASSES": ["rest_framework.permissions.IsAuthenticated"]}


class Base(APITestCase):
    """Vide le cache avant chaque test : les compteurs de limitation de débit (login, register) y vivent."""

    def setUp(self):
        cache.clear()
        super().setUp()


def make(email, role=Role.ETUDIANT, statut=Statut.ACTIF, pw=PW):
    return User.objects.create_user(email=email, password=pw, role=role, statut=statut, first_name="A", last_name="B")


@override_settings(REST_FRAMEWORK=NO_THROTTLE)
class RegisterTests(Base):
    url = "/api/auth/register/"

    def payload(self, **kw):
        d = {"email": "new@example.com", "first_name": "Jean", "last_name": "Kasa", "role": "etudiant",
             "password": PW, "password_confirm": PW}
        d.update(kw)
        return d

    def test_register_student_returns_jwt_and_httponly_refresh_cookie(self):
        r = self.client.post(self.url, self.payload(), format="json")
        self.assertEqual(r.status_code, 201, r.data)
        self.assertIn("access", r.data)
        cookie = r.cookies["su_refresh"]
        self.assertTrue(cookie["httponly"])
        self.assertEqual(cookie["samesite"], "Strict")
        self.assertNotIn("refresh", r.data)  # jamais dans le corps (illisible par JS)

    def test_password_rules(self):
        for bad in ("court1", "seulementdeslettres", "1234567890", "abc 123"):
            r = self.client.post(self.url, self.payload(password=bad, password_confirm=bad), format="json")
            self.assertEqual(r.status_code, 400, bad)
            self.assertIn("password", r.data)

    def test_password_confirmation_must_match(self):
        r = self.client.post(self.url, self.payload(password_confirm=PW + "x"), format="json")
        self.assertEqual(r.status_code, 400)
        self.assertIn("password_confirm", r.data)

    def test_cannot_self_register_as_admin_or_coordination(self):
        for role in ("superadmin", "coordination", "universite"):
            r = self.client.post(self.url, self.payload(role=role, email=f"{role}@x.com"), format="json")
            self.assertEqual(r.status_code, 400, role)
        self.assertFalse(User.objects.filter(role=Role.SUPERADMIN).exists())

    def test_mass_assignment_of_statut_is_ignored(self):
        r = self.client.post(self.url, self.payload(role="entreprise", organisation="ACME", statut="actif",
                                                    is_staff=True, is_superuser=True), format="json")
        self.assertEqual(r.status_code, 201)
        u = User.objects.get(email="new@example.com")
        self.assertEqual(u.statut, Statut.EN_ATTENTE)
        self.assertFalse(u.is_staff or u.is_superuser)

    def test_duplicate_email_case_insensitive(self):
        make("dup@example.com")
        r = self.client.post(self.url, self.payload(email="DUP@example.com"), format="json")
        self.assertEqual(r.status_code, 400)


@override_settings(REST_FRAMEWORK=NO_THROTTLE)
class LoginTests(Base):
    url = "/api/auth/login/"

    def setUp(self):
        super().setUp()
        self.u = make("user@example.com")

    def login(self, email="user@example.com", pw=PW):
        return self.client.post(self.url, {"email": email, "password": pw}, format="json")

    def test_login_ok_and_me(self):
        r = self.login()
        self.assertEqual(r.status_code, 200)
        me = self.client.get("/api/auth/me/", HTTP_AUTHORIZATION="Bearer " + r.data["access"])
        self.assertEqual(me.data["email"], "user@example.com")

    def test_generic_error_for_unknown_email_and_bad_password(self):
        a, b = self.login("nobody@example.com"), self.login(pw="Mauvais123")
        self.assertEqual((a.status_code, a.data), (b.status_code, b.data))

    def test_lockout_after_five_failures(self):
        for _ in range(5):
            self.login(pw="Mauvais123")
        r = self.login()  # bon mot de passe, mais compte verrouillé
        self.assertEqual(r.status_code, 429)

    def test_pending_and_suspended_accounts_refused(self):
        make("p@example.com", statut=Statut.EN_ATTENTE)
        make("s@example.com", statut=Statut.SUSPENDU)
        self.assertEqual(self.login("p@example.com").status_code, 403)
        self.assertEqual(self.login("s@example.com").status_code, 403)

    def test_suspension_revokes_existing_access_token(self):
        access = self.login().data["access"]
        User.objects.filter(pk=self.u.pk).update(statut=Statut.SUSPENDU)
        r = self.client.get("/api/auth/me/", HTTP_AUTHORIZATION="Bearer " + access)
        self.assertEqual(r.status_code, 401)

    def test_refresh_rotation_and_reuse_detection(self):
        self.login()
        first = self.client.cookies["su_refresh"].value
        r = self.client.post("/api/auth/refresh/")
        self.assertEqual(r.status_code, 200)
        self.assertIn("access", r.data)
        self.client.cookies["su_refresh"] = first  # rejeu de l'ancien jeton
        self.assertEqual(self.client.post("/api/auth/refresh/").status_code, 401)

    def test_logout_blacklists_refresh(self):
        self.login()
        token = self.client.cookies["su_refresh"].value
        self.assertEqual(self.client.post("/api/auth/logout/").status_code, 204)
        self.client.cookies["su_refresh"] = token
        self.assertEqual(self.client.post("/api/auth/refresh/").status_code, 401)

    def test_tampered_and_none_alg_tokens_rejected(self):
        access = self.login().data["access"]
        head, body, sig = access.split(".")
        for bad in (f"{head}.{body}.{sig[:-2]}AA", "eyJhbGciOiJub25lIiwidHlwIjoiSldUIn0." + body + "."):
            r = self.client.get("/api/auth/me/", HTTP_AUTHORIZATION="Bearer " + bad)
            self.assertEqual(r.status_code, 401)

    def test_change_password_requires_confirmation_and_rules(self):
        h = {"HTTP_AUTHORIZATION": "Bearer " + self.login().data["access"]}
        bad = self.client.post("/api/auth/password/", {"old_password": PW, "new_password": "Nouveau2026",
                                                       "new_password_confirm": "Autre2026"}, format="json", **h)
        self.assertEqual(bad.status_code, 400)
        ok = self.client.post("/api/auth/password/", {"old_password": PW, "new_password": "Nouveau2026",
                                                      "new_password_confirm": "Nouveau2026"}, format="json", **h)
        self.assertEqual(ok.status_code, 200)
        self.assertEqual(self.login(pw="Nouveau2026").status_code, 200)

    def test_me_cannot_change_own_role(self):
        h = {"HTTP_AUTHORIZATION": "Bearer " + self.login().data["access"]}
        self.client.patch("/api/auth/me/", {"role": "superadmin", "statut": "actif"}, format="json", **h)
        self.u.refresh_from_db()
        self.assertEqual(self.u.role, Role.ETUDIANT)


@override_settings(REST_FRAMEWORK=NO_THROTTLE)
class AdminTests(Base):
    def setUp(self):
        super().setUp()
        self.admin = make("admin@example.com", role=Role.SUPERADMIN)
        self.student = make("etu@example.com")

    def token(self, email):
        return "Bearer " + self.client.post("/api/auth/login/", {"email": email, "password": PW},
                                            format="json").data["access"]

    def test_only_superadmin_lists_users(self):
        self.assertEqual(self.client.get("/api/auth/admin/users/", HTTP_AUTHORIZATION=self.token("etu@example.com")).status_code, 403)
        self.assertEqual(self.client.get("/api/auth/admin/users/", HTTP_AUTHORIZATION=self.token("admin@example.com")).status_code, 200)

    def test_last_superadmin_cannot_be_demoted(self):
        r = self.client.patch(f"/api/auth/admin/users/{self.admin.pk}/", {"role": "etudiant"}, format="json",
                              HTTP_AUTHORIZATION=self.token("admin@example.com"))
        self.assertEqual(r.status_code, 400)

    def test_admin_can_validate_pending_company(self):
        ent = make("ent@example.com", role=Role.ENTREPRISE, statut=Statut.EN_ATTENTE)
        r = self.client.patch(f"/api/auth/admin/users/{ent.pk}/", {"statut": "actif"}, format="json",
                              HTTP_AUTHORIZATION=self.token("admin@example.com"))
        self.assertEqual(r.status_code, 200)
        ent.refresh_from_db()
        self.assertEqual(ent.statut, Statut.ACTIF)
