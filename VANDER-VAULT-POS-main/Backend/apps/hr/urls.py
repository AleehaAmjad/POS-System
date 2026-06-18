from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import EmployeeViewSet, AttendanceViewSet

router = DefaultRouter()
router.register(r'employees', EmployeeViewSet, basename='hr-employee')
router.register(r'attendance', AttendanceViewSet, basename='hr-attendance')

urlpatterns = [
    path('', include(router.urls)),
]
