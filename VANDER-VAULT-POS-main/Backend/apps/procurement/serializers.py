from django.db import transaction
from rest_framework import serializers

from apps.accounting.services import post_purchase_receipt
from apps.integration.stock import apply_purchase_inventory

from .models import Vendor, PurchaseOrder


class VendorSerializer(serializers.ModelSerializer):
    class Meta:
        model = Vendor
        fields = ('id', 'name', 'contact_person', 'email', 'phone', 'tax_id', 'address', 'status', 'created_at', 'updated_at')
        read_only_fields = ('created_at', 'updated_at', 'id')


class PurchaseOrderSerializer(serializers.ModelSerializer):
    vendor_name = serializers.ReadOnlyField(source='vendor.name')
    receipt_lines = serializers.JSONField(required=False, write_only=True)

    class Meta:
        model = PurchaseOrder
        fields = (
            'id',
            'po_number',
            'vendor',
            'vendor_name',
            'order_date',
            'expected_delivery_date',
            'items_count',
            'total_amount',
            'status',
            'receipt_lines',
            'created_at',
            'updated_at',
        )
        read_only_fields = ('created_at', 'updated_at', 'id')
        extra_kwargs = {'receipt_lines': {'write_only': True}}

    @transaction.atomic
    def create(self, validated_data):
        receipt_lines = validated_data.pop('receipt_lines', None)
        po = super().create(validated_data)
        if receipt_lines is not None:
            po.receipt_lines = receipt_lines
            po.save(update_fields=['receipt_lines'])
        if po.status == 'received':
            post_purchase_receipt(po)
            apply_purchase_inventory(po, receipt_lines)
        return po

    @transaction.atomic
    def update(self, instance, validated_data):
        receipt_lines = validated_data.pop('receipt_lines', None)
        prev_status = instance.status
        instance = super().update(instance, validated_data)
        if receipt_lines is not None:
            instance.receipt_lines = receipt_lines
            instance.save(update_fields=['receipt_lines'])
        if prev_status != 'received' and instance.status == 'received':
            post_purchase_receipt(instance)
            apply_purchase_inventory(instance, receipt_lines or instance.receipt_lines)
        return instance
