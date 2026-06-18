from django.contrib import admin
from django.contrib.auth.admin import UserAdmin as BaseUserAdmin
from .models import Store, User


@admin.register(Store)
class StoreAdmin(admin.ModelAdmin):
    list_display = ('id', 'name', 'public_id', 'created_at')
    search_fields = ('name', 'public_id')


@admin.register(User)
class UserAdmin(BaseUserAdmin):
    list_display = ('username', 'email', 'first_name', 'last_name', 'store', 'role', 'is_staff', 'is_active')
    list_filter = ('role', 'is_staff', 'is_active', 'store')
