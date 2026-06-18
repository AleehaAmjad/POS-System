from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('hr', '0006_designation_compensation_defaults'),
    ]

    operations = [
        migrations.AddField(
            model_name='department',
            name='default_portal_role',
            field=models.CharField(
                blank=True,
                choices=[('', 'Default (employee portal only)'), ('employee', 'Employee portal'), ('cashier', 'Cashier (POS + employee portal)')],
                default='',
                help_text='Login role for staff in this department when HR creates a portal account.',
                max_length=20,
            ),
        ),
    ]
