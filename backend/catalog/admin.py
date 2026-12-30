from typing import TYPE_CHECKING

from django.contrib import admin
from django.db import IntegrityError
from django.db.models import Field
from django.forms import Field as FormField
from django.http import HttpRequest, HttpResponse

from .models import Product, SearchQueryRecord

if TYPE_CHECKING:  # ? Truco para mypy: el [Product] solo existe al revisar tipos
    ProductModelAdmin = admin.ModelAdmin[Product]
else:
    ProductModelAdmin = admin.ModelAdmin


@admin.register(Product)
class ProductAdmin(ProductModelAdmin):
    list_display = ("sku", "name", "category", "brand", "price", "stock", "is_active")
    list_filter = ("is_active", "category")
    search_fields = ("sku", "name", "brand")

    def get_readonly_fields(self, _request: HttpRequest, obj: Product | None = None) -> list[str]:
        if obj is None:
            return []
        return ["sku", "stock"] if obj.sku else ["stock"]  # El SKU se carga una sola vez

    def get_object(
        self, request: HttpRequest, object_id: str, from_field: str | None = None
    ) -> Product | None:
        product = super().get_object(request, object_id, from_field)
        if product is None or request.method != "POST":
            return product
        # ! Sin el bloqueo, una edición pisa lo que otra persona cambió al mismo tiempo
        return Product.objects.select_for_update().get(pk=product.pk)

    def changeform_view(
        self,
        request: HttpRequest,
        object_id: str | None = None,
        form_url: str = "",
        extra_context: dict[str, object] | None = None,
    ) -> HttpResponse:
        try:
            return super().changeform_view(request, object_id, form_url, extra_context)
        except IntegrityError:
            # NOTE: otra persona guardó el mismo SKU; al repetir, el formulario ya lo ve y avisa
            return super().changeform_view(request, object_id, form_url, extra_context)

    def formfield_for_dbfield(
        self, db_field: Field[object, object], request: HttpRequest, **kwargs: object
    ) -> FormField | None:
        if db_field.name == "sku":
            kwargs["required"] = True
        return super().formfield_for_dbfield(db_field, request, **kwargs)

    def has_delete_permission(self, _request: HttpRequest, _obj: Product | None = None) -> bool:
        return False  # ! Eliminar dejaría libre un SKU, y no se reutilizan


if TYPE_CHECKING:
    SearchQueryRecordModelAdmin = admin.ModelAdmin[SearchQueryRecord]
else:
    SearchQueryRecordModelAdmin = admin.ModelAdmin


@admin.register(SearchQueryRecord)
class SearchQueryRecordAdmin(SearchQueryRecordModelAdmin):
    list_display = ("term", "searched_at")
    search_fields = ("term",)
    ordering = ("-searched_at",)
    readonly_fields = ("term", "searched_at")

    def has_add_permission(self, _request: HttpRequest) -> bool:
        return False

    def has_change_permission(
        self, _request: HttpRequest, _obj: SearchQueryRecord | None = None
    ) -> bool:
        return False

    def has_delete_permission(
        self, _request: HttpRequest, _obj: SearchQueryRecord | None = None
    ) -> bool:
        return False
