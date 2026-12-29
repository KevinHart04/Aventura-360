import pytest
from django.db import connection
from django.test import Client

from accounts.models import User
from catalog.models import Product

URL = "/api/catalog/admin/products/"
CATALOG_URL = "/api/catalog/products/"


def product_data(**overrides: object) -> dict[str, object]:
    data: dict[str, object] = {
        "sku": "CAR-001",
        "name": "Carpa Cumbre 2P",
        "brand": "Shelter Pro",
        "category": "camping",
        "price": "280000.00",
        "stock": 5,
        "description": "Carpa liviana para dos personas.",
    }
    data.update(overrides)
    return data


@pytest.mark.django_db
def test_created_product_is_returned_and_published_in_the_catalog(admin_api: Client) -> None:
    response = admin_api.post(URL, product_data(), content_type="application/json")

    assert response.status_code == 201
    created = response.json()
    product_id = created.pop("id")
    assert created == {
        "sku": "CAR-001",
        "name": "Carpa Cumbre 2P",
        "brand": "Shelter Pro",
        "category": "camping",
        "price": "280000.00",
        "stock": 5,
        "description": "Carpa liviana para dos personas.",
        "is_active": True,
    }
    assert [item["id"] for item in admin_api.get(CATALOG_URL).json()["results"]] == [product_id]


def create(admin_api: Client, **overrides: object) -> dict[str, object]:
    response = admin_api.post(URL, product_data(**overrides), content_type="application/json")
    assert response.status_code == 201
    body: dict[str, object] = response.json()
    return body


def create_old_product(**overrides: object) -> Product:
    """Un producto cargado antes de la HU-07: sin SKU ni categoría."""
    data: dict[str, object] = {"name": "Termo Clásico", "brand": "Stanley", "price": "180000.00"}
    data.update(overrides)
    return Product.objects.create(**data)


@pytest.mark.django_db
@pytest.mark.parametrize("missing", ["sku", "name", "brand", "category", "price", "stock"])
def test_required_data_cannot_be_missing_when_creating(admin_api: Client, missing: str) -> None:
    data = product_data()
    del data[missing]

    response = admin_api.post(URL, data, content_type="application/json")

    assert response.status_code == 400
    assert list(response.json()) == [missing]


@pytest.mark.django_db
def test_description_is_optional(admin_api: Client) -> None:
    data = product_data()
    del data["description"]

    response = admin_api.post(URL, data, content_type="application/json")

    assert response.status_code == 201
    assert response.json()["description"] == ""


@pytest.mark.django_db
@pytest.mark.parametrize("prefix", ["CAR", "BOT", "MOC", "TER", "LIN", "AIS"])
def test_each_agreed_prefix_is_accepted(admin_api: Client, prefix: str) -> None:
    assert create(admin_api, sku=f"{prefix}-001")["sku"] == f"{prefix}-001"


@pytest.mark.django_db
def test_lowercase_sku_is_saved_in_uppercase(admin_api: Client) -> None:
    assert create(admin_api, sku=" car-001 ")["sku"] == "CAR-001"


@pytest.mark.django_db
@pytest.mark.parametrize(
    "sku",
    [
        "",
        None,
        "CAR001",
        "CAR-01",
        "CAR-0001",
        "CAR-000",
        "CA-001",
        "CMP-042",
        "TMP-001",
        "CRA-001",
        "CAR-\u0660\u0660\u0661",
        "CAR-001-X",
    ],
)
def test_invalid_sku_is_rejected(admin_api: Client, sku: str | None) -> None:
    response = admin_api.post(URL, product_data(sku=sku), content_type="application/json")

    assert response.status_code == 400
    assert list(response.json()) == ["sku"]


@pytest.mark.django_db
def test_repeated_sku_names_the_product_that_already_uses_it(admin_api: Client) -> None:
    create(admin_api, sku="CAR-001", name="Carpa Himalaya 4P")

    response = admin_api.post(URL, product_data(sku="car-001"), content_type="application/json")

    assert response.status_code == 400
    assert response.json() == {"sku": ["Ya lo usa Carpa Himalaya 4P."]}


@pytest.mark.django_db
@pytest.mark.parametrize(
    ("field", "value"),
    [
        ("price", "0"),
        ("price", "-1"),
        ("price", "gratis"),
        ("stock", -1),
        ("stock", 1.5),
        ("category", "pesca"),
        ("category", ""),
        ("name", "  "),
    ],
)
def test_invalid_data_is_rejected(admin_api: Client, field: str, value: object) -> None:
    response = admin_api.post(URL, product_data(**{field: value}), content_type="application/json")

    assert response.status_code == 400
    assert list(response.json()) == [field]


@pytest.mark.django_db
def test_list_includes_disabled_and_old_products(admin_api: Client) -> None:
    create(admin_api, name="Carpa")
    create_old_product(name="Aislante", is_active=False)

    body = admin_api.get(URL).json()

    assert body["count"] == 2
    assert [(p["name"], p["sku"], p["category"], p["is_active"]) for p in body["results"]] == [
        ("Aislante", None, "", False),
        ("Carpa", "CAR-001", "camping", True),
    ]


@pytest.mark.django_db
def test_list_is_paginated(admin_api: Client) -> None:
    for number in range(21):
        create_old_product(name=f"Producto {number:02}")

    assert len(admin_api.get(URL).json()["results"]) == 20
    assert len(admin_api.get(URL, {"page": 2}).json()["results"]) == 1


@pytest.mark.django_db
def test_admin_can_see_one_product(admin_api: Client) -> None:
    created = create(admin_api)

    assert admin_api.get(f"{URL}{created['id']}/").json() == created


ACTIONS = [
    ("get", ""),
    ("post", ""),
    ("get", "{id}/"),
    ("patch", "{id}/"),
    ("post", "{id}/disable/"),
    ("post", "{id}/enable/"),
]


@pytest.mark.django_db
@pytest.mark.parametrize("logged_in", [False, True])
@pytest.mark.parametrize(("method", "path"), ACTIONS)
def test_only_administrators_can_enter(
    client: Client, method: str, path: str, logged_in: bool
) -> None:
    product = create_old_product()
    if logged_in:
        client.force_login(User.objects.create_user(email="comprador@example.com"))

    url = URL + path.format(id=product.pk)
    response = getattr(client, method)(url, product_data(), content_type="application/json")

    assert response.status_code == 403
    product.refresh_from_db()
    assert (product.name, product.is_active) == ("Termo Clásico", True)
    assert Product.objects.count() == 1


def patch(
    admin_api: Client, product_id: object, **changes: object
) -> tuple[int, dict[str, object]]:
    response = admin_api.patch(f"{URL}{product_id}/", changes, content_type="application/json")
    return response.status_code, response.json()


def catalog_names(client: Client) -> list[str]:
    return [item["name"] for item in client.get(CATALOG_URL).json()["results"]]


@pytest.mark.django_db
def test_edited_data_is_saved_and_shown_in_the_catalog(admin_api: Client) -> None:
    created = create(admin_api)
    changes = {
        "name": "Carpa Himalaya 4P",
        "brand": "Doite",
        "category": "alpinismo",
        "price": "350000.50",
        "description": "",
    }

    status, _ = patch(admin_api, created["id"], **changes)

    assert status == 200
    saved = admin_api.get(f"{URL}{created['id']}/").json()
    assert saved == {**created, **changes}
    item = admin_api.get(CATALOG_URL).json()["results"][0]
    assert (item["name"], item["brand"], item["price"]) == (
        "Carpa Himalaya 4P",
        "Doite",
        "350000.50",
    )


@pytest.mark.django_db
@pytest.mark.parametrize(
    ("field", "value"),
    [("price", "0"), ("name", ""), ("brand", ""), ("category", ""), ("category", "pesca")],
)
def test_invalid_edit_is_rejected(admin_api: Client, field: str, value: str) -> None:
    created = create(admin_api)

    status, body = patch(admin_api, created["id"], **{field: value})

    assert status == 400
    assert list(body) == [field]
    assert admin_api.get(f"{URL}{created['id']}/").json() == created


@pytest.mark.django_db
def test_sku_cannot_change_once_loaded(admin_api: Client) -> None:
    created = create(admin_api, sku="CAR-001")

    status, body = patch(admin_api, created["id"], sku="CAR-002")

    assert status == 400
    assert body == {"sku": ["El SKU no se puede cambiar una vez cargado."]}


@pytest.mark.django_db
def test_edit_can_repeat_the_same_sku(admin_api: Client) -> None:
    created = create(admin_api, sku="CAR-001")

    status, body = patch(admin_api, created["id"], sku="car-001", name="Otro nombre")

    assert status == 200
    assert body["sku"] == "CAR-001"


@pytest.mark.django_db
def test_stock_cannot_be_edited(admin_api: Client) -> None:
    created = create(admin_api, stock=5)

    status, body = patch(admin_api, created["id"], stock=50)

    assert status == 400
    assert body == {"stock": ["El stock se carga solo al crear el producto."]}
    assert admin_api.get(f"{URL}{created['id']}/").json()["stock"] == 5


@pytest.mark.django_db
def test_old_product_needs_sku_and_category_to_be_edited(admin_api: Client) -> None:
    product = create_old_product()

    status, body = patch(admin_api, product.pk, name="Termo Nuevo")

    assert status == 400
    assert sorted(body) == ["category", "sku"]


@pytest.mark.django_db
def test_old_product_can_be_completed(admin_api: Client) -> None:
    product = create_old_product()

    status, body = patch(admin_api, product.pk, sku="TER-001", category="camping")

    assert status == 200
    assert (body["sku"], body["category"]) == ("TER-001", "camping")


@pytest.mark.django_db
def test_old_product_cannot_take_a_used_sku(admin_api: Client) -> None:
    create(admin_api, sku="CAR-001", name="Carpa Himalaya 4P")
    product = create_old_product()

    status, body = patch(admin_api, product.pk, sku="CAR-001", category="camping")

    assert status == 400
    assert body == {"sku": ["Ya lo usa Carpa Himalaya 4P."]}


@pytest.mark.django_db
def test_old_products_stay_on_sale_and_can_be_disabled_and_enabled(admin_api: Client) -> None:
    product = create_old_product(name="Termo Clásico")
    create_old_product(name="Linterna")
    assert catalog_names(admin_api) == ["Linterna", "Termo Clásico"]

    disabled = admin_api.post(f"{URL}{product.pk}/disable/")

    assert (disabled.status_code, disabled.json()["is_active"]) == (200, False)
    assert catalog_names(admin_api) == ["Linterna"]

    enabled = admin_api.post(f"{URL}{product.pk}/enable/")

    assert (enabled.status_code, enabled.json()["is_active"]) == (200, True)
    assert catalog_names(admin_api) == ["Linterna", "Termo Clásico"]


@pytest.mark.django_db
def test_sku_of_a_disabled_product_cannot_be_reused(admin_api: Client) -> None:
    created = create(admin_api, sku="CAR-001")
    admin_api.post(f"{URL}{created['id']}/disable/")

    response = admin_api.post(URL, product_data(sku="CAR-001"), content_type="application/json")

    assert response.status_code == 400
    assert list(response.json()) == ["sku"]


@pytest.mark.django_db
def test_products_cannot_be_deleted(admin_api: Client) -> None:
    created = create(admin_api)

    assert admin_api.delete(f"{URL}{created['id']}/").status_code == 405
    assert admin_api.get(f"{URL}{created['id']}/").status_code == 200


@pytest.mark.django_db
def test_changes_without_csrf_token_are_rejected() -> None:
    client = Client(enforce_csrf_checks=True)
    client.force_login(User.objects.create_user(email="admin@example.com", is_staff=True))

    response = client.post(URL, product_data(), content_type="application/json")

    assert response.status_code == 403
    assert Product.objects.count() == 0


@pytest.mark.django_db
def test_old_product_with_price_zero_needs_a_price_to_be_edited(admin_api: Client) -> None:
    product = create_old_product(price="0.00")
    data = {"sku": "TER-001", "category": "camping"}

    status, body = patch(admin_api, product.pk, **data)

    assert status == 400
    assert body == {"price": ["El precio tiene que ser mayor que cero."]}
    assert patch(admin_api, product.pk, **data, price="180000.00")[0] == 200


@pytest.mark.django_db
def test_is_active_is_rejected_when_creating_or_editing(admin_api: Client) -> None:
    created = create(admin_api)
    message = {"is_active": ["Para esto usá deshabilitar o habilitar."]}

    response = admin_api.post(
        URL, product_data(sku="CAR-002", is_active=False), content_type="application/json"
    )

    assert (response.status_code, response.json()) == (400, message)
    assert patch(admin_api, created["id"], is_active=False) == (400, message)


@pytest.mark.django_db
def test_code_without_category_and_description_can_still_add_products(admin_api: Client) -> None:
    """La versión anterior del backend sigue andando con la base ya migrada."""
    with connection.cursor() as cursor:
        cursor.execute(
            "INSERT INTO catalog_product (name, brand, price, stock, is_active)"
            " VALUES ('Termo', 'Stanley', 100, 1, true)"
        )

    product = admin_api.get(URL).json()["results"][0]
    assert (product["sku"], product["category"], product["description"]) == (None, "", "")


@pytest.mark.django_db
def test_product_with_price_zero_cannot_be_enabled_until_it_has_a_price(admin_api: Client) -> None:
    product = create_old_product(price="0.00", is_active=False)

    rejected = admin_api.post(f"{URL}{product.pk}/enable/")

    assert rejected.status_code == 400
    assert rejected.json() == {
        "price": [
            "No se puede habilitar con precio 0. Editá el producto y poné uno mayor que cero."
        ]
    }
    assert catalog_names(admin_api) == []

    status, _ = patch(admin_api, product.pk, sku="TER-001", category="camping", price="180000.00")
    enabled = admin_api.post(f"{URL}{product.pk}/enable/")

    assert (status, enabled.status_code) == (200, 200)
    assert catalog_names(admin_api) == ["Termo Clásico"]


@pytest.mark.django_db
def test_product_with_price_zero_can_be_disabled(admin_api: Client) -> None:
    product = create_old_product(price="0.00")

    assert admin_api.post(f"{URL}{product.pk}/disable/").status_code == 200
    assert catalog_names(admin_api) == []
