import re

from django.core.exceptions import ValidationError


class AlphanumericPasswordValidator:
    """Au moins une lettre et un chiffre (en plus des 8 caractères minimum)."""

    def validate(self, password, user=None):
        if not re.search(r"[A-Za-z]", password or "") or not re.search(r"\d", password or ""):
            raise ValidationError("Le mot de passe doit contenir au moins une lettre et un chiffre.",
                                  code="password_not_alphanumeric")

    def get_help_text(self):
        return "Au moins 8 caractères, dont une lettre et un chiffre."
