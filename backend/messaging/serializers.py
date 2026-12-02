from django.contrib.auth import get_user_model
from rest_framework import serializers

from .models import Message

User = get_user_model()


class MessageSerializer(serializers.ModelSerializer):
    sender = serializers.EmailField(source="sender.email", read_only=True)
    to = serializers.ListField(child=serializers.EmailField(), write_only=True, min_length=1, max_length=20)
    recipients = serializers.SlugRelatedField(slug_field="email", many=True, read_only=True)
    read = serializers.SerializerMethodField()

    class Meta:
        model = Message
        fields = ("id", "sender", "to", "recipients", "subject", "body", "created_at", "read")
        read_only_fields = ("id", "sender", "recipients", "created_at", "read")

    def get_read(self, obj):
        return obj.read_by.filter(pk=self.context["request"].user.pk).exists()

    def validate_to(self, emails):
        emails = sorted({e.strip().lower() for e in emails})
        users = list(User.objects.filter(email__in=emails, statut="actif"))
        missing = set(emails) - {u.email for u in users}
        if missing:
            raise serializers.ValidationError(f"Destinataire inconnu : {', '.join(sorted(missing))}")
        return users

    def create(self, data):
        users = data.pop("to")
        msg = Message.objects.create(sender=self.context["request"].user, **data)
        msg.recipients.set(users)
        msg.read_by.add(self.context["request"].user)
        return msg
