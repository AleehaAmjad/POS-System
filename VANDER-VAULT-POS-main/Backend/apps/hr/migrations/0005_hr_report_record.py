import django.db.models.deletion
from django.conf import settings
from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        migrations.swappable_dependency(settings.AUTH_USER_MODEL),
        ('users', '0001_initial'),
        ('hr', '0004_enterprise_hr_compat'),
    ]

    operations = [
        migrations.CreateModel(
            name='HRReportRecord',
            fields=[
                ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('created_at', models.DateTimeField(auto_now_add=True)),
                ('updated_at', models.DateTimeField(auto_now=True)),
                ('report_type', models.CharField(
                    choices=[
                        ('payroll', 'Payroll'),
                        ('attendance', 'Attendance'),
                        ('leave', 'Leave balances'),
                        ('headcount', 'Headcount'),
                        ('joiners', 'New joiners'),
                        ('taxded', 'Tax deductions'),
                    ],
                    max_length=30,
                )),
                ('title', models.CharField(max_length=200)),
                ('period_month', models.PositiveSmallIntegerField(blank=True, null=True)),
                ('period_year', models.PositiveIntegerField()),
                ('file_format', models.CharField(default='csv', max_length=10)),
                ('content', models.TextField()),
                (
                    'generated_by',
                    models.ForeignKey(
                        blank=True,
                        null=True,
                        on_delete=django.db.models.deletion.SET_NULL,
                        related_name='hr_reports_generated',
                        to=settings.AUTH_USER_MODEL,
                    ),
                ),
                (
                    'store',
                    models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, to='users.store'),
                ),
            ],
            options={
                'ordering': ['-created_at'],
            },
        ),
    ]
