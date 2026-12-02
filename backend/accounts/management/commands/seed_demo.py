import os
from datetime import timedelta

from django.conf import settings
from django.core.management.base import BaseCommand, CommandError
from django.utils import timezone

from accounts.models import Role, Statut, User
from jobs.models import Application, Offer
from messaging.models import Message

# Mêmes comptes que le prototype (js/store.js). Mot de passe : variable STEPUP_DEMO_PASSWORD.
ACCOUNTS = [
    ("admin@stepup.example", "Admin", "STEP-Up", Role.SUPERADMIN, Statut.ACTIF, "STEP-Up Program"),
    ("coordination@stepup.example", "Équipe", "Coordination", Role.COORDINATION, Statut.ACTIF, "The Colibri Student"),
    ("grace.mbuyi@example.com", "Grâce", "Mbuyi", Role.ETUDIANT, Statut.ACTIF, ""),
    ("patrick.kabongo@example.com", "Patrick", "Kabongo", Role.ETUDIANT, Statut.ACTIF, ""),
    ("rh@horizon-finance.example", "Service", "RH", Role.ENTREPRISE, Statut.ACTIF, "Horizon Finance SA"),
    ("jobs@lumen-telecom.example", "Recrutement", "Lumen", Role.ENTREPRISE, Statut.ACTIF, "Lumen Télécom"),
    ("contact@nzela-logistique.example", "Direction", "Nzela", Role.ENTREPRISE, Statut.EN_ATTENTE, "Nzela Logistique"),
    ("stages@unikin.example", "Service des stages", "UNIKIN", Role.UNIVERSITE, Statut.ACTIF, "Université de Kinshasa"),
]


class Command(BaseCommand):
    help = "Crée les comptes et données de démonstration (DEBUG uniquement)."

    def handle(self, *args, **opts):
        if not settings.DEBUG:
            raise CommandError("seed_demo est réservé au mode DEBUG.")
        pw = os.environ.get("STEPUP_DEMO_PASSWORD", "StepUp-027!")
        users = {}
        for email, first, last, role, statut, org in ACCOUNTS:
            u, created = User.objects.get_or_create(email=email, defaults=dict(
                first_name=first, last_name=last, role=role, statut=statut, organisation=org))
            if created:
                u.set_password(pw)
                u.is_staff = role == Role.SUPERADMIN
                u.is_superuser = role == Role.SUPERADMIN
                u.save()
            users[email] = u
        hf, lu = users["rh@horizon-finance.example"], users["jobs@lumen-telecom.example"]
        limit = timezone.localdate() + timedelta(days=30)
        o1, _ = Offer.objects.get_or_create(entreprise=hf, titre="Analyste crédit", defaults=dict(
            contrat="CDI", description="Analyse des dossiers de crédit PME.", ville="Kinshasa", date_limite=limit,
            statut=Offer.Statut.PUBLIEE))
        Offer.objects.get_or_create(entreprise=lu, titre="Technicien réseau junior", defaults=dict(
            contrat="PREMIER", description="Déploiement et maintenance du réseau.", ville="Kinshasa",
            date_limite=limit, statut=Offer.Statut.PUBLIEE))
        Application.objects.get_or_create(offer=o1, student=users["grace.mbuyi@example.com"], defaults=dict(
            letter="Madame, Monsieur, " + "mon parcours en sciences économiques correspond à ce poste. " * 3))
        if not Message.objects.exists():
            m = Message.objects.create(sender=users["coordination@stepup.example"],
                                       subject="Bienvenue sur STEP-Up", body="Bonjour, votre espace est prêt.")
            m.recipients.set([users["grace.mbuyi@example.com"], users["patrick.kabongo@example.com"]])
        self.stdout.write(self.style.SUCCESS(f"{len(users)} comptes de démonstration prêts."))
