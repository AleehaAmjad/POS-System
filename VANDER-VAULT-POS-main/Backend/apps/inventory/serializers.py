from rest_framework import serializers
from .models import Category, Product


class CategorySerializer(serializers.ModelSerializer):
    class Meta:
        model = Category
        fields = '__all__'
        read_only_fields = ('store',)


class ProductSerializer(serializers.ModelSerializer):
    category_name = serializers.ReadOnlyField(source='category.name')
    image_url = serializers.SerializerMethodField()

    class Meta:
        model = Product
        fields = (
            'id',
            'store',
            'created_at',
            'updated_at',
            'name',
            'sku',
            'quantity',
            'reorder_level',
            'price',
            'gst_rate',
            'sales_tax_rate',
            'unit_cost',
            'category',
            'category_name',
            'barcode',
            'image',
            'image_url',
        )
        read_only_fields = ('store', 'id', 'created_at', 'updated_at', 'category_name', 'image_url')

    def get_image_url(self, obj):
        if not obj.image:
            return None
        request = self.context.get('request')
        if request:
            return request.build_absolute_uri(obj.image.url)
        return obj.image.url

class BarcodeScanResultSerializer(serializers.ModelSerializer):
    category_name = serializers.CharField(source='category.name', read_only=True)

    class Meta:
       model = Product
       fields = (
            'id',
            'store',
            'created_at',
            'updated_at',
            'name',
            'sku',
            'quantity',
            'reorder_level',
            'price',
            'gst_rate',
            'sales_tax_rate',
            'unit_cost',
            'category',
            'category_name',
            'barcode',
            'image',
        )
    read_only_fields = ('store', 'id', 'created_at', 'updated_at', 'category_name', 'image_url')