import uuid
from django.contrib.auth.models import AbstractUser, UserManager as DjangoUserManager
from django.db import models


class Store(models.Model):
    """One store per tenant; all business data is scoped here."""

    public_id = models.UUIDField(default=uuid.uuid4, unique=True, editable=False, db_index=True)
    name = models.CharField(max_length=200)
    legal_name = models.CharField(max_length=255, blank=True)
    address = models.TextField(blank=True)
    phone = models.CharField(max_length=50, blank=True)
    tax_id = models.CharField(max_length=100, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return self.name


class UserManager(DjangoUserManager):
    def create_user(self, username, email=None, password=None, **extra_fields):
        if not extra_fields.get('store'):
            raise ValueError('Users must be assigned to a store.')
        return super().create_user(username, email, password, **extra_fields)

    def create_superuser(self, username, email=None, password=None, **extra_fields):
        extra_fields.setdefault('is_staff', True)
        extra_fields.setdefault('is_superuser', True)
        if extra_fields.get('is_staff') is not True:
            raise ValueError('Superuser must have is_staff=True.')
        if extra_fields.get('is_superuser') is not True:
            raise ValueError('Superuser must have is_superuser=True.')
        if not extra_fields.get('store'):
            extra_fields['store'] = Store.objects.create(name='System', legal_name='')
        extra_fields.setdefault('role', 'super_admin')
        return self.create_user(username, email, password, **extra_fields)


class User(AbstractUser):
    ROLE_OWNER = 'owner'
    ROLE_SUPER_ADMIN = 'super_admin'
    ROLE_MANAGER = 'manager'
    ROLE_ADMIN = 'admin'
    ROLE_EMPLOYEE = 'employee'
    ROLE_CASHIER = 'cashier'
    ROLE_INVENTORY_OFFICER = 'inventory_officer'
    ROLE_MANUFACTURING_MANAGER = 'manufacturing_manager'
    ROLE_HR_MANAGER = 'hr_manager'
    ROLE_PAYROLL_OFFICER = 'payroll_officer'
    ROLE_TAX_HANDLER = 'tax_handler'

    ROLE_CHOICES = (
        (ROLE_OWNER, 'Owner'),
        (ROLE_SUPER_ADMIN, 'Super Admin'),
        (ROLE_MANAGER, 'Manager'),
        (ROLE_ADMIN, 'Admin'),
        (ROLE_EMPLOYEE, 'Employee'),
        (ROLE_CASHIER, 'Cashier'),
        (ROLE_INVENTORY_OFFICER, 'Inventory Officer'),
        (ROLE_MANUFACTURING_MANAGER, 'Manufacturing Manager'),
        (ROLE_HR_MANAGER, 'HR Manager'),
        (ROLE_PAYROLL_OFFICER, 'Payroll Officer'),
        (ROLE_TAX_HANDLER, 'Tax Handler'),
    )

    role = models.CharField(max_length=30, choices=ROLE_CHOICES, default=ROLE_EMPLOYEE)
    store = models.ForeignKey(
        Store,
        on_delete=models.PROTECT,
        related_name='users',
    )
    phone = models.CharField(max_length=15, blank=True, null=True)
    profile_image = models.ImageField(upload_to='profiles/', blank=True, null=True)
    primary_role = models.ForeignKey(
        'rbac.Role',
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name='users',
    )

    objects = UserManager()

    def __str__(self):
        return f"{self.username} ({self.role})"
