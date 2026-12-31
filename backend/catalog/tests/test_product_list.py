from decimal import Decimal
from typing import TypedDict

import pytest
from django.test import Client

from catalog.models import Product, SearchQueryRecord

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


class SearchBody(TypedDict):
    count: int
    results: list[dict[str, object]]


def search_products(client: Client, query: str, page: int = 1) -> SearchBody:
    params: dict[str, str | int] = {"q": query, "page": page}
    response = client.get(URL, params)
    assert response.status_code == 200
    body: SearchBody = response.json()
    return body


@pytest.mark.django_db
@pytest.mark.parametrize(
    ("field", "value", "query"),
    [
        ("name", "Carpa Cumbre 2P", "carpa"),
        ("brand", "Shelter Pro", "shelter"),
        ("description", "Ideal para nieve y viento", "nieve"),
    ],
)
def test_search_matches_name_brand_or_description_case_insensitively(
    client: Client, field: str, value: str, query: str
) -> None:
    create_product(**{field: value})
    create_product(name="Linterna", brand="Luz", description="Nada que ver")

    body = search_products(client, query)

    assert body["count"] == 1
    assert [item["name"] for item in body["results"]] == ["Carpa Cumbre 2P"]


@pytest.mark.django_db
def test_search_does_not_return_inactive_products(client: Client) -> None:
    create_product(name="Carpa oculta", is_active=False)
    create_product(name="Carpa visible", is_active=True)

    body = search_products(client, "carpa")

    assert [item["name"] for item in body["results"]] == ["Carpa visible"]


@pytest.mark.django_db
def test_search_with_no_matches_returns_empty_results(client: Client) -> None:
    create_product(name="Carpa Cumbre 2P")

    body = search_products(client, "kayak")

    assert body["count"] == 0
    assert body["results"] == []


@pytest.mark.django_db
@pytest.mark.parametrize("query", ["", "   "])
def test_blank_search_returns_the_full_catalog(client: Client, query: str) -> None:
    create_product(name="Carpa")
    create_product(name="Mochila", brand="Andes")

    body = search_products(client, query)

    assert body["count"] == 2


@pytest.mark.django_db
def test_search_results_are_paginated(client: Client) -> None:
    for number in range(10):
        create_product(name=f"Carpa {number}")

    first_page = search_products(client, "carpa", page=1)
    second_page = search_products(client, "carpa", page=2)

    assert first_page["count"] == 10
    assert len(first_page["results"]) == 9
    assert len(second_page["results"]) == 1


@pytest.mark.django_db
def test_visitor_without_session_can_search(client: Client) -> None:
    create_product(name="Carpa Cumbre 2P")

    assert len(search_products(client, "carpa")["results"]) == 1


@pytest.mark.django_db
def test_search_records_normalized_term_once_on_first_page(client: Client) -> None:
    create_product(name="Carpa Cumbre 2P")

    search_products(client, "  Carpa   Cumbre  ", page=1)

    records = list(SearchQueryRecord.objects.values_list("term", flat=True))
    assert records == ["carpa cumbre"]


@pytest.mark.django_db
def test_search_includes_out_of_stock_products_with_availability(client: Client) -> None:
    create_product(name="Carpa Agotada", stock=0)
    create_product(name="Carpa Última", stock=1)

    body = search_products(client, "carpa")

    assert {item["availability"] for item in body["results"]} == {
        "out_of_stock",
        "last_unit",
    }


@pytest.mark.django_db
def test_search_matches_each_word_separately(client: Client) -> None:
    create_product(name="Carpa Cumbre 2P", brand="Montagne")
    create_product(name="Carpa Valle", brand="Montagne")

    body = search_products(client, "cumbre carpa")

    assert [item["name"] for item in body["results"]] == ["Carpa Cumbre 2P"]


@pytest.mark.django_db
def test_search_matches_words_across_different_fields(client: Client) -> None:
    create_product(name="Carpa Cumbre 2P", brand="Montagne")
    create_product(name="Carpa Valle", brand="Shelter Pro")

    body = search_products(client, "carpa montagne")

    assert [item["name"] for item in body["results"]] == ["Carpa Cumbre 2P"]


@pytest.mark.django_db
def test_search_with_null_character_is_handled_safely(client: Client) -> None:
    create_product(name="Carpa Cumbre 2P")

    first_page = search_products(client, "carpa\x00", page=1)
    second_page = client.get(URL, {"q": "carpa\x00", "page": "2"})

    assert [item["name"] for item in first_page["results"]] == ["Carpa Cumbre 2P"]
    assert second_page.status_code == 404
    assert list(SearchQueryRecord.objects.values_list("term", flat=True)) == ["carpa"]


@pytest.mark.django_db
def test_search_normalizes_control_characters(client: Client) -> None:
    create_product(name="Carpa Cumbre 2P")

    body = search_products(client, "carpa\x00\x07\n\t cumbre", page=1)

    assert [item["name"] for item in body["results"]] == ["Carpa Cumbre 2P"]
    assert list(SearchQueryRecord.objects.values_list("term", flat=True)) == ["carpa cumbre"]


@pytest.mark.django_db
def test_search_replaces_tab_between_words(client: Client) -> None:
    create_product(name="Carpa Cumbre 2P")

    body = search_products(client, "carpa\tcumbre", page=1)

    assert [item["name"] for item in body["results"]] == ["Carpa Cumbre 2P"]
    assert list(SearchQueryRecord.objects.values_list("term", flat=True)) == ["carpa cumbre"]


@pytest.mark.django_db
def test_search_does_not_record_blank_term(client: Client) -> None:
    create_product(name="Carpa Cumbre 2P")

    search_products(client, "   ", page=1)

    assert SearchQueryRecord.objects.count() == 0


@pytest.mark.django_db
@pytest.mark.parametrize("query", ["usuario@example.com", "351 555-1234"])
def test_search_does_not_record_personal_data(client: Client, query: str) -> None:
    create_product(name="Carpa Cumbre 2P")

    search_products(client, query, page=1)

    assert SearchQueryRecord.objects.count() == 0


@pytest.mark.django_db
def test_search_does_not_record_when_paginating(client: Client) -> None:
    for number in range(10):
        create_product(name=f"Carpa {number}")

    search_products(client, "carpa", page=2)

    assert SearchQueryRecord.objects.count() == 0


@pytest.mark.django_db
def test_search_record_has_no_personal_fields() -> None:
    field_names = {field.name for field in SearchQueryRecord._meta.fields}

    assert field_names == {"id", "term", "searched_at"}
