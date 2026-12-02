from rest_framework.permissions import BasePermission

from .models import Role, Statut


class HasRole(BasePermission):
    roles: tuple = ()
    message = "Action non autorisée pour votre rôle."

    def has_permission(self, request, view):
        u = request.user
        return bool(u and u.is_authenticated and u.statut == Statut.ACTIF and u.role in self.roles)


class IsActive(HasRole):
    roles = tuple(Role.values)


class IsSuperAdmin(HasRole):
    roles = (Role.SUPERADMIN,)


class IsCoordination(HasRole):
    roles = (Role.COORDINATION, Role.SUPERADMIN)


class IsEntreprise(HasRole):
    roles = (Role.ENTREPRISE,)


class IsEtudiant(HasRole):
    roles = (Role.ETUDIANT,)
