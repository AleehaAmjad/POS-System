"""Cross-module inventory synchronization for sales and purchases."""

from __future__ import annotations

from decimal import Decimal

from django.db import transaction
from django.db.models import F

from apps.inventory.models import Product


@transaction.atomic
def apply_sale_inventory(sale) -> None:
    """Decrement on-hand quantity when a sale is completed (idempotent per sale)."""
    from apps.sales.models import Sale

    if not isinstance(sale, Sale) or sale.status != 'completed':
        return
    if getattr(sale, '_inventory_applied', False):
        return
    for item in sale.items.select_related('product').all():
        qty = int(item.quantity or 0)
        if qty <= 0:
            continue
        updated = Product.all_objects.filter(pk=item.product_id, store_id=sale.store_id).update(
            quantity=F('quantity') - qty
        )
        if not updated:
            raise ValueError(f'Product {item.product_id} not found for store inventory update.')
    sale._inventory_applied = True


@transaction.atomic
def apply_purchase_inventory(po, receipt_lines: list | None = None) -> None:
    """
    Increment stock when a purchase order is received.
    receipt_lines: optional list of dicts {product_id, quantity, unit_cost?}.
    """
    from apps.procurement.models import PurchaseOrder

    if not isinstance(po, PurchaseOrder) or po.status != 'received':
        return
    lines = receipt_lines if receipt_lines is not None else (po.receipt_lines or [])
    if not lines:
        return
    for row in lines:
        product_id = row.get('product_id') or row.get('product')
        qty = int(row.get('quantity') or 0)
        if not product_id or qty <= 0:
            continue
        product = Product.all_objects.select_for_update().filter(pk=product_id, store_id=po.store_id).first()
        if not product:
            raise ValueError(f'Invalid product {product_id} for purchase receipt.')
        unit_cost = row.get('unit_cost')
        Product.all_objects.filter(pk=product.pk).update(quantity=F('quantity') + qty)
        if unit_cost is not None:
            cost = Decimal(str(unit_cost))
            if cost >= 0:
                Product.all_objects.filter(pk=product.pk).update(unit_cost=cost)


@transaction.atomic
def restore_sale_inventory(sale) -> None:
    """Restore stock if a completed sale is reversed/cancelled (best-effort)."""
    from apps.sales.models import Sale

    if not isinstance(sale, Sale):
        return
    for item in sale.items.select_related('product').all():
        qty = int(item.quantity or 0)
        if qty <= 0:
            continue
        Product.all_objects.filter(pk=item.product_id, store_id=sale.store_id).update(
            quantity=F('quantity') + qty
        )
