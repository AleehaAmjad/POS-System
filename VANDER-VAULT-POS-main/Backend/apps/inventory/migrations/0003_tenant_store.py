import django.db.models.deletion
from django.conf import settings
from django.db import migrations, models


def copy_store_from_owner(apps, schema_editor):
    Category = apps.get_model('inventory', 'Category')
    Product = apps.get_model('inventory', 'Product')
    User = apps.get_model(settings.AUTH_USER_MODEL)
    for cat in Category.objects.all():
        if cat.store_id or not cat.owner_id:
            continue
        owner = User.objects.filter(pk=cat.owner_id).first()
        if owner and owner.store_id:
            cat.store_id = owner.store_id
            cat.save(update_fields=['store_id'])
    for prod in Product.objects.all():
        if prod.store_id or not prod.owner_id:
            continue
        owner = User.objects.filter(pk=prod.owner_id).first()
        if owner and owner.store_id:
            prod.store_id = owner.store_id
            prod.save(update_fields=['store_id'])


class Migration(migrations.Migration):

    dependencies = [
        migrations.swappable_dependency(settings.AUTH_USER_MODEL),
        ('inventory', '0002_initial'),
        ('users', '0002_store_multitenant'),
    ]

    operations = [
        migrations.AddField(
            model_name='category',
            name='store',
            field=models.ForeignKey(
                null=True,
                on_delete=django.db.models.deletion.CASCADE,
                to='users.store',
            ),
        ),
        migrations.AddField(
            model_name='product',
            name='store',
            field=models.ForeignKey(
                null=True,
                on_delete=django.db.models.deletion.CASCADE,
                to='users.store',
            ),
        ),
        migrations.RunPython(copy_store_from_owner, migrations.RunPython.noop),
        migrations.RemoveField(model_name='category', name='owner'),
        migrations.RemoveField(model_name='product', name='owner'),
        migrations.AlterField(
            model_name='category',
            name='store',
            field=models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, to='users.store'),
        ),
        migrations.AlterField(
            model_name='product',
            name='store',
            field=models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, to='users.store'),
        ),
        migrations.AlterField(
            model_name='product',
            name='sku',
            field=models.CharField(max_length=100),
        ),
        migrations.AddConstraint(
            model_name='product',
            constraint=models.UniqueConstraint(fields=('store', 'sku'), name='uniq_product_store_sku'),
        ),
    ]
