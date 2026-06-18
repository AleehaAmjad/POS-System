import uuid

import django.db.models.deletion
from django.conf import settings
from django.db import migrations, models


def create_stores_for_users(apps, schema_editor):
    Store = apps.get_model('users', 'Store')
    User = apps.get_model('users', 'User')
    for user in User.objects.all():
        if user.store_id:
            continue
        store = Store.objects.create(
            name=f"{user.first_name or user.username}'s Store",
            legal_name='',
        )
        user.store_id = store.id
        user.save(update_fields=['store_id'])


class Migration(migrations.Migration):

    dependencies = [
        ('users', '0001_initial'),
    ]

    operations = [
        migrations.CreateModel(
            name='Store',
            fields=[
                ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('public_id', models.UUIDField(db_index=True, default=uuid.uuid4, editable=False, unique=True)),
                ('name', models.CharField(max_length=200)),
                ('legal_name', models.CharField(blank=True, max_length=255)),
                ('address', models.TextField(blank=True)),
                ('phone', models.CharField(blank=True, max_length=50)),
                ('tax_id', models.CharField(blank=True, max_length=100)),
                ('created_at', models.DateTimeField(auto_now_add=True)),
                ('updated_at', models.DateTimeField(auto_now=True)),
            ],
        ),
        migrations.AddField(
            model_name='user',
            name='store',
            field=models.ForeignKey(
                null=True,
                on_delete=django.db.models.deletion.PROTECT,
                related_name='users',
                to='users.store',
            ),
        ),
        migrations.RunPython(create_stores_for_users, migrations.RunPython.noop),
        migrations.AlterField(
            model_name='user',
            name='store',
            field=models.ForeignKey(
                on_delete=django.db.models.deletion.PROTECT,
                related_name='users',
                to='users.store',
            ),
        ),
        migrations.AlterField(
            model_name='user',
            name='role',
            field=models.CharField(
                choices=[
                    ('owner', 'Owner'),
                    ('super_admin', 'Super Admin'),
                    ('manager', 'Manager'),
                    ('admin', 'Admin'),
                    ('employee', 'Employee'),
                    ('cashier', 'Cashier'),
                    ('inventory_officer', 'Inventory Officer'),
                    ('manufacturing_manager', 'Manufacturing Manager'),
                ],
                default='employee',
                max_length=30,
            ),
        ),
    ]
