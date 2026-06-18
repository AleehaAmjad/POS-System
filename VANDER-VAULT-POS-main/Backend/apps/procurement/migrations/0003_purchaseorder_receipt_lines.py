from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('procurement', '0002_tenant_store'),
    ]

    operations = [
        migrations.AddField(
            model_name='purchaseorder',
            name='receipt_lines',
            field=models.JSONField(blank=True, default=list),
        ),
    ]
