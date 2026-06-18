from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import SaleViewSet, HeldOrderViewSet

router = DefaultRouter()
router.register(r'transactions', SaleViewSet)
router.register(r'held-orders', HeldOrderViewSet)

urlpatterns = [
    path('', include(router.urls)),
]
