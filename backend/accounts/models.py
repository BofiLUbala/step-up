from django.contrib.auth.models import AbstractUser, BaseUserManager
from django.db import models
from django.utils import timezone


class Role(models.TextChoices):
    ETUDIANT = "etudiant", "Étudiant"
    ENTREPRISE = "entreprise", "Entreprise"
    UNIVERSITE = "universite", "Université / Institut"
    COORDINATION = "coordination", "Coordination"
    SUPERADMIN = "superadmin", "Super administrateur"


class Statut(models.TextChoices):
    ACTIF = "actif", "Actif"
    EN_ATTENTE = "en_attente", "En attente"
    SUSPENDU = "suspendu", "Suspendu"


# Rôles qu'un visiteur peut choisir lui-même à l'inscription (jamais coordination ni admin)
SELF_SERVICE_ROLES = (Role.ETUDIANT, Role.ENTREPRISE)


class UserManager(BaseUserManager):
    use_in_migrations = True

    def create_user(self, email, password=None, **extra):
        if not email:
            raise ValueError("Adresse e-mail obligatoire.")
        user = self.model(email=self.normalize_email(email).lower(), **extra)
        user.set_password(password)
        user.save(using=self._db)
        return user

    def create_superuser(self, email, password=None, **extra):
        extra.update(is_staff=True, is_superuser=True, role=Role.SUPERADMIN, statut=Statut.ACTIF)
        return self.create_user(email, password, **extra)


class User(AbstractUser):
    """Compte STEP-Up : identifiant = e-mail, rôle métier et statut de validation."""
    username = None
    email = models.EmailField("e-mail", unique=True)
    role = models.CharField(max_length=20, choices=Role.choices, default=Role.ETUDIANT)
    statut = models.CharField(max_length=20, choices=Statut.choices, default=Statut.ACTIF)
    organisation = models.CharField(max_length=160, blank=True)
    telephone = models.CharField(max_length=32, blank=True)
    pays = models.CharField(max_length=2, blank=True)
    ville = models.CharField(max_length=80, blank=True)
    universite = models.CharField(max_length=160, blank=True)
    su_id = models.CharField("identifiant STEP-Up", max_length=20, blank=True)
    failed_logins = models.PositiveSmallIntegerField(default=0)
    locked_until = models.DateTimeField(null=True, blank=True)

    USERNAME_FIELD = "email"
    REQUIRED_FIELDS = []
    objects = UserManager()

    class Meta:
        ordering = ["-date_joined"]

    def __str__(self):
        if self.role in (Role.ENTREPRISE, Role.UNIVERSITE) and self.organisation:
            return self.organisation
        return self.get_full_name() or self.email

    @property
    def is_locked(self):
        return bool(self.locked_until and self.locked_until > timezone.now())


class AuditLog(models.Model):
    at = models.DateTimeField(auto_now_add=True)
    actor = models.ForeignKey(User, null=True, blank=True, on_delete=models.SET_NULL, related_name="+")
    action = models.CharField(max_length=120)
    target = models.CharField(max_length=200, blank=True)
    detail = models.CharField(max_length=400, blank=True)
    ip = models.GenericIPAddressField(null=True, blank=True)

    class Meta:
        ordering = ["-at"]


def audit(request, action, target="", detail="", actor=None):
    if actor is None and getattr(request, "user", None) is not None and request.user.is_authenticated:
        actor = request.user
    AuditLog.objects.create(actor=actor, action=action, target=str(target)[:200], detail=str(detail)[:400],
                            ip=request.META.get("REMOTE_ADDR"))
