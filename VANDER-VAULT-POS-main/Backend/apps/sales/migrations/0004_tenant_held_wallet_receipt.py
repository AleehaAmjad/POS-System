import uuid

import django.db.models.deletion
from django.conf import settings
from django.db import migrations, models


def copy_store_from_owner_sales(apps, schema_editor):
    Sale = apps.get_model('sales', 'Sale')
    HeldOrder = apps.get_model('sales', 'HeldOrder')
    User = apps.get_model(settings.AUTH_USER_MODEL)
    for sale in Sale.objects.all():
        if sale.store_id or not sale.owner_id:
            continue
        owner = User.objects.filter(pk=sale.owner_id).first()
        if owner and owner.store_id:
            sale.store_id = owner.store_id
            sale.save(update_fields=['store_id'])
    for ho in HeldOrder.objects.all():
        if ho.store_id or not ho.owner_id:
            continue
        owner = User.objects.filter(pk=ho.owner_id).first()
        if owner and owner.store_id:
            ho.store_id = owner.store_id
            ho.save(update_fields=['store_id'])


def assign_unique_transaction_ids(apps, schema_editor):
    Sale = apps.get_model('sales', 'Sale')
    for sale in Sale.objects.all():
        if not sale.transaction_public_id:
            sale.transaction_public_id = uuid.uuid4()
            sale.save(update_fields=['transaction_public_id'])


class Migration(migrations.Migration):

    dependencies = [
        migrations.swappable_dependency(settings.AUTH_USER_MODEL),
        ('sales', '0003_sale_subtotal_amount_sale_tax_amount'),
        ('users', '0002_store_multitenant'),
    ]

    operations = [
        migrations.AddField(
            model_name='sale',
            name='store',
            field=models.ForeignKey(
                null=True,
                on_delete=django.db.models.deletion.CASCADE,
                to='users.store',
            ),
        ),
        migrations.AddField(
            model_name='heldorder',
            name='store',
            field=models.ForeignKey(
                null=True,
                on_delete=django.db.models.deletion.CASCADE,
                to='users.store',
            ),
        ),
        migrations.AddField(
            model_name='sale',
            name='transaction_public_id',
            field=models.UUIDField(db_index=True, editable=False, null=True, blank=True),
        ),
        migrations.RunPython(copy_store_from_owner_sales, migrations.RunPython.noop),
        migrations.RunPython(assign_unique_transaction_ids, migrations.RunPython.noop),
        migrations.RemoveField(model_name='sale', name='owner'),
        migrations.RemoveField(model_name='heldorder', name='owner'),
        migrations.AlterField(
            model_name='sale',
            name='store',
            field=models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, to='users.store'),
        ),
        migrations.AlterField(
            model_name='heldorder',
            name='store',
            field=models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, to='users.store'),
        ),
        migrations.AlterField(
            model_name='sale',
            name='payment_method',
            field=models.CharField(
                choices=[
                    ('Cash', 'Cash'),
                    ('Card', 'Card'),
                    ('Mobile Pay', 'Mobile Pay'),
                    ('Wallet', 'Wallet'),
                ],
                default='Cash',
                max_length=20,
            ),
        ),
        migrations.AddField(
            model_name='heldorder',
            name='status',
            field=models.CharField(
                choices=[('HELD', 'Held'), ('CANCELLED', 'Cancelled')],
                default='HELD',
                max_length=20,
            ),
        ),
        migrations.AlterField(
            model_name='sale',
            name='transaction_public_id',
            field=models.UUIDField(
                db_index=True,
                default=uuid.uuid4,
                editable=False,
                unique=True,
            ),
        ),
    ]
