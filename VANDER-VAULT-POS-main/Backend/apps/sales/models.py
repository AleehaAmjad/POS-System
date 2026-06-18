import uuid
from django.db import models
from core.mixins import TenantModel
from apps.inventory.models import Product


class Sale(TenantModel):
    STATUS_CHOICES = (
        ('completed', 'Completed'),
        ('pending', 'Pending'),
        ('refunded', 'Refunded'),
    )
    PAYMENT_CHOICES = (
        ('Cash', 'Cash'),
        ('Card', 'Card'),
        ('Mobile Pay', 'Mobile Pay'),
        ('Wallet', 'Wallet'),
    )
    transaction_public_id = models.UUIDField(default=uuid.uuid4, editable=False, unique=True)
    customer_name = models.CharField(max_length=200, default='Walk-in')
    subtotal_amount = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    tax_amount = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    total_amount = models.DecimalField(max_digits=12, decimal_places=2)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='completed')
    payment_method = models.CharField(max_length=20, choices=PAYMENT_CHOICES, default='Cash')

    def __str__(self):
        return f"Sale #{self.id} - {self.customer_name}"


class SaleItem(models.Model):
    sale = models.ForeignKey(Sale, related_name='items', on_delete=models.CASCADE)
    product = models.ForeignKey(Product, on_delete=models.CASCADE)
    quantity = models.IntegerField()
    price_at_sale = models.DecimalField(max_digits=12, decimal_places=2)


class HeldOrder(TenantModel):
    STATUS_CHOICES = (
        ('HELD', 'Held'),
        ('CANCELLED', 'Cancelled'),
    )
    customer_name = models.CharField(max_length=200, default='Walk-in')
    total_amount = models.DecimalField(max_digits=12, decimal_places=2)
    items_json = models.JSONField()
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='HELD')

    def __str__(self):
        return f"Held Order #{self.id}"
