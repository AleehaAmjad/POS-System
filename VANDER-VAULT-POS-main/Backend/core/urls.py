from django.contrib import admin
from django.urls import path, include
from django.conf import settings
from django.conf.urls.static import static

from apps.hr.enterprise_views import HREmployeeAliasListCreate, HREmployeeAliasDetail
from apps.users.views import LoginView, UserDetailView

urlpatterns = [
    path('admin/', admin.site.urls),
    path('api/login/', LoginView.as_view(), name='api-login'),
    path('api/login', LoginView.as_view(), name='api-login-no-slash'),
    path('api/employees/', HREmployeeAliasListCreate.as_view(), name='api-employee-list'),
    path('api/employees/<int:pk>/', HREmployeeAliasDetail.as_view(), name='api-employee-detail'),
    path('api/auth/me/', UserDetailView.as_view(), name='api-auth-me'),
    path('api/users/', include('apps.users.urls')),
    path('api/inventory/', include('apps.inventory.urls')),
    path('api/sales/', include('apps.sales.urls')),
    path('api/hr/', include('apps.hr.urls')),
    path('api/hr/', include('apps.hr.enterprise_urls')),
    path('api/attendance/', include('apps.hr.attendance_urls')),
    path('api/payroll/', include('apps.payroll.urls')),
    path('api/procurement/', include('apps.procurement.urls')),
    path('api/manufacturing/', include('apps.manufacturing.urls')),
    path('api/dashboard/', include('apps.dashboard.urls')),
    path('api/tax/', include('apps.tax.urls')),
    path('api/v1/tax/', include('apps.tax.urls_v1')),
    path('api/rbac/', include('apps.rbac.urls')),
    path('api/accounting/', include('apps.accounting.urls')),
    path('api/contact/', include('apps.contact.urls')),
]

if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
    urlpatterns += static(settings.STATIC_URL, document_root=settings.STATIC_ROOT)
