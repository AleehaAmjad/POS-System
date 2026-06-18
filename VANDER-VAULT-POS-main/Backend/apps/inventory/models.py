from decimal import Decimal

from django.db import models

from core.mixins import TenantModel


class Category(TenantModel):
    name = models.CharField(max_length=100)
    description = models.TextField(blank=True)

    class Meta:
        verbose_name_plural = 'Categories'

    def __str__(self):
        return self.name


class Product(TenantModel):
    name = models.CharField(max_length=200)
    sku = models.CharField(max_length=100)
    quantity = models.IntegerField(default=0)
    reorder_level = models.IntegerField(default=10)
    price = models.DecimalField(max_digits=12, decimal_places=2)
    gst_rate = models.DecimalField(
        max_digits=5,
        decimal_places=2,
        default=Decimal('18.00'),
        help_text='GST percentage applied on sales (exclusive).',
    )
    sales_tax_rate = models.DecimalField(
        max_digits=5,
        decimal_places=2,
        default=Decimal('0.00'),
        help_text='Additional sales tax percentage (exclusive).',
    )
    unit_cost = models.DecimalField(
        max_digits=12,
        decimal_places=2,
        default=Decimal('0.00'),
        help_text='Cost basis per unit for COGS; if zero, estimated cost uses 60% of sale price at posting.',
    )
    category = models.ForeignKey(
        Category,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='products',
    )
    barcode = models.CharField(max_length=100, blank=True, null=True)
    image = models.ImageField(upload_to='products/', blank=True, null=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(fields=['store', 'sku'], name='uniq_product_store_sku'),
        ]

    def __str__(self):
        return self.name
