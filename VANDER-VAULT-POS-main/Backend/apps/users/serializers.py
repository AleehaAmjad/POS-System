from django.apps import apps
from django.db import transaction
from rest_framework import serializers

from apps.hr.models import Employee
from apps.rbac.services import bootstrap_store_roles

from .email_utils import normalize_email
from .models import User, Store

FRONTEND_ROLE_MAP = {
    User.ROLE_OWNER: 'super_admin',
    User.ROLE_SUPER_ADMIN: 'super_admin',
    User.ROLE_MANAGER: 'admin',
    User.ROLE_ADMIN: 'admin',
    User.ROLE_EMPLOYEE: 'employee',
    User.ROLE_CASHIER: 'cashier',
    User.ROLE_INVENTORY_OFFICER: 'inventory_officer',
    User.ROLE_MANUFACTURING_MANAGER: 'manufacturing_manager',
    User.ROLE_HR_MANAGER: 'hr',
    User.ROLE_TAX_HANDLER: 'tax',
}


def display_role(user: User) -> str:
    return FRONTEND_ROLE_MAP.get(user.role, user.role)


class UserSerializer(serializers.ModelSerializer):
    store_public_id = serializers.SerializerMethodField()
    store_name = serializers.CharField(source='store.name', read_only=True)
    role = serializers.SerializerMethodField()
    primary_role_slug = serializers.CharField(source='primary_role.slug', read_only=True, allow_null=True)

    class Meta:
        model = User
        fields = (
            'id',
            'username',
            'email',
            'role',
            'primary_role',
            'primary_role_slug',
            'phone',
            'profile_image',
            'first_name',
            'last_name',
            'store_public_id',
            'store_name',
            'last_login',
            'date_joined',
            'is_active',
        )
        read_only_fields = (
            'role',
            'last_login',
            'date_joined',
            'store_public_id',
            'store_name',
            'primary_role',
            'primary_role_slug',
            'is_active',
        )

    def get_store_public_id(self, obj):
        return str(obj.store.public_id)

    def get_role(self, obj):
        return display_role(obj)


class RegisterSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True)

    class Meta:
        model = User
        fields = ('username', 'password', 'email', 'first_name', 'last_name')

    def validate_email(self, value):
        return normalize_email(value)

    def validate(self, attrs):
        email = attrs.get('email')
        if email:
            attrs['username'] = (attrs.get('username') or email).strip().lower()
        return attrs

    @transaction.atomic
    def create(self, validated_data):
        label = (validated_data.get('first_name') or validated_data['username']).strip()
        store = Store.objects.create(
            name=f"{label}'s Store",
            legal_name='',
        )
        bootstrap_store_roles(store)
        # Public self-registration: new store owner (existing safe default)
        role_db = User.ROLE_OWNER

        user = User.objects.create_user(
            username=validated_data['username'],
            email=validated_data.get('email', ''),
            password=validated_data['password'],
            first_name=validated_data.get('first_name', ''),
            last_name=validated_data.get('last_name', ''),
            store=store,
            role=role_db,
        )
        Role = apps.get_model('rbac', 'Role')
        owner_role = Role.objects.filter(store=store, slug='owner').first()
        if owner_role:
            user.primary_role = owner_role
            user.save(update_fields=['primary_role'])
        return user


class StoreEmployeeCreateSerializer(serializers.Serializer):
    """Create a login user tied to the same store as the authenticated owner/manager."""

    email = serializers.EmailField()
    username = serializers.CharField(required=False, allow_blank=True)
    password = serializers.CharField(write_only=True)
    first_name = serializers.CharField()
    last_name = serializers.CharField(required=False, allow_blank=True, default='')
    role = serializers.ChoiceField(
        choices=[
            'cashier',
            'inventory_officer',
            'manufacturing_manager',
            'admin',
            'hr_manager',
            'tax_handler',
            'employee',
        ],
        default='cashier',
    )

    def _map_role(self, frontend_role: str) -> str:
        mapping = {
            'cashier': User.ROLE_CASHIER,
            'admin': User.ROLE_MANAGER,
            'inventory_officer': User.ROLE_INVENTORY_OFFICER,
            'manufacturing_manager': User.ROLE_MANUFACTURING_MANAGER,
            'hr_manager': User.ROLE_HR_MANAGER,
            'tax_handler': User.ROLE_TAX_HANDLER,
            'employee': User.ROLE_EMPLOYEE,
        }
        return mapping.get(frontend_role, User.ROLE_EMPLOYEE)

    @transaction.atomic
    def create(self, validated_data):
        request = self.context['request']
        store = request.user.store
        bootstrap_store_roles(store)
        username = (validated_data.get('username') or '').strip() or validated_data['email']
        if User.objects.filter(username=username).exists():
            raise serializers.ValidationError({'username': 'This login is already taken.'})
        role_db = self._map_role(validated_data['role'])
        user = User.objects.create_user(
            username=username,
            email=validated_data['email'],
            password=validated_data['password'],
            first_name=validated_data['first_name'],
            last_name=validated_data.get('last_name', ''),
            store=store,
            role=role_db,
        )
        display = display_role(user)
        Employee.objects.create(
            store=store,
            user=user,
            name=f'{user.first_name} {user.last_name}'.strip() or user.username,
            email=user.email or '',
            role_label=display,
            department='',
            status='active',
        )
        slug_map = {
            'cashier': 'cashier',
            'admin': 'manager',
            'inventory_officer': 'inventory_manager',
            'manufacturing_manager': 'production_manager',
            'hr_manager': 'hr',
            'tax_handler': 'accountant',
            'employee': 'employee',
        }
        Role = apps.get_model('rbac', 'Role')
        rslug = slug_map.get(validated_data['role'], 'cashier')
        pr = Role.objects.filter(store=store, slug=rslug).first()
        if pr:
            user.primary_role = pr
            user.save(update_fields=['primary_role'])
        return user


ROLE_API_ALIASES = {
    'hr': 'hr_manager',
    'tax': 'tax_handler',
}


class StoreUserPatchSerializer(serializers.ModelSerializer):
    """Update display role and/or RBAC primary role for a store user."""

    new_role = serializers.ChoiceField(
        choices=[
            'cashier',
            'inventory_officer',
            'manufacturing_manager',
            'admin',
            'hr_manager',
            'hr',
            'tax_handler',
            'tax',
            'employee',
        ],
        required=False,
        write_only=True,
    )

    class Meta:
        model = User
        fields = ('primary_role', 'new_role')

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        request = self.context['request']
        Role = apps.get_model('rbac', 'Role')
        self.fields['primary_role'] = serializers.PrimaryKeyRelatedField(
            queryset=Role.objects.filter(store=request.user.store),
            allow_null=True,
            required=False,
        )

    def validate_new_role(self, value):
        return ROLE_API_ALIASES.get(value, value)

    def update(self, instance, validated_data):
        new_role_label = validated_data.pop('new_role', None)
        if new_role_label:
            role_db_map = {
                'cashier': User.ROLE_CASHIER,
                'admin': User.ROLE_MANAGER,
                'inventory_officer': User.ROLE_INVENTORY_OFFICER,
                'manufacturing_manager': User.ROLE_MANUFACTURING_MANAGER,
                'hr_manager': User.ROLE_HR_MANAGER,
                'tax_handler': User.ROLE_TAX_HANDLER,
                'employee': User.ROLE_EMPLOYEE,
            }
            rbac_slug_map = {
                'cashier': 'cashier',
                'admin': 'manager',
                'inventory_officer': 'inventory_manager',
                'manufacturing_manager': 'production_manager',
                'hr_manager': 'hr',
                'tax_handler': 'accountant',
                'employee': 'employee',
            }
            instance.role = role_db_map.get(new_role_label, instance.role)
            if 'primary_role' not in validated_data:
                Role = apps.get_model('rbac', 'Role')
                rslug = rbac_slug_map.get(new_role_label)
                if rslug:
                    pr = Role.objects.filter(store=instance.store, slug=rslug).first()
                    if pr:
                        instance.primary_role = pr
        if 'primary_role' in validated_data:
            instance.primary_role = validated_data['primary_role']
        instance.save(update_fields=['role', 'primary_role'])
        return instance


class UserDirectPermissionsSerializer(serializers.Serializer):
    """Replace direct user permission grants (codenames)."""

    codenames = serializers.ListField(child=serializers.CharField(max_length=80), allow_empty=True)

    @transaction.atomic
    def apply(self, target_user):
        Permission = apps.get_model('rbac', 'Permission')
        UserPermission = apps.get_model('rbac', 'UserPermission')
        UserPermission.objects.filter(user=target_user).delete()
        perms = Permission.objects.filter(codename__in=self.validated_data['codenames'])
        for p in perms:
            UserPermission.objects.create(user=target_user, permission=p)
