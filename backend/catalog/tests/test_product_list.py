from decimal import Decimal

import pytest
from django.test import Client

from catalog.models import Product

URL = "/api/catalog/products/"


def create_product(**overrides: object) -> Product:
    data: dict[str, object] = {
        "name": "Carpa Cumbre 2P",
        "brand": "Shelter Pro",
        "price": Decimal("280000.00"),
        "stock": 5,
    }
    data.update(overrides)
    return Product.objects.create(**data)


def list_products(client: Client, page: int = 1) -> dict[str, object]:
    response = client.get(URL, {"page": page})
    assert response.status_code == 200
    body: dict[str, object] = response.json()
    return body


def results(client: Client) -> list[dict[str, object]]:
    items = list_products(client)["results"]
    assert isinstance(items, list)
    return items


@pytest.mark.django_db
def test_visitor_without_session_can_see_the_catalog(client: Client) -> None:
    create_product()

    assert len(results(client)) == 1


@pytest.mark.django_db
def test_each_product_shows_only_the_catalog_fields(client: Client) -> None:
    product = create_product()

    assert results(client) == [
        {
            "id": product.pk,
            "name": "Carpa Cumbre 2P",
            "brand": "Shelter Pro",
            "price": "280000.00",
            "availability": "in_stock",
        }
    ]


@pytest.mark.django_db
def test_unpublished_products_are_hidden(client: Client) -> None:
    create_product(name="Publicado")
    create_product(name="Oculto", is_active=False)

    assert [item["name"] for item in results(client)] == ["Publicado"]


@pytest.mark.django_db
@pytest.mark.parametrize(
    ("stock", "availability"),
    [(0, "out_of_stock"), (1, "last_unit"), (2, "in_stock")],
)
def test_availability_depends_on_stock(client: Client, stock: int, availability: str) -> None:
    create_product(stock=stock)

    assert results(client)[0]["availability"] == availability


@pytest.mark.django_db
def test_empty_catalog_returns_no_results(client: Client) -> None:
    body = list_products(client)

    assert body["count"] == 0
    assert body["results"] == []


@pytest.mark.django_db
def test_products_are_sorted_by_name(client: Client) -> None:
    for name in ("Termo", "Aislante", "Mochila"):
        create_product(name=name)

    assert [item["name"] for item in results(client)] == ["Aislante", "Mochila", "Termo"]


@pytest.mark.django_db
def test_catalog_is_paginated_nine_per_page(client: Client) -> None:
    for number in range(10):
        create_product(name=f"Producto {number}")

    first_page = list_products(client, page=1)
    second_page = list_products(client, page=2)

    assert first_page["count"] == 10
    assert isinstance(first_page["results"], list)
    assert len(first_page["results"]) == 9
    assert isinstance(second_page["results"], list)
    assert len(second_page["results"]) == 1


@pytest.mark.django_db
@pytest.mark.parametrize("method", ["post", "put", "patch", "delete"])
def test_catalog_cannot_be_modified(client: Client, method: str) -> None:
    create_product()

    response = getattr(client, method)(URL, {"name": "Hackeado"}, content_type="application/json")

    assert response.status_code == 405
    assert list(Product.objects.values_list("name", flat=True)) == ["Carpa Cumbre 2P"]
