from rest_framework import serializers
from .models import Employee, AttendanceRecord


class EmployeeSerializer(serializers.ModelSerializer):
    class Meta:
        model = Employee
        fields = (
            'id',
            'name',
            'email',
            'role_label',
            'department',
            'status',
            'monthly_salary',
            'created_at',
        )
        read_only_fields = ('id', 'created_at')


class AttendanceRecordSerializer(serializers.ModelSerializer):
    employee_name = serializers.ReadOnlyField(source='employee.name')

    class Meta:
        model = AttendanceRecord
        fields = (
            'id',
            'employee',
            'employee_name',
            'work_date',
            'check_in',
            'check_out',
            'status',
            'hours_worked',
            'created_at',
        )
        read_only_fields = ('id', 'created_at')
