from decimal import Decimal

from django.db import models

from core.mixins import TenantModel


class BillOfMaterials(TenantModel):
    STATUS_ACTIVE = 'active'
    STATUS_DRAFT = 'draft'
    STATUS_CHOICES = (
        (STATUS_ACTIVE, 'Active'),
        (STATUS_DRAFT, 'Draft'),
    )

    code = models.CharField(max_length=50)
    product_name = models.CharField(max_length=200)
    components_count = models.PositiveIntegerField(default=0)
    total_cost = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default=STATUS_ACTIVE)

    class Meta:
        verbose_name_plural = 'Bills of materials'
        constraints = [
            models.UniqueConstraint(fields=['store', 'code'], name='uniq_bom_code_per_store'),
        ]

    def __str__(self):
        return f'{self.code} — {self.product_name}'


class BomLine(models.Model):
    bom = models.ForeignKey(BillOfMaterials, on_delete=models.CASCADE, related_name='lines')
    component_name = models.CharField(max_length=200)
    quantity = models.DecimalField(max_digits=12, decimal_places=3, default=Decimal('1.000'))
    unit_cost = models.DecimalField(max_digits=12, decimal_places=2, default=Decimal('0.00'))
    product = models.ForeignKey(
        'inventory.Product',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='bom_lines',
    )

    class Meta:
        ordering = ['id']

    @property
    def line_cost(self) -> Decimal:
        return (self.quantity * self.unit_cost).quantize(Decimal('0.01'))

    def __str__(self):
        return f'{self.component_name} × {self.quantity}'


class ProductionOrder(TenantModel):
    STATUS_PLANNED = 'planned'
    STATUS_IN_PROGRESS = 'in_progress'
    STATUS_COMPLETED = 'completed'
    STATUS_CHOICES = (
        (STATUS_PLANNED, 'Planned'),
        (STATUS_IN_PROGRESS, 'In progress'),
        (STATUS_COMPLETED, 'Completed'),
    )

    code = models.CharField(max_length=50)
    product_name = models.CharField(max_length=200)
    bom = models.ForeignKey(
        BillOfMaterials,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='production_orders',
    )
    quantity = models.PositiveIntegerField(default=0)
    standard_cost_per_unit = models.DecimalField(
        max_digits=12,
        decimal_places=2,
        default=Decimal('0.00'),
        help_text='Standard cost for GL capitalization when order completes.',
    )
    progress_percent = models.PositiveSmallIntegerField(
        default=0,
        help_text='Operational completion percentage (0–100).',
    )
    materials_cost = models.DecimalField(
        max_digits=12,
        decimal_places=2,
        default=Decimal('0.00'),
        help_text='Optional operational materials cost for WIP display.',
    )
    labor_cost = models.DecimalField(
        max_digits=12,
        decimal_places=2,
        default=Decimal('0.00'),
        help_text='Optional operational labor cost for WIP display.',
    )
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default=STATUS_PLANNED)
    start_date = models.DateField(null=True, blank=True)
    expected_date = models.DateField(null=True, blank=True)

    class Meta:
        ordering = ['-created_at']
        constraints = [
            models.UniqueConstraint(fields=['store', 'code'], name='uniq_production_order_code_per_store'),
        ]

    def __str__(self):
        return self.code
