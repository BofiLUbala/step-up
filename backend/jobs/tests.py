"""Contrôle d'accès métier : candidatures, offres, messagerie (IDOR), tableau de bord."""
from datetime import timedelta

from django.test import override_settings
from django.utils import timezone

from accounts.models import Role
from accounts.tests import NO_THROTTLE, PW, Base, make
from messaging.models import Message

from .models import Application, Offer

LETTER = "Madame, Monsieur, " + "je suis motivé par ce poste et mon parcours y correspond. " * 3


@override_settings(REST_FRAMEWORK=NO_THROTTLE)
class FlowTests(Base):
    def setUp(self):
        super().setUp()
        self.etu = make("etu@example.com")
        self.etu2 = make("etu2@example.com")
        self.coord = make("coord@example.com", role=Role.COORDINATION)
        self.ent = make("ent@example.com", role=Role.ENTREPRISE)
        self.ent2 = make("ent2@example.com", role=Role.ENTREPRISE)
        self.offer = Offer.objects.create(entreprise=self.ent, titre="Analyste", contrat="CDI", description="x",
                                          statut=Offer.Statut.PUBLIEE,
                                          date_limite=timezone.localdate() + timedelta(days=10))

    def auth(self, email):
        tok = self.client.post("/api/auth/login/", {"email": email, "password": PW}, format="json").data["access"]
        self.client.credentials(HTTP_AUTHORIZATION="Bearer " + tok)

    def apply(self):
        self.auth("etu@example.com")
        return self.client.post("/api/applications/", {"offer": self.offer.pk, "letter": LETTER}, format="json")

    def test_full_pipeline(self):
        r = self.apply()
        self.assertEqual(r.status_code, 201, r.data)
        app_id = r.data["id"]
        self.auth("ent@example.com")  # pas encore transmise
        self.assertEqual(self.client.get(f"/api/applications/{app_id}/").status_code, 404)
        self.auth("coord@example.com")
        self.assertEqual(self.client.post(f"/api/applications/{app_id}/review/", {"decision": "refusee"},
                                          format="json").status_code, 400)  # motif obligatoire
        self.assertEqual(self.client.post(f"/api/applications/{app_id}/review/", {"decision": "validee"},
                                          format="json").status_code, 200)
        self.auth("ent@example.com")
        r = self.client.post(f"/api/applications/{app_id}/status/", {"status": "entretien"}, format="json")
        self.assertEqual(r.status_code, 200)
        self.auth("ent2@example.com")  # autre entreprise : invisible
        self.assertEqual(self.client.post(f"/api/applications/{app_id}/status/", {"status": "retenue"},
                                          format="json").status_code, 404)

    def test_duplicate_and_short_letter(self):
        self.apply()
        r = self.client.post("/api/applications/", {"offer": self.offer.pk, "letter": LETTER}, format="json")
        self.assertEqual(r.status_code, 400)
        r = self.client.post("/api/applications/", {"offer": self.offer.pk, "letter": "court"}, format="json")
        self.assertEqual(r.status_code, 400)

    def test_student_cannot_review_or_see_others(self):
        app_id = self.apply().data["id"]
        self.assertEqual(self.client.post(f"/api/applications/{app_id}/review/", {"decision": "validee"},
                                          format="json").status_code, 403)
        self.auth("etu2@example.com")
        self.assertEqual(self.client.get(f"/api/applications/{app_id}/").status_code, 404)

    def test_company_cannot_edit_other_company_offer(self):
        self.auth("ent2@example.com")
        r = self.client.patch(f"/api/offers/{self.offer.pk}/", {"titre": "pirate"}, format="json")
        self.assertEqual(r.status_code, 404)
        self.auth("etu@example.com")
        r = self.client.post("/api/offers/", {"titre": "x", "contrat": "CDI", "description": "x"}, format="json")
        self.assertEqual(r.status_code, 403)

    def test_public_can_list_published_offers_only(self):
        Offer.objects.create(entreprise=self.ent, titre="Brouillon", contrat="CDD", description="x")
        r = self.client.get("/api/offers/")
        self.assertEqual(r.status_code, 200)
        self.assertEqual([o["titre"] for o in r.data["results"]], ["Analyste"])

    def test_messages_are_private(self):
        m = Message.objects.create(sender=self.coord, subject="Privé", body="secret")
        m.recipients.set([self.etu])
        self.auth("etu2@example.com")
        self.assertEqual(self.client.get(f"/api/messages/{m.pk}/").status_code, 404)
        self.assertEqual(self.client.get("/api/messages/").data["count"], 0)
        self.auth("etu@example.com")
        self.assertEqual(self.client.get(f"/api/messages/{m.pk}/").status_code, 200)
        r = self.client.post("/api/messages/", {"to": ["inconnu@example.com"], "subject": "s", "body": "b"},
                             format="json")
        self.assertEqual(r.status_code, 400)

    def test_dashboard_is_role_scoped(self):
        self.apply()
        r = self.client.get("/api/dashboard/?days=7")
        self.assertEqual(r.status_code, 200)
        self.assertNotIn("users", r.data)
        self.assertEqual(r.data["applications"]["total"], 1)
        self.client.credentials()
        self.assertEqual(self.client.get("/api/dashboard/").status_code, 401)
