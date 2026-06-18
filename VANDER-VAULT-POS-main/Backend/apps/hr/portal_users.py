"""Create and link store login users for HR employee portal access."""

from django.apps import apps
from django.db import transaction
from rest_framework import serializers

from apps.rbac.services import bootstrap_store_roles
from apps.users.models import User

PORTAL_ROLE_EMPLOYEE = 'employee'
PORTAL_ROLE_CASHIER = 'cashier'


def infer_portal_role(*, department=None, designation=None, explicit: str | None = None) -> str:
    """Resolve portal login role from HR request or department defaults."""
    if explicit in (PORTAL_ROLE_EMPLOYEE, PORTAL_ROLE_CASHIER):
        return explicit
    if department is not None:
        dept_role = getattr(department, 'default_portal_role', '') or ''
        if dept_role in (PORTAL_ROLE_EMPLOYEE, PORTAL_ROLE_CASHIER):
            return dept_role
        if 'cashier' in (getattr(department, 'name', '') or '').lower():
            return PORTAL_ROLE_CASHIER
    if designation is not None and 'cashier' in (getattr(designation, 'title', '') or '').lower():
        return PORTAL_ROLE_CASHIER
    return PORTAL_ROLE_EMPLOYEE


def _apply_portal_role(user: User, portal_role: str, store) -> None:
    bootstrap_store_roles(store)
    Role = apps.get_model('rbac', 'Role')
    slug = PORTAL_ROLE_CASHIER if portal_role == PORTAL_ROLE_CASHIER else PORTAL_ROLE_EMPLOYEE
    db_role = User.ROLE_CASHIER if portal_role == PORTAL_ROLE_CASHIER else User.ROLE_EMPLOYEE
    user.role = db_role
    pr = Role.objects.filter(store=store, slug=slug).first()
    if pr:
        user.primary_role = pr
    user.save(update_fields=['role', 'primary_role'])


def ensure_employee_portal_user(
    employee,
    *,
    password: str,
    username: str | None = None,
    portal_role: str | None = None,
) -> User:
    """
    Create a User linked to the Employee record for self-service (and optionally POS).
    Idempotent if employee.user is already set; updates role when portal_role changes.
    """
    resolved_role = infer_portal_role(
        department=getattr(employee, 'org_department', None),
        designation=getattr(employee, 'org_designation', None),
        explicit=portal_role,
    )

    if employee.user_id:
        user = employee.user
        _apply_portal_role(user, resolved_role, employee.store)
        pwd = (password or '').strip()
        if len(pwd) >= 6:
            user.set_password(pwd)
            user.save(update_fields=['password'])
        return user

    store = employee.store
    bootstrap_store_roles(store)

    login_username = (username or '').strip() or (employee.email or '').strip()
    if not login_username:
        login_username = f"emp_{employee.emp_code}".strip('_') if employee.emp_code else ''
    if not login_username:
        raise serializers.ValidationError(
            {'portal_username': 'Provide an email, portal username, or employee ID for login.'}
        )
    if User.objects.filter(username=login_username).exists():
        raise serializers.ValidationError({'portal_username': 'This login username is already taken.'})

    pwd = (password or '').strip()
    if len(pwd) < 6:
        raise serializers.ValidationError({'portal_password': 'Password must be at least 6 characters.'})

    name_parts = (employee.name or '').split(None, 1)
    email = (employee.email or '').strip() or f'{login_username}@employee.local'
    db_role = User.ROLE_CASHIER if resolved_role == PORTAL_ROLE_CASHIER else User.ROLE_EMPLOYEE

    with transaction.atomic():
        user = User.objects.create_user(
            username=login_username,
            email=email,
            password=pwd,
            first_name=name_parts[0] if name_parts else '',
            last_name=name_parts[1] if len(name_parts) > 1 else '',
            store=store,
            role=db_role,
        )
        _apply_portal_role(user, resolved_role, store)
        employee.user = user
        employee.save(update_fields=['user'])
    return user
