"""FBR income tax slab calculations (PostgreSQL-backed, per store)."""

from decimal import Decimal

from .models import FBRTaxSlab


def active_fiscal_year(store_id: int) -> str | None:
    return (
        FBRTaxSlab.all_objects.filter(store_id=store_id, is_active=True)
        .order_by('-fiscal_year')
        .values_list('fiscal_year', flat=True)
        .first()
    )


def get_monthly_tax(annual_salary, store_id: int, fiscal_year: str | None = None) -> Decimal:
    fy = fiscal_year or active_fiscal_year(store_id)
    if not fy:
        return Decimal('0')
    slabs = FBRTaxSlab.all_objects.filter(store_id=store_id, fiscal_year=fy, is_active=True).order_by(
        'income_from'
    )
    if not slabs.exists():
        return Decimal('0')
    annual = Decimal(str(annual_salary))
    annual_tax = Decimal('0')
    for slab in slabs:
        if annual <= slab.income_from:
            break
        upper = slab.income_to if slab.income_to is not None else annual
        taxable_in_band = min(annual, upper) - slab.income_from
        if taxable_in_band <= 0:
            continue
        annual_tax = slab.fixed_tax + (taxable_in_band * slab.rate_percent / Decimal('100'))
    return (annual_tax / Decimal('12')).quantize(Decimal('0.01'))
