from collections.abc import Collection
from decimal import Decimal

from django.core.validators import MinValueValidator
from django.db import models

from .validators import INVALID_PRICE, validate_sku

MAX_SEARCH_TERM_LENGTH = 200


class SearchQueryRecord(models.Model):
    term = models.CharField("término", max_length=MAX_SEARCH_TERM_LENGTH)
    searched_at = models.DateTimeField("buscado en", auto_now_add=True)

    class Meta:
        verbose_name = "búsqueda"
        verbose_name_plural = "búsquedas"
        ordering = ("-searched_at", "id")

    def __str__(self) -> str:
        return self.term


class Category(models.TextChoices):
    # TODO: sumar las que defina el equipo, estas son provisorias
    CAMPING = "camping", "Camping"
    TREKKING = "trekking", "Trekking"
    ALPINISMO = "alpinismo", "Alpinismo"


class Product(models.Model):
    # NOTE: los productos anteriores a la HU-07 no tienen SKU ni categoría hasta que se editan
    sku = models.CharField(
        "SKU", max_length=7, unique=True, null=True, blank=True, validators=[validate_sku]
    )
    name = models.CharField("nombre", max_length=200)
    brand = models.CharField("marca", max_length=100)
    # NOTE: con db_default, la versión anterior del backend puede seguir creando productos
    category = models.CharField("categoría", max_length=20, choices=Category, db_default="")
    description = models.TextField("descripción", blank=True, db_default="")
    price = models.DecimalField(  # ! Plata: nunca float
        "precio",
        max_digits=10,
        decimal_places=2,
        # NOTE: la base acepta 0 porque puede haber productos viejos con ese precio
        validators=[MinValueValidator(Decimal("0.01"), message=INVALID_PRICE)],
    )
    stock = models.PositiveIntegerField("stock", default=0)  # * 0 = agotado, 1 = última unidad
    is_active = models.BooleanField("publicado", default=True)  # ? Solo los publicados se muestran

    class Meta:
        verbose_name = "producto"
        verbose_name_plural = "productos"
        ordering = ("name", "id")  # ? El id desempata: el orden queda fijo al paginar
        constraints = (
            models.CheckConstraint(
                condition=models.Q(price__gte=0),
                name="product_price_non_negative",
            ),
        )

    def __str__(self) -> str:
        return self.name

    def clean_fields(self, exclude: Collection[str] | None = None) -> None:
        if self.sku:
            self.sku = self.sku.upper()
        super().clean_fields(exclude)
