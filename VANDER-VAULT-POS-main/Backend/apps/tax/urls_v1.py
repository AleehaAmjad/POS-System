from django.urls import include, path
from rest_framework.routers import DefaultRouter

from .product_mapping_views import ProductTaxMappingViewSet
from .sales_transaction_compat import SalesTransactionCompatList
from .views import TaxRateViewSet

router = DefaultRouter()
router.register(r'product-mappings', ProductTaxMappingViewSet, basename='product-tax-mapping')

router.register(r'taxes', TaxRateViewSet, basename='tax-v1-taxes')

urlpatterns = [
    path('transactions/', SalesTransactionCompatList.as_view(), name='tax-v1-transactions'),
    path('', include(router.urls)),
]
