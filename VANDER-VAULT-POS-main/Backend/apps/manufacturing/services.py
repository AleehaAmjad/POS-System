from decimal import Decimal

from django.db.models import DecimalField, ExpressionWrapper, F, Sum

from .models import BillOfMaterials, BomLine, ProductionOrder


def recalculate_bom_totals(bom: BillOfMaterials) -> None:
    """Recompute header components_count and total_cost from lines."""
    qs = BomLine.objects.filter(bom=bom)
    line_count = qs.count()
    agg = qs.aggregate(
        cost=Sum(
            ExpressionWrapper(
                F('quantity') * F('unit_cost'),
                output_field=DecimalField(max_digits=14, decimal_places=2),
            )
        )
    )
    bom.components_count = line_count
    bom.total_cost = (agg['cost'] or Decimal('0')).quantize(Decimal('0.01'))
    bom.save(update_fields=['components_count', 'total_cost', 'updated_at'])


def order_wip_value(order: ProductionOrder) -> Decimal:
    """Operational WIP estimate (not GL)."""
    if order.status != ProductionOrder.STATUS_IN_PROGRESS:
        return Decimal('0.00')
    materials = order.materials_cost or Decimal('0')
    labor = order.labor_cost or Decimal('0')
    if materials + labor > 0:
        return (materials + labor).quantize(Decimal('0.01'))
    unit = order.standard_cost_per_unit or Decimal('0')
    if order.bom_id and unit <= 0:
        unit = order.bom.total_cost or Decimal('0')
    qty = Decimal(order.quantity or 0)
    progress = Decimal(order.progress_percent or 0) / Decimal('100')
    return (qty * unit * progress).quantize(Decimal('0.01'))


def order_stage_label(order: ProductionOrder) -> str:
    if order.status == ProductionOrder.STATUS_PLANNED:
        return 'Planning'
    if order.status == ProductionOrder.STATUS_COMPLETED:
        return 'Completed'
    progress = order.progress_percent or 0
    if progress < 35:
        return 'Materials'
    if progress < 75:
        return 'Assembly'
    return 'Finishing'


def build_wip_summary(store_id: int) -> dict:
    orders = (
        ProductionOrder.all_objects.filter(
            store_id=store_id,
            status=ProductionOrder.STATUS_IN_PROGRESS,
        )
        .select_related('bom')
        .order_by('-updated_at')
    )
    rows = []
    total_wip = Decimal('0')
    total_materials = Decimal('0')
    total_labor = Decimal('0')
    for order in orders:
        wip = order_wip_value(order)
        materials = order.materials_cost or Decimal('0')
        labor = order.labor_cost or Decimal('0')
        total_wip += wip
        total_materials += materials
        total_labor += labor
        rows.append(
            {
                'id': order.id,
                'code': order.code,
                'product_name': order.product_name,
                'quantity': order.quantity,
                'progress_percent': order.progress_percent,
                'stage': order_stage_label(order),
                'materials_cost': float(materials),
                'labor_cost': float(labor),
                'wip_value': float(wip),
                'total_cost': float((materials + labor) if (materials + labor) > 0 else wip),
                'start_date': order.start_date.isoformat() if order.start_date else None,
                'expected_date': order.expected_date.isoformat() if order.expected_date else None,
            }
        )
    return {
        'active_jobs': len(rows),
        'total_wip_value': float(total_wip),
        'total_materials_cost': float(total_materials),
        'total_labor_cost': float(total_labor),
        'orders': rows,
    }
