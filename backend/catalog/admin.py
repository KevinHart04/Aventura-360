from typing import TYPE_CHECKING

from django.contrib import admin

from .models import Product

if TYPE_CHECKING:  # ? Truco para mypy: el [Product] solo existe al revisar tipos
    ProductModelAdmin = admin.ModelAdmin[Product]
else:
    ProductModelAdmin = admin.ModelAdmin


@admin.register(Product)
class ProductAdmin(ProductModelAdmin):
    list_display = ("name", "brand", "price", "stock", "is_active")
    list_filter = ("is_active",)
    search_fields = ("name", "brand")
