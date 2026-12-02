from django.contrib import admin
from django.contrib.auth.admin import UserAdmin

from .models import AuditLog, AuthEvent, User, UserSession


@admin.register(User)
class StepUpUserAdmin(UserAdmin):
    ordering = ("-date_joined",)
    list_display = ("email", "first_name", "last_name", "role", "statut", "organisation")
    list_filter = ("role", "statut")
    search_fields = ("email", "first_name", "last_name", "organisation", "su_id")
    fieldsets = (
        (None, {"fields": ("email", "password")}),
        ("Profil", {"fields": ("first_name", "last_name", "role", "statut", "organisation", "telephone", "pays",
                               "ville", "universite", "su_id")}),
        ("Sécurité", {"fields": ("is_active", "is_staff", "is_superuser", "failed_logins", "locked_until")}),
    )
    add_fieldsets = ((None, {"classes": ("wide",), "fields": ("email", "role", "password1", "password2")}),)


@admin.register(AuthEvent)
class AuthEventAdmin(admin.ModelAdmin):
    list_display = ("at", "kind", "email", "reason", "browser", "os", "device", "ip")
    list_filter = ("kind", "device", "browser")
    readonly_fields = [f.name for f in AuthEvent._meta.fields]


@admin.register(UserSession)
class UserSessionAdmin(admin.ModelAdmin):
    list_display = ("user", "started_at", "last_seen", "ended_at", "browser", "os", "device", "ip")
    readonly_fields = [f.name for f in UserSession._meta.fields]


@admin.register(AuditLog)
class AuditLogAdmin(admin.ModelAdmin):
    list_display = ("at", "actor", "action", "target", "ip")
    readonly_fields = [f.name for f in AuditLog._meta.fields]
