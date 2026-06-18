from django.db import migrations


def forwards(apps, schema_editor):
    from apps.rbac.services import bootstrap_store_roles, ensure_permissions
    from apps.users.models import Store

    ensure_permissions()
    for store in Store.objects.all():
        bootstrap_store_roles(store)


class Migration(migrations.Migration):

    dependencies = [
        ('rbac', '0003_refresh_permissions_payroll'),
    ]

    operations = [
        migrations.RunPython(forwards, migrations.RunPython.noop),
    ]
