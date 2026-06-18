from decimal import Decimal

from django.db import transaction
from django.utils import timezone
from rest_framework import serializers
from rest_framework.exceptions import ValidationError

from apps.accounting.services import post_production_completion

from .models import BillOfMaterials, BomLine, ProductionOrder
from .services import recalculate_bom_totals


class BomLineSerializer(serializers.ModelSerializer):
    line_cost = serializers.DecimalField(max_digits=12, decimal_places=2, read_only=True)

    class Meta:
        model = BomLine
        fields = ('id', 'component_name', 'quantity', 'unit_cost', 'product', 'line_cost')
        read_only_fields = ('id', 'line_cost')

    def to_representation(self, instance):
        data = super().to_representation(instance)
        data['line_cost'] = str(instance.line_cost)
        return data


class BillOfMaterialsSerializer(serializers.ModelSerializer):
    lines = BomLineSerializer(many=True, required=False)

    class Meta:
        model = BillOfMaterials
        fields = (
            'id',
            'code',
            'product_name',
            'components_count',
            'total_cost',
            'status',
            'lines',
            'created_at',
        )
        read_only_fields = ('id', 'components_count', 'total_cost', 'created_at')

    def _sync_lines(self, bom: BillOfMaterials, lines_data: list | None) -> None:
        if lines_data is None:
            return
        bom.lines.all().delete()
        for row in lines_data:
            BomLine.objects.create(bom=bom, **row)
        recalculate_bom_totals(bom)

    @transaction.atomic
    def create(self, validated_data):
        lines_data = validated_data.pop('lines', [])
        bom = BillOfMaterials.objects.create(**validated_data)
        if lines_data:
            self._sync_lines(bom, lines_data)
        else:
            recalculate_bom_totals(bom)
        return bom

    @transaction.atomic
    def update(self, instance, validated_data):
        lines_data = validated_data.pop('lines', None)
        bom = super().update(instance, validated_data)
        if lines_data is not None:
            self._sync_lines(bom, lines_data)
        else:
            recalculate_bom_totals(bom)
        return bom


class ProductionOrderSerializer(serializers.ModelSerializer):
    bom_code = serializers.CharField(source='bom.code', read_only=True, default=None)
    wip_value = serializers.SerializerMethodField()

    class Meta:
        model = ProductionOrder
        fields = (
            'id',
            'code',
            'product_name',
            'bom',
            'bom_code',
            'quantity',
            'standard_cost_per_unit',
            'progress_percent',
            'materials_cost',
            'labor_cost',
            'status',
            'start_date',
            'expected_date',
            'wip_value',
            'created_at',
        )
        read_only_fields = ('id', 'wip_value', 'created_at')

    def get_wip_value(self, obj):
        from .services import order_wip_value

        return str(order_wip_value(obj))

    def validate_progress_percent(self, value):
        if value < 0 or value > 100:
            raise serializers.ValidationError('Progress must be between 0 and 100.')
        return value

    def validate_bom(self, bom):
        if bom is None:
            return bom
        request = self.context.get('request')
        if request and getattr(request.user, 'store_id', None) and bom.store_id != request.user.store_id:
            raise ValidationError('BOM must belong to your store.')
        return bom

    def validate(self, attrs):
        status = attrs.get('status', getattr(self.instance, 'status', None))
        progress = attrs.get('progress_percent', getattr(self.instance, 'progress_percent', 0))
        if status == ProductionOrder.STATUS_COMPLETED and progress < 100:
            attrs['progress_percent'] = 100
        return attrs

    def _apply_bom_defaults(self, validated_data):
        bom = validated_data.get('bom')
        if bom is None and self.instance is not None:
            bom = self.instance.bom
        if bom and not validated_data.get('product_name'):
            if self.instance is None or 'product_name' not in self.initial_data:
                validated_data.setdefault('product_name', bom.product_name)
        unit_cost = validated_data.get('standard_cost_per_unit')
        if unit_cost is None and self.instance is not None:
            unit_cost = self.instance.standard_cost_per_unit
        if bom and (unit_cost is None or unit_cost == Decimal('0')):
            validated_data['standard_cost_per_unit'] = bom.total_cost
        return validated_data

    @transaction.atomic
    def create(self, validated_data):
        validated_data = self._apply_bom_defaults(validated_data)
        inst = super().create(validated_data)
        if inst.status == ProductionOrder.STATUS_COMPLETED:
            post_production_completion(inst)
        return inst

    @transaction.atomic
    def update(self, instance, validated_data):
        prev_status = instance.status
        validated_data = self._apply_bom_defaults(validated_data)
        inst = super().update(instance, validated_data)
        if prev_status != ProductionOrder.STATUS_COMPLETED and inst.status == ProductionOrder.STATUS_COMPLETED:
            post_production_completion(inst)
        return inst


def complete_production_order(order: ProductionOrder) -> ProductionOrder:
    """Mark order completed and post GL if applicable."""
    if order.status == ProductionOrder.STATUS_COMPLETED:
        return order
    if order.status != ProductionOrder.STATUS_IN_PROGRESS:
        raise ValidationError('Order must be in progress before completion.')
    order.status = ProductionOrder.STATUS_COMPLETED
    order.progress_percent = 100
    if not order.start_date:
        order.start_date = timezone.now().date()
    order.save(
        update_fields=['status', 'progress_percent', 'start_date', 'updated_at'],
    )
    post_production_completion(order)
    return order


def start_production_order(order: ProductionOrder) -> ProductionOrder:
    """Move planned order to in progress."""
    if order.status != ProductionOrder.STATUS_PLANNED:
        raise ValidationError('Only planned orders can be started.')
    order.status = ProductionOrder.STATUS_IN_PROGRESS
    order.start_date = timezone.now().date()
    if order.progress_percent == 0:
        order.progress_percent = 5
    qty = Decimal(order.quantity or 0)
    if order.bom_id and order.materials_cost == Decimal('0') and qty > 0:
        order.materials_cost = (order.bom.total_cost * qty).quantize(Decimal('0.01'))
    order.save(
        update_fields=[
            'status',
            'start_date',
            'progress_percent',
            'materials_cost',
            'updated_at',
        ],
    )
    return order
