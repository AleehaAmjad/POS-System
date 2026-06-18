from django.urls import path
from rest_framework_simplejwt.views import TokenRefreshView

from .auth_views import PasswordResetConfirmView, PasswordResetRequestView
from .views import (
    LoginView,
    RegisterView,
    UserDetailView,
    StoreUserListView,
    StoreEmployeeCreateView,
    StoreEmployeeDetailView,
    UserDirectPermissionsView,
)

urlpatterns = [
    path('register/', RegisterView.as_view(), name='register'),
    path('login/', LoginView.as_view(), name='token_obtain_pair'),
    path('password-reset/', PasswordResetRequestView.as_view(), name='password_reset'),
    path('password-reset/confirm/', PasswordResetConfirmView.as_view(), name='password_reset_confirm'),
    path('token/refresh/', TokenRefreshView.as_view(), name='token_refresh'),
    path('me/', UserDetailView.as_view(), name='user_detail'),
    path('list/', StoreUserListView.as_view(), name='user_list'),
    path('employees/', StoreEmployeeCreateView.as_view(), name='store_employee_create'),
    path('employees/<int:pk>/', StoreEmployeeDetailView.as_view(), name='store_employee_detail'),
    path('employees/<int:pk>/permissions/', UserDirectPermissionsView.as_view(), name='store_user_permissions'),
]
