from typing import ClassVar

from django.db import IntegrityError, transaction
from rest_framework import serializers

from .models import Product
from .validators import INVALID_PRICE, validate_sku


class ProductSerializer(serializers.ModelSerializer[Product]):
    availability = serializers.SerializerMethodField()

    class Meta:
        model = Product
        fields = ("id", "name", "brand", "price", "availability")  # ! Sin el stock exacto
        read_only_fields = fields

    def get_availability(self, product: Product) -> str:
        if product.stock == 0:
            return "out_of_stock"
        if product.stock == 1:
            return "last_unit"
        return "in_stock"


class SkuField(serializers.CharField):
    def to_internal_value(self, data: str) -> str:
        return super().to_internal_value(data).upper()


class AdminProductSerializer(serializers.ModelSerializer[Product]):
    sku = SkuField(validators=[validate_sku])  # NOTE: obligatorio, aunque la base lo acepte vacío

    class Meta:
        model = Product
        fields = (
            "id",
            "sku",
            "name",
            "brand",
            "category",
            "description",
            "price",
            "stock",
            "is_active",
        )
        read_only_fields = ("is_active",)
        extra_kwargs: ClassVar = {"category": {"required": True}, "stock": {"required": True}}

    def validate_sku(self, value: str) -> str:
        current = self.instance.sku if self.instance else None
        if value == current:
            return value
        if current is not None:
            raise serializers.ValidationError("El SKU no se puede cambiar una vez cargado.")
        owner = Product.objects.filter(sku=value).first()
        if owner is not None:
            raise serializers.ValidationError(self._used_by(owner))
        return value

    def validate_stock(self, value: int) -> int:
        # Los ajustes de stock van en la HU-08, con el mismo bloqueo que al editar
        if self.instance is not None:
            raise serializers.ValidationError("El stock se carga solo al crear el producto.")
        return value

    def validate(self, attrs: dict[str, object]) -> dict[str, object]:
        errors = self._pending_errors(self.instance, attrs) if self.instance else {}
        if "is_active" in self.initial_data:
            errors["is_active"] = "Para esto usá deshabilitar o habilitar."
        if errors:
            raise serializers.ValidationError(errors)
        return attrs

    @staticmethod
    def _pending_errors(product: Product, attrs: dict[str, object]) -> dict[str, str]:
        # Un producto anterior a la HU-07 se completa la primera vez que se edita
        errors = {
            field: "Completá este dato."
            for field in ("sku", "category")
            if field not in attrs and not getattr(product, field)
        }
        if "price" not in attrs and not product.price:
            errors["price"] = INVALID_PRICE
        return errors

    def save(self, **kwargs: object) -> Product:
        sku = self.validated_data.get("sku")
        try:
            with transaction.atomic():
                return super().save(**kwargs)
        except IntegrityError as error:
            # ! Otra persona pudo guardar el mismo SKU después de validate_sku
            owner = Product.objects.filter(sku=sku).first() if sku else None
            if owner is None:
                raise
            raise serializers.ValidationError({"sku": [self._used_by(owner)]}) from error

    @staticmethod
    def _used_by(owner: Product) -> str:
        return f"Ya lo usa {owner.name}."
