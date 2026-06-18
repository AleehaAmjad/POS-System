from decimal import ROUND_HALF_UP, Decimal, InvalidOperation

from django.db import transaction
from rest_framework import serializers

from apps.accounting.services import post_sale
from apps.integration.sale_tax import calculate_sale_amounts
from apps.integration.stock import apply_sale_inventory
from apps.inventory.models import Product

from .models import Sale, SaleItem, HeldOrder


def _money2(value) -> Decimal:
    d = value if isinstance(value, Decimal) else Decimal(str(value))
    return d.quantize(Decimal('0.01'), rounding=ROUND_HALF_UP)


class MoneyInputField(serializers.Field):
    """Accept JSON floats/strings; quantize to 2dp before model DecimalField validation."""

    default_error_messages = {'invalid': 'A valid amount is required.'}

    def to_internal_value(self, data):
        if data in (None, ''):
            self.fail('invalid')
        try:
            return _money2(data)
        except (ArithmeticError, TypeError, ValueError, InvalidOperation):
            self.fail('invalid')

    def to_representation(self, value):
        if value is None:
            return None
        return _money2(value)


class SaleItemSerializer(serializers.ModelSerializer):
    product_name = serializers.ReadOnlyField(source='product.name')
    price_at_sale = MoneyInputField()

    class Meta:
        model = SaleItem
        fields = ('id', 'product', 'product_name', 'quantity', 'price_at_sale')


class SaleSerializer(serializers.ModelSerializer):
    items = SaleItemSerializer(many=True)
    held_order_id = serializers.IntegerField(write_only=True, required=False, allow_null=True)
    subtotal_amount = MoneyInputField()
    tax_amount = MoneyInputField()
    total_amount = MoneyInputField()

    class Meta:
        model = Sale
        fields = (
            'id',
            'customer_name',
            'subtotal_amount',
            'tax_amount',
            'total_amount',
            'status',
            'payment_method',
            'items',
            'held_order_id',
            'created_at',
            'transaction_public_id',
        )
        read_only_fields = ('id', 'created_at', 'transaction_public_id')

    def validate(self, attrs):
        """Float JSON can exceed DecimalField digit limits; keep money 2dp and a consistent total."""
        items = attrs.get('items') or (self.instance.items.all() if self.instance else None)
        request = self.context.get('request')
        auto_tax = self.context.get('auto_calculate_tax', True)
        if items and request and auto_tax and attrs.get('status', 'completed') == 'completed':
            sub, tax, total = calculate_sale_amounts(request.user.store_id, items)
            if total > 0:
                # Use server-side calculated amounts
                attrs['subtotal_amount'] = sub
                attrs['tax_amount'] = tax
                attrs['total_amount'] = total
            else:
                # Server-side lookup returned nothing (store_id mismatch or missing products);
                # fall back to client-provided values so the sale still saves correctly.
                sub = _money2(attrs.get('subtotal_amount', Decimal('0')))
                tax = _money2(attrs.get('tax_amount', Decimal('0')))
                attrs['subtotal_amount'] = sub
                attrs['tax_amount'] = tax
                attrs['total_amount'] = sub + tax
        elif 'subtotal_amount' in attrs and 'tax_amount' in attrs:
            sub = _money2(attrs['subtotal_amount'])
            tax = _money2(attrs['tax_amount'])
            attrs['subtotal_amount'] = sub
            attrs['tax_amount'] = tax
            attrs['total_amount'] = sub + tax
        return attrs

    @transaction.atomic
    def create(self, validated_data):
        held_order_id = validated_data.pop('held_order_id', None)
        items_data = validated_data.pop('items')
        request = self.context['request']
        store = request.user.store
        # perform_create() passes store= via save(); avoid duplicate keyword on create().
        validated_data.pop('store', None)

        sale = Sale.objects.create(store=store, **validated_data)

        for item_data in items_data:
            raw = item_data['product']
            pk = raw.pk if isinstance(raw, Product) else raw
            product = Product.objects.select_for_update().get(pk=pk)
            if product.store_id != store.id:
                raise serializers.ValidationError('Invalid product for this store.')
            SaleItem.objects.create(
                sale=sale,
                product=product,
                quantity=item_data['quantity'],
                price_at_sale=item_data['price_at_sale'],
            )

        if held_order_id is not None:
            HeldOrder.objects.filter(id=held_order_id, store=store, status='HELD').delete()

        if sale.status == 'completed':
            apply_sale_inventory(sale)
            post_sale(sale)

        return sale

    @transaction.atomic
    def update(self, instance, validated_data):
        prev_status = instance.status
        sale = super().update(instance, validated_data)
        if prev_status != 'completed' and sale.status == 'completed':
            apply_sale_inventory(sale)
            post_sale(sale)
        return sale


class HeldOrderSerializer(serializers.ModelSerializer):
    total_amount = MoneyInputField()

    class Meta:
        model = HeldOrder
        fields = (
            'id',
            'customer_name',
            'total_amount',
            'items_json',
            'status',
            'created_at',
            'updated_at',
        )
        read_only_fields = ('id', 'store', 'status', 'created_at', 'updated_at')


class SaleReceiptSerializer(serializers.ModelSerializer):
    """Expanded sale for client-side receipt / history."""

    items = SaleItemSerializer(many=True, read_only=True)
    store_name = serializers.CharField(source='store.name', read_only=True)
    store_address = serializers.CharField(source='store.address', read_only=True)
    store_phone = serializers.CharField(source='store.phone', read_only=True)
    store_tax_id = serializers.CharField(source='store.tax_id', read_only=True)

    class Meta:
        model = Sale
        fields = (
            'id',
            'transaction_public_id',
            'created_at',
            'customer_name',
            'payment_method',
            'subtotal_amount',
            'tax_amount',
            'total_amount',
            'status',
            'items',
            'store_name',
            'store_address',
            'store_phone',
            'store_tax_id',
        )
