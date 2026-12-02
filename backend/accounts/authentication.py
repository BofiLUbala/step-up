from rest_framework import exceptions
from rest_framework_simplejwt.authentication import JWTAuthentication

from .models import Statut


class ActiveJWTAuthentication(JWTAuthentication):
    """JWT + vérification à chaque requête que le compte est toujours actif.

    Un compte suspendu après l'émission du jeton perd l'accès immédiatement,
    sans attendre l'expiration du jeton d'accès.
    """

    def get_user(self, validated_token):
        user = super().get_user(validated_token)
        if user.statut != Statut.ACTIF:
            raise exceptions.AuthenticationFailed("Compte inactif ou suspendu.", code="user_inactive")
        return user
