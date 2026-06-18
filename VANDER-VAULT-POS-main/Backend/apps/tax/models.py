"""Tax compliance and product tax configuration (store-scoped)."""

from django.conf import settings
from django.db import models

from core.mixins import TenantModel


class FBRTaxSlab(TenantModel):
    fiscal_year = models.CharField(max_length=10)
    income_from = models.DecimalField(max_digits=14, decimal_places=2)
    income_to = models.DecimalField(max_digits=14, decimal_places=2, null=True, blank=True)
    fixed_tax = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    rate_percent = models.DecimalField(max_digits=5, decimal_places=2, default=0)
    is_active = models.BooleanField(default=True)

    class Meta:
        ordering = ['income_from']
        indexes = [models.Index(fields=['store', 'fiscal_year', 'is_active'])]

    def __str__(self):
        return f'{self.fiscal_year}: {self.income_from}-{self.income_to}'


class TaxConfiguration(TenantModel):
    config_key = models.CharField(max_length=100)
    config_value = models.CharField(max_length=255)
    description = models.TextField(blank=True)
    tax_type = models.CharField(max_length=50, blank=True)
    fiscal_year = models.CharField(max_length=10)
    is_active = models.BooleanField(default=True)
    updated_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='tax_config_updates',
    )

    class Meta:
        unique_together = ('store', 'config_key', 'fiscal_year')

    def __str__(self):
        return f'{self.config_key} ({self.fiscal_year})'


class TaxFiling(TenantModel):
    class Status(models.TextChoices):
        PENDING = 'pending', 'Pending'
        SUBMITTED = 'submitted', 'Submitted'
        ACCEPTED = 'accepted', 'Accepted'

    period_month = models.PositiveIntegerField()
    period_year = models.PositiveIntegerField()
    filing_type = models.CharField(max_length=50)
    total_amount = models.DecimalField(max_digits=14, decimal_places=2, default=0)
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.PENDING)
    filed_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='tax_filings_filed',
    )
    filed_at = models.DateTimeField(null=True, blank=True)
    reference_no = models.CharField(max_length=100, blank=True)

    class Meta:
        ordering = ['-period_year', '-period_month']

    def __str__(self):
        return f'{self.filing_type} {self.period_month}/{self.period_year}'


class TaxAlert(TenantModel):
    class Severity(models.TextChoices):
        HIGH = 'high', 'High'
        MEDIUM = 'medium', 'Medium'
        LOW = 'low', 'Low'

    title = models.CharField(max_length=200)
    message = models.TextField()
    due_date = models.DateField(null=True, blank=True)
    severity = models.CharField(max_length=10, choices=Severity.choices, default=Severity.MEDIUM)
    is_resolved = models.BooleanField(default=False)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return self.title


class TaxAuditLog(TenantModel):
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
    )
    action = models.CharField(max_length=50)
    model_name = models.CharField(max_length=100)
    object_id = models.CharField(max_length=50, blank=True)
    module = models.CharField(max_length=50, blank=True)
    details = models.TextField(blank=True)
    ip_address = models.GenericIPAddressField(null=True, blank=True)

    class Meta:
        ordering = ['-created_at']

class TaxRate(TenantModel):
    code = models.CharField(max_length=50)
    name = models.CharField(max_length=200)
    tax_type = models.CharField(max_length=50, default='percentage')
    application = models.CharField(max_length=50, default='exclusive')
    compound = models.BooleanField(default=False)
    rate_percent = models.DecimalField(max_digits=5, decimal_places=2, default=0)
    fixed_amount = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    currency_code = models.CharField(max_length=3, default='PKR')
    is_active = models.BooleanField(default=True)

    class Meta:
        unique_together = ('store', 'code')
        ordering = ['code']

    def __str__(self):
        return f'{self.name} ({self.rate_percent}%)'
