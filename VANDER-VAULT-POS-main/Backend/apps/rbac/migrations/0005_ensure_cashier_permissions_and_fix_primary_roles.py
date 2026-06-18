from django.db import migrations


def forwards(apps, schema_editor):
    from apps.rbac.services import bootstrap_store_roles, ensure_permissions
    from apps.users.models import Store, User
    from apps.rbac.models import Role

    # Make sure all permission codenames exist
    ensure_permissions()

    # Re-run bootstrap for every store — idempotent, only adds missing roles/permissions
    for store in Store.objects.all():
        bootstrap_store_roles(store)

    # Map each legacy User.role to the correct RBAC slug
    slug_for_role = {
        User.ROLE_OWNER: 'owner',
        User.ROLE_SUPER_ADMIN: 'owner',
        User.ROLE_MANAGER: 'manager',
        User.ROLE_ADMIN: 'manager',
        User.ROLE_CASHIER: 'cashier',
        User.ROLE_EMPLOYEE: 'cashier',          # employees get cashier RBAC permissions
        User.ROLE_INVENTORY_OFFICER: 'inventory_manager',
        User.ROLE_MANUFACTURING_MANAGER: 'production_manager',
        User.ROLE_HR_MANAGER: 'hr',
        User.ROLE_TAX_HANDLER: 'accountant',
    }

    # Fix every user that has no primary_role assigned
    for user in User.objects.filter(primary_role__isnull=True).iterator():
        slug = slug_for_role.get(user.role)
        if not slug:
            continue
        role = Role.objects.filter(store_id=user.store_id, slug=slug).first()
        if role:
            user.primary_role = role
            user.save(update_fields=['primary_role'])


class Migration(migrations.Migration):

    dependencies = [
        ('rbac', '0004_cashier_pos_inventory_view'),
    ]

    operations = [
        migrations.RunPython(forwards, migrations.RunPython.noop),
    ]
