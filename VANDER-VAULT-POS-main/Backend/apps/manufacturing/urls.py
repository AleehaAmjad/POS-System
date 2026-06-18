from django.urls import include, path
from rest_framework.routers import DefaultRouter

from .views import BillOfMaterialsViewSet, ProductionOrderViewSet, WipSummaryView

router = DefaultRouter()
router.register(r'boms', BillOfMaterialsViewSet, basename='mfg-bom')
router.register(r'production-orders', ProductionOrderViewSet, basename='mfg-production')

urlpatterns = [
    path('wip-summary/', WipSummaryView.as_view(), name='mfg-wip-summary'),
    path('', include(router.urls)),
]
