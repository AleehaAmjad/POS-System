import django.db.models.deletion
from django.conf import settings
from django.db import migrations, models


def copy_store_procurement(apps, schema_editor):
    Vendor = apps.get_model('procurement', 'Vendor')
    PurchaseOrder = apps.get_model('procurement', 'PurchaseOrder')
    User = apps.get_model(settings.AUTH_USER_MODEL)
    for v in Vendor.objects.all():
        if v.store_id or not v.owner_id:
            continue
        owner = User.objects.filter(pk=v.owner_id).first()
        if owner and owner.store_id:
            v.store_id = owner.store_id
            v.save(update_fields=['store_id'])
    for po in PurchaseOrder.objects.all():
        if po.store_id or not po.owner_id:
            continue
        owner = User.objects.filter(pk=po.owner_id).first()
        if owner and owner.store_id:
            po.store_id = owner.store_id
            po.save(update_fields=['store_id'])


class Migration(migrations.Migration):

    dependencies = [
        migrations.swappable_dependency(settings.AUTH_USER_MODEL),
        ('procurement', '0001_initial'),
        ('users', '0002_store_multitenant'),
    ]

    operations = [
        migrations.AddField(
            model_name='vendor',
            name='store',
            field=models.ForeignKey(
                null=True,
                on_delete=django.db.models.deletion.CASCADE,
                to='users.store',
            ),
        ),
        migrations.AddField(
            model_name='purchaseorder',
            name='store',
            field=models.ForeignKey(
                null=True,
                on_delete=django.db.models.deletion.CASCADE,
                to='users.store',
            ),
        ),
        migrations.RunPython(copy_store_procurement, migrations.RunPython.noop),
        migrations.RemoveField(model_name='vendor', name='owner'),
        migrations.RemoveField(model_name='purchaseorder', name='owner'),
        migrations.AlterField(
            model_name='vendor',
            name='store',
            field=models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, to='users.store'),
        ),
        migrations.AlterField(
            model_name='purchaseorder',
            name='store',
            field=models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, to='users.store'),
        ),
        migrations.AlterField(
            model_name='purchaseorder',
            name='po_number',
            field=models.CharField(max_length=100),
        ),
        migrations.AddConstraint(
            model_name='purchaseorder',
            constraint=models.UniqueConstraint(fields=('store', 'po_number'), name='uniq_po_number_per_store'),
        ),
    ]
