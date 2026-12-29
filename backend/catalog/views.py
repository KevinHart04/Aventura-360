from rest_framework import generics
from rest_framework.pagination import PageNumberPagination
from rest_framework.permissions import AllowAny

from .models import Product
from .serializers import ProductSerializer


class CatalogPagination(PageNumberPagination):
    page_size = 9  # * Como el diseño: 3 filas de 3 productos


class ProductListView(generics.ListAPIView[Product]):
    permission_classes = (AllowAny,)  # ? Público: visitantes sin cuenta también ven el catálogo
    queryset = Product.objects.filter(is_active=True)  # ! Solo los publicados
    serializer_class = ProductSerializer
    pagination_class = CatalogPagination
