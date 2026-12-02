from django.utils import timezone
from rest_framework import mixins, permissions, status, viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import PermissionDenied
from rest_framework.response import Response

from accounts.models import Role, audit
from accounts.permissions import IsActive, IsCoordination, IsEntreprise, IsEtudiant

from .models import Application, Offer
from .serializers import ApplicationSerializer, EntStatusSerializer, OfferSerializer, ReviewSerializer


class OfferViewSet(viewsets.ModelViewSet):
    """Lecture publique des offres publiées ; une entreprise ne gère que ses propres offres."""
    serializer_class = OfferSerializer

    def get_permissions(self):
        if self.action in ("list", "retrieve"):
            return [permissions.AllowAny()]
        return [IsEntreprise()]

    def get_queryset(self):
        u = self.request.user
        mine = u.is_authenticated and u.role == Role.ENTREPRISE and self.request.query_params.get("mine")
        if self.action in ("list", "retrieve") and not mine:
            today = timezone.localdate()
            qs = Offer.objects.filter(statut=Offer.Statut.PUBLIEE).exclude(date_limite__lt=today)
            contrat = self.request.query_params.get("contrat")
            return qs.filter(contrat=contrat) if contrat else qs
        return Offer.objects.filter(entreprise=u)

    def perform_create(self, serializer):
        offer = serializer.save(entreprise=self.request.user)
        audit(self.request, "Offre créée", offer.titre)


class ApplicationViewSet(mixins.CreateModelMixin, mixins.ListModelMixin, mixins.RetrieveModelMixin,
                         viewsets.GenericViewSet):
    serializer_class = ApplicationSerializer
    permission_classes = [IsActive]

    def get_queryset(self):
        u = self.request.user
        qs = Application.objects.select_related("offer", "student")
        if u.role == Role.ETUDIANT:
            return qs.filter(student=u)
        if u.role in (Role.COORDINATION, Role.SUPERADMIN):
            return qs
        if u.role == Role.ENTREPRISE:
            # L'entreprise ne voit que les dossiers transmis par la Coordination, sur ses offres.
            return qs.filter(offer__entreprise=u, coord_status=Application.Coord.VALIDEE)
        return qs.none()

    def create(self, request, *args, **kwargs):
        if not IsEtudiant().has_permission(request, self):
            raise PermissionDenied("Seuls les comptes étudiants peuvent postuler.")
        return super().create(request, *args, **kwargs)

    def perform_create(self, serializer):
        app = serializer.save(student=self.request.user)
        audit(self.request, "Candidature envoyée", app.offer.titre)

    @action(detail=True, methods=["post"], permission_classes=[IsCoordination])
    def review(self, request, pk=None):
        app = self.get_object()
        if app.coord_status == Application.Coord.VALIDEE:
            return Response({"detail": "Déjà transmise à l'entreprise."}, status=status.HTTP_409_CONFLICT)
        ser = ReviewSerializer(data=request.data)
        ser.is_valid(raise_exception=True)
        app.coord_status = ser.validated_data["decision"]
        app.coord_motif = ser.validated_data.get("motif", "")
        if app.coord_status == Application.Coord.VALIDEE:
            app.ent_status = Application.Ent.NOUVELLE
        app.save()
        audit(request, "Candidature examinée", app.pk, app.coord_status)
        return Response(ApplicationSerializer(app, context={"request": request}).data)

    @action(detail=True, methods=["post"], url_path="status", permission_classes=[IsEntreprise])
    def set_status(self, request, pk=None):
        app = self.get_object()  # queryset filtré : uniquement ses offres et les dossiers transmis
        ser = EntStatusSerializer(data=request.data)
        ser.is_valid(raise_exception=True)
        app.ent_status = ser.validated_data["status"]
        app.save(update_fields=["ent_status", "updated_at"])
        audit(request, "Statut entreprise", app.pk, app.ent_status)
        return Response(ApplicationSerializer(app, context={"request": request}).data)
