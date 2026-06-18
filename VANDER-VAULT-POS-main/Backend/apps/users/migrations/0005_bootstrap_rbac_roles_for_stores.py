from django.db import migrations


def bootstrap_all_stores(apps, schema_editor):
    from apps.users.models import Store
    from apps.rbac.services import bootstrap_store_roles

    for store in Store.objects.all():
        bootstrap_store_roles(store)


def noop_reverse(apps, schema_editor):
    pass


class Migration(migrations.Migration):

    dependencies = [
        ('users', '0004_user_primary_role'),
        ('rbac', '0001_initial'),
    ]

    operations = [
        migrations.RunPython(bootstrap_all_stores, noop_reverse),
    ]
