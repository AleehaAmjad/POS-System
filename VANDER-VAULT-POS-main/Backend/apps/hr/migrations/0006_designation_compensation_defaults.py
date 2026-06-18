from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('hr', '0005_hr_report_record'),
    ]

    operations = [
        migrations.AddField(
            model_name='designation',
            name='compensation_defaults',
            field=models.JSONField(
                blank=True,
                default=dict,
                help_text='Default salary package for this designation (used before employee assignment).',
            ),
        ),
    ]
