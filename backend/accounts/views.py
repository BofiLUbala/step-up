from datetime import timedelta

from django.conf import settings
from django.contrib.auth.hashers import make_password
from django.db.models import Q
from django.utils import timezone
from rest_framework import generics, mixins, permissions, status, viewsets
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle
from rest_framework.views import APIView
from rest_framework_simplejwt.exceptions import TokenError
from rest_framework_simplejwt.tokens import RefreshToken

from .models import AuditLog, Statut, User, audit
from .permissions import IsActive, IsSuperAdmin
from .serializers import (AdminUserSerializer, ChangePasswordSerializer, LoginSerializer, RegisterSerializer,
                          UserSerializer)

# Haché factice : on vérifie toujours un mot de passe, même pour un e-mail inconnu,
# afin que le temps de réponse ne révèle pas l'existence du compte.
_DUMMY_HASH = make_password("stepup-dummy-password-0")
GENERIC_ERROR = "E-mail ou mot de passe incorrect."


def _set_refresh_cookie(resp, token):
    c = settings.REFRESH_COOKIE
    resp.set_cookie(c["key"], token, max_age=int(settings.SIMPLE_JWT["REFRESH_TOKEN_LIFETIME"].total_seconds()),
                    path=c["path"], httponly=c["httponly"], secure=c["secure"], samesite=c["samesite"])


def _tokens_response(user, http_status=status.HTTP_200_OK):
    """Jeton d'accès dans le corps (gardé en mémoire côté client), jeton de rafraîchissement en cookie HttpOnly."""
    refresh = RefreshToken.for_user(user)
    refresh["role"] = user.role
    access = refresh.access_token
    access["role"] = user.role
    resp = Response({"access": str(access), "user": UserSerializer(user).data}, status=http_status)
    _set_refresh_cookie(resp, str(refresh))
    return resp


class RegisterView(generics.CreateAPIView):
    serializer_class = RegisterSerializer
    permission_classes = [permissions.AllowAny]
    authentication_classes = []
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "register"

    def create(self, request, *args, **kwargs):
        ser = self.get_serializer(data=request.data)
        ser.is_valid(raise_exception=True)
        user = ser.save()
        audit(request, "Inscription", user, user.get_role_display(), actor=user)
        if user.statut != Statut.ACTIF:
            return Response({"pending": True, "user": UserSerializer(user).data}, status=status.HTTP_201_CREATED)
        return _tokens_response(user, status.HTTP_201_CREATED)


class LoginView(APIView):
    permission_classes = [permissions.AllowAny]
    authentication_classes = []
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "login"

    def post(self, request):
        ser = LoginSerializer(data=request.data)
        ser.is_valid(raise_exception=True)
        email = ser.validated_data["email"].strip().lower()
        password = ser.validated_data["password"]
        user = User.objects.filter(email__iexact=email).first()
        if user is None:
            User(password=_DUMMY_HASH).check_password(password)  # même coût qu'un compte réel
            return Response({"detail": GENERIC_ERROR}, status=status.HTTP_401_UNAUTHORIZED)
        if user.is_locked:
            wait = int((user.locked_until - timezone.now()).total_seconds()) + 1
            return Response({"detail": f"Trop de tentatives. Réessayez dans {wait} s."},
                            status=status.HTTP_429_TOO_MANY_REQUESTS)
        if not user.check_password(password):
            user.failed_logins += 1
            if user.failed_logins >= settings.LOGIN_MAX_FAILURES:
                user.locked_until = timezone.now() + timedelta(minutes=settings.LOGIN_LOCK_MINUTES)
                user.failed_logins = 0
                audit(request, "Compte verrouillé (échecs de connexion)", user)
            user.save(update_fields=["failed_logins", "locked_until"])
            return Response({"detail": GENERIC_ERROR}, status=status.HTTP_401_UNAUTHORIZED)
        if user.statut == Statut.SUSPENDU:
            return Response({"detail": "Ce compte est suspendu. Contactez la Coordination STEP-Up."},
                            status=status.HTTP_403_FORBIDDEN)
        if user.statut == Statut.EN_ATTENTE:
            return Response({"detail": "Votre compte est en attente de validation par le Super administrateur STEP-Up."},
                            status=status.HTTP_403_FORBIDDEN)
        user.failed_logins = 0
        user.locked_until = None
        user.last_login = timezone.now()
        user.save(update_fields=["failed_logins", "locked_until", "last_login"])
        audit(request, "Connexion", user, actor=user)
        return _tokens_response(user)


class RefreshView(APIView):
    """Nouveau jeton d'accès à partir du cookie HttpOnly (rotation + liste noire de l'ancien)."""
    permission_classes = [permissions.AllowAny]
    authentication_classes = []

    def post(self, request):
        raw = request.COOKIES.get(settings.REFRESH_COOKIE["key"])
        if not raw:
            return Response({"detail": "Session expirée."}, status=status.HTTP_401_UNAUTHORIZED)
        try:
            old = RefreshToken(raw)
            user = User.objects.get(pk=old["user_id"])
            if user.statut != Statut.ACTIF:
                raise TokenError("inactive")
            old.blacklist()
        except (TokenError, User.DoesNotExist, KeyError):
            resp = Response({"detail": "Session expirée."}, status=status.HTTP_401_UNAUTHORIZED)
            resp.delete_cookie(settings.REFRESH_COOKIE["key"], path=settings.REFRESH_COOKIE["path"])
            return resp
        return _tokens_response(user)


class LogoutView(APIView):
    permission_classes = [permissions.AllowAny]
    authentication_classes = []

    def post(self, request):
        raw = request.COOKIES.get(settings.REFRESH_COOKIE["key"])
        if raw:
            try:
                RefreshToken(raw).blacklist()
            except TokenError:
                pass
        resp = Response(status=status.HTTP_204_NO_CONTENT)
        resp.delete_cookie(settings.REFRESH_COOKIE["key"], path=settings.REFRESH_COOKIE["path"])
        return resp


class MeView(generics.RetrieveUpdateAPIView):
    serializer_class = UserSerializer
    permission_classes = [IsActive]
    http_method_names = ["get", "patch", "head", "options"]

    def get_object(self):
        return self.request.user


class ChangePasswordView(APIView):
    permission_classes = [IsActive]

    def post(self, request):
        ser = ChangePasswordSerializer(data=request.data, context={"request": request})
        ser.is_valid(raise_exception=True)
        request.user.set_password(ser.validated_data["new_password"])
        request.user.save(update_fields=["password"])
        audit(request, "Mot de passe modifié", request.user)
        return Response({"detail": "Mot de passe modifié."})


class AdminUserViewSet(mixins.ListModelMixin, mixins.RetrieveModelMixin, mixins.UpdateModelMixin,
                       viewsets.GenericViewSet):
    serializer_class = AdminUserSerializer
    permission_classes = [IsSuperAdmin]
    http_method_names = ["get", "patch", "head", "options"]

    def get_queryset(self):
        qs = User.objects.all()
        p = self.request.query_params
        if p.get("role"):
            qs = qs.filter(role=p["role"])
        if p.get("statut"):
            qs = qs.filter(statut=p["statut"])
        if p.get("q"):
            q = p["q"]
            qs = qs.filter(Q(email__icontains=q) | Q(first_name__icontains=q) | Q(last_name__icontains=q)
                           | Q(organisation__icontains=q) | Q(su_id__icontains=q))
        return qs

    def perform_update(self, serializer):
        before = {k: getattr(serializer.instance, k) for k in ("role", "statut")}
        user = serializer.save()
        changes = [f"{k}: {before[k]} -> {getattr(user, k)}" for k in before if before[k] != getattr(user, k)]
        audit(self.request, "Compte modifié", user, ", ".join(changes))


class AuditLogView(APIView):
    permission_classes = [IsSuperAdmin]

    def get(self, request):
        rows = AuditLog.objects.select_related("actor")[:200]
        return Response([{"at": a.at, "actor": str(a.actor) if a.actor else "Système", "action": a.action,
                          "target": a.target, "detail": a.detail} for a in rows])
