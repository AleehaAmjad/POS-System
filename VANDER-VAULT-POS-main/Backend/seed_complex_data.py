import os
import django
from datetime import date, timedelta
from decimal import Decimal

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'core.settings')
django.setup()

from apps.users.models import User, Store
from apps.hr.models import Employee, Branch, Department, Designation, SalaryStructure, AttendanceRecord, LeaveType
from apps.payroll.models import PayrollRun, PayrollLine
from apps.tax.models import FBRTaxSlab, TaxConfiguration, TaxFiling, TaxAlert

def run_seed():
    print("Seeding complex HR, Payroll, and Tax data for all stores...")

    # First, let's create the extra users in Store 1 so they exist
    store_1 = Store.objects.filter(id=1).first()
    if store_1:
        extra_employees = [
            {'email': 'jane.smith@company.com', 'name': 'Jane Smith', 'emp_code': 'EMP-002'},
            {'email': 'bob.johnson@company.com', 'name': 'Bob Johnson', 'emp_code': 'EMP-003'},
            {'email': 'alice.williams@company.com', 'name': 'Alice Williams', 'emp_code': 'EMP-004'},
        ]
        for emp_data in extra_employees:
            usr, created = User.objects.get_or_create(
                email=emp_data['email'],
                defaults={
                    'store': store_1,
                    'username': emp_data['email'],
                    'role': User.ROLE_EMPLOYEE,
                    'first_name': emp_data['name'].split()[0],
                    'last_name': emp_data['name'].split()[1] if len(emp_data['name'].split()) > 1 else ''
                }
            )
            if created:
                usr.set_password('demo123')
                usr.save()

    for store in Store.objects.all():
        print(f"\n--- Seeding for Store: {store.name} (ID: {store.id}) ---")
        
        # 1. HR Data
        branch, _ = Branch.objects.get_or_create(store=store, name="Head Office", defaults={'city': 'Metropolis'})
        dept, _ = Department.objects.get_or_create(store=store, name="Engineering", defaults={'branch': branch})
        desig, _ = Designation.objects.get_or_create(store=store, title="Software Engineer", defaults={'department': dept})

        hr_dept, _ = Department.objects.get_or_create(store=store, name="Human Resources", defaults={'branch': branch})
        hr_desig, _ = Designation.objects.get_or_create(store=store, title="HR Manager", defaults={'department': hr_dept})

        sales_dept, _ = Department.objects.get_or_create(store=store, name="Sales", defaults={'branch': branch})
        sales_desig, _ = Designation.objects.get_or_create(store=store, title="Sales Executive", defaults={'department': sales_dept})

        finance_dept, _ = Department.objects.get_or_create(store=store, name="Finance", defaults={'branch': branch})
        finance_desig, _ = Designation.objects.get_or_create(store=store, title="Accountant", defaults={'department': finance_dept})

        lt_annual, _ = LeaveType.objects.get_or_create(store=store, name="Annual Leave", defaults={'max_days_yearly': 14, 'is_paid': True})
        lt_sick, _ = LeaveType.objects.get_or_create(store=store, name="Sick Leave", defaults={'max_days_yearly': 7, 'is_paid': True})
        lt_casual, _ = LeaveType.objects.get_or_create(store=store, name="Casual Leave", defaults={'max_days_yearly': 5, 'is_paid': False})

        # Get all users for this store (everyone gets an employee profile!)
        store_users = list(User.objects.filter(store=store))
        hr_user = User.objects.filter(store=store, role=User.ROLE_HR_MANAGER).first() or User.objects.filter(store=store, role=User.ROLE_ADMIN).first()

        # If it's Store 2 (Main Store), ensure employee@company.com is loaded
        if store.id == 2:
            emp_user_main = User.objects.filter(email='employee@company.com').first()
            if emp_user_main and emp_user_main not in store_users:
                store_users.append(emp_user_main)

        for emp_user in store_users:
            # Map designation and department based on role
            user_role = getattr(emp_user, 'role', '')
            if user_role == User.ROLE_HR_MANAGER:
                emp_dept = hr_dept
                emp_desig = hr_desig
            elif user_role == User.ROLE_CASHIER:
                emp_dept = sales_dept
                emp_desig = sales_desig
            elif user_role in (User.ROLE_TAX_HANDLER, 'accountant'):
                emp_dept = finance_dept
                emp_desig = finance_desig
            else:
                emp_dept = dept
                emp_desig = desig

            # Choose a clean profile name
            if emp_user.email == 'employee@company.com':
                default_name = 'John Doe'
            elif emp_user.email == 'hr@company.com':
                default_name = 'HR Manager'
            elif emp_user.email == 'admin@company.com':
                default_name = 'Admin'
            elif emp_user.email == 'superadmin@company.com':
                default_name = 'Super Admin'
            elif emp_user.email == 'cashier@company.com':
                default_name = 'Cashier'
            elif emp_user.email == 'tax@company.com':
                default_name = 'Tax Handler'
            else:
                name_parts = emp_user.email.split('@')[0].split('.')
                default_name = ' '.join(p.capitalize() for p in name_parts) if len(name_parts) > 1 else emp_user.email.split('@')[0].capitalize()
            
            employee = Employee.all_objects.filter(user=emp_user).first()
            if not employee:
                employee = Employee.objects.create(
                    store=store,
                    user=emp_user,
                    emp_code=f'EMP-{emp_user.id:03d}',
                    name=default_name,
                    email=emp_user.email,
                    org_branch=branch,
                    org_department=emp_dept,
                    org_designation=emp_desig,
                    monthly_salary=Decimal('150000.00'),
                    status='active',
                    joining_date=date(2023, 1, 15)
                )
            else:
                employee.store = store
                employee.email = emp_user.email
                employee.name = default_name
                employee.org_branch = branch
                employee.org_department = emp_dept
                employee.org_designation = emp_desig
                employee.save()

            # Salary Structure
            if not SalaryStructure.all_objects.filter(employee=employee).exists():
                SalaryStructure.objects.create(
                    store=store,
                    employee=employee,
                    basic_salary=Decimal('100000.00'),
                    house_allowance=Decimal('30000.00'),
                    transport=Decimal('10000.00'),
                    medical=Decimal('10000.00'),
                )

            # Attendance for last 5 days
            for i in range(5):
                work_date = date.today() - timedelta(days=i)
                if not AttendanceRecord.all_objects.filter(employee=employee, work_date=work_date).exists():
                    AttendanceRecord.objects.create(
                        store=store,
                        employee=employee,
                        work_date=work_date,
                        status='present',
                        hours_worked=Decimal('8.00')
                    )

            # 2. Payroll Data
            run = PayrollRun.all_objects.filter(
                store=store,
                period_start=date.today().replace(day=1),
                period_end=date.today()
            ).first()
            if not run:
                run = PayrollRun.objects.create(
                    store=store,
                    period_start=date.today().replace(day=1),
                    period_end=date.today(),
                    status=PayrollRun.STATUS_APPROVED,
                    notes='Monthly standard payroll',
                    approved_by=hr_user
                )

            if not PayrollLine.objects.filter(run=run, employee=employee).exists():
                PayrollLine.objects.create(
                    run=run,
                    employee=employee,
                    base_amount=Decimal('150000.00'),
                    allowance_amount=Decimal('5000.00'),
                    deduction_amount=Decimal('12000.00'),
                    gross_amount=Decimal('155000.00'),
                    net_amount=Decimal('143000.00'),
                    payslip_payload={"tax_deducted": 12000, "allowances": ["Bonus"]}
                )

        # 3. Tax Data
        if not FBRTaxSlab.all_objects.filter(store=store, fiscal_year="2026", income_from=Decimal('600000')).exists():
            FBRTaxSlab.objects.create(
                store=store,
                fiscal_year="2026",
                income_from=Decimal('600000'),
                income_to=Decimal('1200000'),
                fixed_tax=Decimal('0'),
                rate_percent=Decimal('2.5')
            )
        
        if not FBRTaxSlab.all_objects.filter(store=store, fiscal_year="2026", income_from=Decimal('1200000')).exists():
            FBRTaxSlab.objects.create(
                store=store,
                fiscal_year="2026",
                income_from=Decimal('1200000'),
                income_to=Decimal('2400000'),
                fixed_tax=Decimal('15000'),
                rate_percent=Decimal('12.5')
            )

        if not TaxConfiguration.all_objects.filter(store=store, config_key="SALES_TAX_RATE", fiscal_year="2026").exists():
            TaxConfiguration.objects.create(
                store=store,
                config_key="SALES_TAX_RATE",
                fiscal_year="2026",
                config_value="18%",
                description="Standard GST Rate"
            )

        if not TaxAlert.all_objects.filter(store=store, title="Upcoming FBR Annual Return").exists():
            TaxAlert.objects.create(
                store=store,
                title="Upcoming FBR Annual Return",
                message="Please prepare documents for the upcoming annual tax return filing by next month.",
                severity="high",
                due_date=date.today() + timedelta(days=30)
            )

        if not TaxFiling.all_objects.filter(store=store, period_month=date.today().month, period_year=date.today().year, filing_type="Sales Tax Withheld").exists():
            TaxFiling.objects.create(
                store=store,
                period_month=date.today().month,
                period_year=date.today().year,
                filing_type="Sales Tax Withheld",
                total_amount=Decimal('45000.00'),
                status="pending"
            )

    print("Complex HR, Payroll, and Tax data seeded successfully for all stores!")

if __name__ == '__main__':
    run_seed()
