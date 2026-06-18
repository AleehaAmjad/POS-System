from rest_framework import serializers

from .models import PayrollLine, PayrollRun


class PayrollLineSerializer(serializers.ModelSerializer):
    employee_name = serializers.CharField(source='employee.name', read_only=True)

    class Meta:
        model = PayrollLine
        fields = (
            'id',
            'employee',
            'employee_name',
            'hours_regular',
            'hours_overtime',
            'base_amount',
            'overtime_amount',
            'allowance_amount',
            'deduction_amount',
            'gross_amount',
            'net_amount',
            'payslip_payload',
        )
        read_only_fields = (
            'id',
            'employee',
            'employee_name',
            'hours_regular',
            'hours_overtime',
            'base_amount',
            'overtime_amount',
            'allowance_amount',
            'deduction_amount',
            'gross_amount',
            'net_amount',
            'payslip_payload',
        )


class PayrollRunSerializer(serializers.ModelSerializer):
    lines = PayrollLineSerializer(many=True, read_only=True)

    class Meta:
        model = PayrollRun
        fields = (
            'id',
            'period_start',
            'period_end',
            'status',
            'notes',
            'submitted_at',
            'approved_at',
            'posted_at',
            'reversed_at',
            'journal_entry',
            'reversing_journal_entry',
            'lines',
            'created_at',
            'updated_at',
        )
        read_only_fields = (
            'id',
            'status',
            'submitted_at',
            'approved_at',
            'posted_at',
            'reversed_at',
            'journal_entry',
            'reversing_journal_entry',
            'lines',
            'created_at',
            'updated_at',
        )

    def validate(self, attrs):
        start = attrs.get('period_start') or getattr(self.instance, 'period_start', None)
        end = attrs.get('period_end') or getattr(self.instance, 'period_end', None)
        if start and end and end < start:
            raise serializers.ValidationError('period_end must be on or after period_start.')
        return attrs


class PayrollRunWriteSerializer(serializers.ModelSerializer):
    class Meta:
        model = PayrollRun
        fields = ('period_start', 'period_end', 'notes')

    def validate(self, attrs):
        start = attrs.get('period_start') or getattr(self.instance, 'period_start', None)
        end = attrs.get('period_end') or getattr(self.instance, 'period_end', None)
        if start and end and end < start:
            raise serializers.ValidationError('period_end must be on or after period_start.')
        return attrs
