from rest_framework import serializers

from .models import FBRTaxSlab, TaxAlert, TaxAuditLog, TaxConfiguration, TaxFiling, TaxRate


class TaxRateSerializer(serializers.ModelSerializer):
    class Meta:
        model = TaxRate
        fields = '__all__'
        read_only_fields = ('id', 'store', 'created_at', 'updated_at')


class FBRTaxSlabSerializer(serializers.ModelSerializer):
    class Meta:
        model = FBRTaxSlab
        fields = (
            'id',
            'fiscal_year',
            'income_from',
            'income_to',
            'fixed_tax',
            'rate_percent',
            'is_active',
            'created_at',
            'updated_at',
        )
        read_only_fields = ('id', 'created_at', 'updated_at')


class TaxConfigurationSerializer(serializers.ModelSerializer):
    class Meta:
        model = TaxConfiguration
        fields = (
            'id',
            'config_key',
            'config_value',
            'description',
            'tax_type',
            'fiscal_year',
            'is_active',
            'updated_at',
        )
        read_only_fields = ('id', 'created_at', 'updated_at')


class TaxFilingSerializer(serializers.ModelSerializer):
    class Meta:
        model = TaxFiling
        fields = (
            'id',
            'period_month',
            'period_year',
            'filing_type',
            'total_amount',
            'status',
            'filed_at',
            'reference_no',
            'created_at',
        )
        read_only_fields = ('id', 'created_at', 'filed_at')


class TaxAlertSerializer(serializers.ModelSerializer):
    class Meta:
        model = TaxAlert
        fields = ('id', 'title', 'message', 'due_date', 'severity', 'is_resolved', 'created_at')
        read_only_fields = ('id', 'created_at')


class TaxAuditLogSerializer(serializers.ModelSerializer):
    user_email = serializers.EmailField(source='user.email', read_only=True, default='')

    class Meta:
        model = TaxAuditLog
        fields = (
            'id',
            'user_email',
            'action',
            'model_name',
            'object_id',
            'module',
            'details',
            'ip_address',
            'created_at',
        )
        read_only_fields = fields
