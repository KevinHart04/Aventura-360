import re

from django.core.exceptions import ValidationError

INVALID_PRICE = "El precio tiene que ser mayor que cero."
PRICE_NEEDED_TO_ENABLE = (
    "No se puede habilitar con precio 0. Editá el producto y poné uno mayor que cero."
)

# ? Falta que el equipo decida si se suman más siglas
# Para sumar una alcanza con agregarla acá, sin migración
SKU_PREFIXES = {
    "CAR": "carpa",
    "BOT": "botas",
    "MOC": "mochila",
    "TER": "termo",
    "LIN": "linterna",
    "AIS": "aislante",
}


def validate_sku(value: str) -> None:
    match = re.fullmatch(r"([A-Z]{3})-([0-9]{3})", value)
    if match is None or match[2] == "000":
        raise ValidationError("Usá 3 letras, guion y 3 números desde 001. Por ejemplo: CAR-001.")
    if match[1] not in SKU_PREFIXES:
        raise ValidationError(f"Esa sigla no existe. Usá una de estas: {', '.join(SKU_PREFIXES)}.")
