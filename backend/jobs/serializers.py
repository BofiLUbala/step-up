from django.utils import timezone
from rest_framework import serializers

from .models import Application, Offer


class OfferSerializer(serializers.ModelSerializer):
    entreprise = serializers.CharField(source="entreprise.__str__", read_only=True)

    class Meta:
        model = Offer
        fields = ("id", "entreprise", "titre", "contrat", "description", "ville", "date_limite", "statut", "created_at")
        read_only_fields = ("id", "entreprise", "created_at")


class ApplicationSerializer(serializers.ModelSerializer):
    offer_titre = serializers.CharField(source="offer.titre", read_only=True)
    student_email = serializers.EmailField(source="student.email", read_only=True)

    class Meta:
        model = Application
        fields = ("id", "offer", "offer_titre", "student_email", "letter", "coord_status", "coord_motif",
                  "ent_status", "created_at", "updated_at")
        read_only_fields = ("id", "offer_titre", "student_email", "coord_status", "coord_motif", "ent_status",
                            "created_at", "updated_at")

    def validate_letter(self, value):
        if len(value.strip()) < 100:
            raise serializers.ValidationError("Votre lettre doit contenir au moins 100 caractères.")
        return value.strip()

    def validate_offer(self, offer):
        today = timezone.localdate()
        if offer.statut != Offer.Statut.PUBLIEE or (offer.date_limite and offer.date_limite < today):
            raise serializers.ValidationError("Cette offre n'est plus disponible.")
        return offer

    def validate(self, attrs):
        user = self.context["request"].user
        if Application.objects.filter(offer=attrs["offer"], student=user).exists():
            raise serializers.ValidationError("Vous avez déjà postulé à cette offre.")
        return attrs


class ReviewSerializer(serializers.Serializer):
    decision = serializers.ChoiceField(choices=["validee", "complement", "refusee"])
    motif = serializers.CharField(required=False, allow_blank=True, max_length=500)

    def validate(self, attrs):
        if attrs["decision"] != "validee" and not attrs.get("motif", "").strip():
            raise serializers.ValidationError({"motif": "Indiquez un motif pour l'étudiant."})
        return attrs


class EntStatusSerializer(serializers.Serializer):
    status = serializers.ChoiceField(choices=Application.Ent.choices)
