from django.conf import settings
from django.db import models


class Permission(models.Model):
    """Global permission catalog (not tenant-scoped)."""

    codename = models.SlugField(max_length=80, unique=True)
    name = models.CharField(max_length=150)
    module = models.CharField(max_length=80, blank=True)

    class Meta:
        ordering = ['module', 'codename']

    def __str__(self):
        return self.codename


class Role(models.Model):
    """Tenant-scoped role; bundles permissions."""

    store = models.ForeignKey('users.Store', on_delete=models.CASCADE, related_name='rbac_roles')
    slug = models.SlugField(max_length=40)
    name = models.CharField(max_length=80)
    description = models.CharField(max_length=255, blank=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(fields=['store', 'slug'], name='uniq_role_slug_per_store'),
        ]
        ordering = ['store_id', 'slug']

    def __str__(self):
        return f'{self.store_id}:{self.slug}'


class RolePermission(models.Model):
    role = models.ForeignKey(Role, on_delete=models.CASCADE, related_name='role_permissions')
    permission = models.ForeignKey(Permission, on_delete=models.CASCADE, related_name='role_bindings')

    class Meta:
        constraints = [
            models.UniqueConstraint(fields=['role', 'permission'], name='uniq_role_permission'),
        ]


class UserPermission(models.Model):
    """Extra grants beyond the user's primary role."""

    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='rbac_direct_permissions')
    permission = models.ForeignKey(Permission, on_delete=models.CASCADE, related_name='user_bindings')

    class Meta:
        constraints = [
            models.UniqueConstraint(fields=['user', 'permission'], name='uniq_user_permission'),
        ]
