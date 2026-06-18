from rest_framework import serializers

from .models import Permission, Role


class PermissionSerializer(serializers.ModelSerializer):
    class Meta:
        model = Permission
        fields = ('id', 'codename', 'name', 'module')


class RoleSerializer(serializers.ModelSerializer):
    permission_codenames = serializers.SerializerMethodField()

    class Meta:
        model = Role
        fields = ('id', 'slug', 'name', 'description', 'permission_codenames')

    def get_permission_codenames(self, obj):
        return list(obj.role_permissions.values_list('permission__codename', flat=True))
