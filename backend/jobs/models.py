from django.conf import settings
from django.db import models


class Offer(models.Model):
    class Contrat(models.TextChoices):
        CDI = "CDI", "CDI"
        CDD = "CDD", "CDD"
        STAGE_ACA = "STAGE_ACA", "Stage académique"
        STAGE_PRO = "STAGE_PRO", "Stage professionnel"
        PREMIER = "PREMIER", "Premier emploi"

    class Statut(models.TextChoices):
        BROUILLON = "brouillon", "Brouillon"
        PUBLIEE = "publiee", "Publiée"
        CLOTUREE = "cloturee", "Clôturée"

    entreprise = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="offers")
    titre = models.CharField(max_length=160)
    contrat = models.CharField(max_length=12, choices=Contrat.choices)
    description = models.TextField(max_length=8000)
    ville = models.CharField(max_length=80, blank=True)
    date_limite = models.DateField(null=True, blank=True)
    statut = models.CharField(max_length=12, choices=Statut.choices, default=Statut.BROUILLON)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]


class Application(models.Model):
    class Coord(models.TextChoices):
        A_EXAMINER = "a_examiner", "À examiner"
        COMPLEMENT = "complement", "Complément demandé"
        VALIDEE = "validee", "Transmise à l'entreprise"
        REFUSEE = "refusee", "Non transmise"

    class Ent(models.TextChoices):
        NOUVELLE = "nouvelle", "Nouvelle"
        EXAMEN = "examen", "En examen"
        ENTRETIEN = "entretien", "Entretien"
        RETENUE = "retenue", "Retenu par l'entreprise"
        NON_RETENUE = "non_retenue", "Non retenue"

    offer = models.ForeignKey(Offer, on_delete=models.CASCADE, related_name="applications")
    student = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="applications")
    letter = models.TextField(max_length=6000)
    coord_status = models.CharField(max_length=12, choices=Coord.choices, default=Coord.A_EXAMINER)
    coord_motif = models.CharField(max_length=500, blank=True)
    ent_status = models.CharField(max_length=12, choices=Ent.choices, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]
        constraints = [models.UniqueConstraint(fields=["offer", "student"], name="unique_application")]
