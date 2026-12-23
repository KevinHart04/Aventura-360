from django.db import models


class Product(models.Model):
    name = models.CharField("nombre", max_length=200)
    brand = models.CharField("marca", max_length=100)
    price = models.DecimalField("precio", max_digits=10, decimal_places=2)  # ! Plata: nunca float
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
