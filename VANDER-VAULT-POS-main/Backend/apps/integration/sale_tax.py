"""Sales tax helpers using per-product rates and store defaults."""

from __future__ import annotations

from decimal import ROUND_HALF_UP, Decimal

from apps.inventory.models import Product

DEFAULT_GST_RATE = Decimal('18')
DEFAULT_SALES_TAX_RATE = Decimal('0')


def _quantize_money(value: Decimal) -> Decimal:
    return value.quantize(Decimal('0.01'), rounding=ROUND_HALF_UP)


def line_tax_amount(subtotal: Decimal, gst_rate: Decimal, sales_tax_rate: Decimal) -> Decimal:
    """Apply exclusive GST + sales tax on a line subtotal."""
    gst = subtotal * (gst_rate / Decimal('100'))
    sales_tax = subtotal * (sales_tax_rate / Decimal('100'))
    return _quantize_money(gst + sales_tax)


def calculate_sale_amounts(store_id: int, items_data: list) -> tuple[Decimal, Decimal, Decimal]:
    """
    Compute subtotal, tax_amount, total_amount from sale line payloads.
    Each item: product (pk), quantity, price_at_sale.
    """
    subtotal = Decimal('0')
    tax_total = Decimal('0')
    for item in items_data:
        raw = item['product']
        pk = raw.pk if hasattr(raw, 'pk') else int(raw)
        product = Product.all_objects.filter(pk=pk, store_id=store_id).first()
        if not product:
            continue
        qty = Decimal(str(item['quantity']))
        price = Decimal(str(item['price_at_sale']))
        line_sub = qty * price
        subtotal += line_sub
        gst_rate = product.gst_rate if product.gst_rate is not None else DEFAULT_GST_RATE
        sales_rate = (
            product.sales_tax_rate if product.sales_tax_rate is not None else DEFAULT_SALES_TAX_RATE
        )
        tax_total += line_tax_amount(line_sub, gst_rate, sales_rate)
    subtotal = _quantize_money(subtotal)
    tax_total = _quantize_money(tax_total)
    return subtotal, tax_total, _quantize_money(subtotal + tax_total)
