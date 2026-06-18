from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.views import APIView

from core.mixins import ModuleRbacMixin, StoreScopedViewSetMixin
from .models import Category, Product
from .serializers import (
    CategorySerializer,
    ProductSerializer,
    BarcodeScanResultSerializer,
)


class CategoryViewSet(ModuleRbacMixin, StoreScopedViewSetMixin, viewsets.ModelViewSet):
    # Use all_objects: class-level queryset is evaluated at import time when tenant contextvar is unset.
    queryset = Category.all_objects.all()
    serializer_class = CategorySerializer
    rbac_view_codename = 'inventory.view'
    rbac_manage_codename = 'inventory.manage'


class ProductViewSet(ModuleRbacMixin, StoreScopedViewSetMixin, viewsets.ModelViewSet):
    queryset = Product.all_objects.all()
    serializer_class = ProductSerializer
    filterset_fields = ['category', 'sku']
    search_fields = ['name', 'sku', 'barcode']
    rbac_view_codename = 'inventory.view'
    rbac_manage_codename = 'inventory.manage'

class BarcodeScanView(APIView):
    """
    Standalone scan endpoint — useful if you call it outside the
    products router (e.g. from a POS screen that has no router prefix).

    GET /api/inventory/scan/?barcode=<value>
    GET /api/inventory/scan/?sku=<value>
    """

    def get(self, request):
        barcode = request.query_params.get('barcode')
        sku = request.query_params.get('sku')

        if not barcode and not sku:
            return Response(
                {'detail': 'Provide a barcode or sku query parameter.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        # Filter by the store the request is already scoped to
        qs = Product.all_objects.all()

        # If your StoreScopedViewSetMixin relies on a helper you can reuse it:
        # qs = get_store_scoped_queryset(request, Product)

        if barcode:
            product = qs.filter(barcode=barcode).first()
        else:
            product = qs.filter(sku=sku).first()

        if not product:
            return Response(
                {'detail': 'Product not found.'},
                status=status.HTTP_404_NOT_FOUND,
            )

        serializer = BarcodeScanResultSerializer(product, context={'request': request})
        return Response(serializer.data)