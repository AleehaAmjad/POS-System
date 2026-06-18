from django.db import migrations


def forwards(apps, schema_editor):
    from apps.accounting.services import ensure_default_accounts
    from apps.rbac.models import Role
    from apps.rbac.services import bootstrap_store_roles
    from apps.users.models import Store, User

    for store in Store.objects.all():
        bootstrap_store_roles(store)
        ensure_default_accounts(store)

    slug_for_role = {
        User.ROLE_OWNER: 'owner',
        User.ROLE_SUPER_ADMIN: 'owner',
        User.ROLE_MANAGER: 'manager',
        User.ROLE_ADMIN: 'manager',
        User.ROLE_EMPLOYEE: 'cashier',
        User.ROLE_CASHIER: 'cashier',
        User.ROLE_INVENTORY_OFFICER: 'inventory_manager',
        User.ROLE_MANUFACTURING_MANAGER: 'production_manager',
    }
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
        ('rbac', '0001_initial'),
        ('accounting', '0001_initial'),
        ('users', '0004_user_primary_role'),
    ]

    operations = [
        migrations.RunPython(forwards, migrations.RunPython.noop),
    ]
