"""RBAC bootstrap and permission checks."""

from django.apps import apps

PERMISSION_DEFINITIONS = [
    ('users.view', 'View users', 'users'),
    ('users.manage', 'Manage users & permissions', 'users'),
    ('sales.view', 'View sales', 'sales'),
    ('sales.create', 'Create sales / POS', 'sales'),
    ('purchases.view', 'View purchases', 'purchases'),
    ('purchases.manage', 'Manage purchases', 'purchases'),
    ('inventory.view', 'View inventory', 'inventory'),
    ('inventory.manage', 'Manage inventory', 'inventory'),
    ('manufacturing.view', 'View manufacturing', 'manufacturing'),
    ('manufacturing.manage', 'Manage manufacturing', 'manufacturing'),
    ('hr.view', 'View HR', 'hr'),
    ('hr.manage', 'Manage HR', 'hr'),
    ('payroll.view', 'View payroll', 'payroll'),
    ('payroll.manage', 'Manage payroll runs', 'payroll'),
    ('accounting.view', 'View accounting', 'accounting'),
    ('accounting.manage', 'Post & manage journals', 'accounting'),
    ('tax.view', 'View tax', 'tax'),
    ('tax.manage', 'Manage tax', 'tax'),
    ('dashboard.view', 'View dashboard', 'dashboard'),
]


def ensure_permissions():
    Permission = apps.get_model('rbac', 'Permission')
    for codename, name, module in PERMISSION_DEFINITIONS:
        Permission.objects.get_or_create(codename=codename, defaults={'name': name, 'module': module})


def bootstrap_store_roles(store):
    """Create default roles for a new store (idempotent for slugs)."""
    ensure_permissions()
    Role = apps.get_model('rbac', 'Role')
    RolePermission = apps.get_model('rbac', 'RolePermission')
    Permission = apps.get_model('rbac', 'Permission')
    all_perms = list(Permission.objects.all())

    def attach(role, perms):
        for p in perms:
            RolePermission.objects.get_or_create(role=role, permission=p)

    owner, _ = Role.objects.get_or_create(
        store=store,
        slug='owner',
        defaults={'name': 'Owner', 'description': 'Full access'},
    )
    attach(owner, all_perms)

    manager, _ = Role.objects.get_or_create(
        store=store,
        slug='manager',
        defaults={'name': 'Manager', 'description': 'Operations lead'},
    )
    # Same breadth as legacy "elevated" store managers (incl. user administration).
    attach(manager, all_perms)

    for slug, name, codes in [
        ('cashier', 'Cashier', {'sales.view', 'sales.create', 'inventory.view', 'dashboard.view'}),
        ('inventory_manager', 'Inventory Manager', {'inventory.view', 'inventory.manage', 'purchases.view', 'dashboard.view'}),
        ('production_manager', 'Production Manager', {'manufacturing.view', 'manufacturing.manage', 'dashboard.view'}),
        ('hr', 'HR', {'hr.view', 'hr.manage', 'payroll.view', 'payroll.manage', 'dashboard.view'}),
        ('accountant', 'Accountant', {'accounting.view', 'accounting.manage', 'tax.view', 'tax.manage', 'dashboard.view'}),
        ('employee', 'Employee', {'dashboard.view'}),
    ]:
        role, _ = Role.objects.get_or_create(store=store, slug=slug, defaults={'name': name, 'description': ''})
        attach(role, [p for p in all_perms if p.codename in codes])


def user_has_codename(user, codename: str) -> bool:
    from apps.users.models import User

    legacy_role_slug = {
        User.ROLE_MANAGER: 'manager',
        User.ROLE_ADMIN: 'manager',
        User.ROLE_EMPLOYEE: 'employee',
        User.ROLE_CASHIER: 'cashier',
        User.ROLE_INVENTORY_OFFICER: 'inventory_manager',
        User.ROLE_MANUFACTURING_MANAGER: 'production_manager',
        User.ROLE_HR_MANAGER: 'hr',
        User.ROLE_TAX_HANDLER: 'accountant',
    }

    if not getattr(user, 'is_authenticated', False):
        return False
    if getattr(user, 'role', None) in (User.ROLE_OWNER, User.ROLE_SUPER_ADMIN):
        return True
    UserPermission = apps.get_model('rbac', 'UserPermission')
    if UserPermission.objects.filter(user=user, permission__codename=codename).exists():
        return True
    Role = apps.get_model('rbac', 'Role')
    RolePermission = apps.get_model('rbac', 'RolePermission')
    rid = getattr(user, 'primary_role_id', None)
    if rid:
        if RolePermission.objects.filter(role_id=rid, permission__codename=codename).exists():
            return True
    slug = legacy_role_slug.get(getattr(user, 'role', None))
    if slug and getattr(user, 'store_id', None):
        lr = Role.objects.filter(store_id=user.store_id, slug=slug).first()
        if lr and RolePermission.objects.filter(role=lr, permission__codename=codename).exists():
            return True
    return False
