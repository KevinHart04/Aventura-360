from django.db import transaction
from django.db.models import Q, QuerySet
from rest_framework import generics, mixins, viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import ValidationError
from rest_framework.pagination import PageNumberPagination
from rest_framework.permissions import AllowAny, IsAdminUser
from rest_framework.request import Request
from rest_framework.response import Response

from .models import Product, SearchQueryRecord
from .serializers import AdminProductSerializer, ProductSerializer
from .validators import PRICE_NEEDED_TO_ENABLE


class CatalogPagination(PageNumberPagination):
    page_size = 9  # * Como el diseño: 3 filas de 3 productos


def normalize_search_term(value: str | None) -> str:
    if value is None:
        return ""
    return " ".join(value.split()).lower()[:200]


class ProductListView(generics.ListAPIView[Product]):
    permission_classes = (AllowAny,)  # ? Público: visitantes sin cuenta también ven el catálogo
    serializer_class = ProductSerializer
    pagination_class = CatalogPagination

    def get_queryset(self) -> QuerySet[Product]:
        queryset = Product.objects.filter(is_active=True)  # ! Solo los publicados
        term = normalize_search_term(self.request.query_params.get("q"))
        if not term:
            return queryset
        # * Registrar solo búsquedas reales y una vez (página 1), sin datos personales
        if self.request.query_params.get("page", "1") == "1":
            SearchQueryRecord.objects.create(term=term)
        return queryset.filter(
            Q(name__icontains=term) | Q(brand__icontains=term) | Q(description__icontains=term)
        )


class AdminPagination(PageNumberPagination):
    page_size = 20


class AdminProductViewSet(
    mixins.ListModelMixin,
    mixins.CreateModelMixin,
    mixins.RetrieveModelMixin,
    mixins.UpdateModelMixin,
    viewsets.GenericViewSet[Product],
):
    permission_classes = (IsAdminUser,)
    queryset = Product.objects.all()
    serializer_class = AdminProductSerializer
    pagination_class = AdminPagination
    # ! Sin DELETE: eliminar dejaría libre un SKU, y no se reutilizan
    http_method_names = ("get", "post", "patch", "head", "options")

    def get_queryset(self) -> QuerySet[Product]:
        queryset = super().get_queryset()
        # ! Sin el bloqueo, una edición pisa lo que otra persona cambió al mismo tiempo
        return queryset.select_for_update() if self.action == "partial_update" else queryset

    @transaction.atomic
    def partial_update(self, request: Request, *args: object, **kwargs: object) -> Response:
        return super().partial_update(request, *args, **kwargs)

    @action(detail=True, methods=["post"])
    def disable(self, request: Request, pk: str) -> Response:
        return self._set_active(active=False)

    @action(detail=True, methods=["post"])
    def enable(self, request: Request, pk: str) -> Response:
        if not self.get_object().price:
            raise ValidationError({"price": [PRICE_NEEDED_TO_ENABLE]})
        return self._set_active(active=True)

    def _set_active(self, *, active: bool) -> Response:
        product = self.get_object()
        product.is_active = active
        product.save(update_fields=["is_active"])
        return Response(self.get_serializer(product).data)
