from collections.abc import Callable, Iterator
from concurrent.futures import Future, ThreadPoolExecutor, wait

import pytest
from django.db import connection
from django.db.models.signals import pre_save
from django.test import Client
from django.urls import reverse

from accounts.models import User
from catalog.models import Product

URL = "/api/catalog/admin/products/"
DATA: dict[str, object] = {
    "sku": "CAR-001",
    "name": "Carpa Cumbre 2P",
    "brand": "Shelter Pro",
    "category": "camping",
    "price": "280000.00",
    "stock": 5,
}


def save_from_another_connection() -> None:
    def save() -> None:
        try:
            Product.objects.create(**{**DATA, "name": "Carpa Himalaya 4P"})
        finally:
            connection.close()

    with ThreadPoolExecutor(max_workers=1) as other_admin:
        other_admin.submit(save).result(timeout=10)


@pytest.fixture
def other_admin_wins() -> Iterator[None]:
    """Otro administrador guarda CAR-001 cuando la API ya lo comprobó, justo antes de guardar."""

    def interrupt(**_kwargs: object) -> None:
        pre_save.disconnect(interrupt, sender=Product)
        save_from_another_connection()

    pre_save.connect(interrupt, sender=Product)
    yield
    pre_save.disconnect(interrupt, sender=Product)


@pytest.mark.django_db(transaction=True)
@pytest.mark.usefixtures("other_admin_wins")
def test_creating_at_the_same_time_reports_the_repeated_sku(admin_api: Client) -> None:
    response = admin_api.post(URL, DATA, content_type="application/json")

    assert response.status_code == 400
    assert response.json() == {"sku": ["Ya lo usa Carpa Himalaya 4P."]}
    assert [p["name"] for p in admin_api.get(URL).json()["results"]] == ["Carpa Himalaya 4P"]


@pytest.mark.django_db(transaction=True)
def test_completing_an_old_product_at_the_same_time_reports_the_repeated_sku(
    admin_api: Client, request: pytest.FixtureRequest
) -> None:
    old = Product.objects.create(name="Carpa Vieja", brand="Doite", price="100.00")
    request.getfixturevalue("other_admin_wins")

    response = admin_api.patch(
        f"{URL}{old.pk}/",
        {"sku": "CAR-001", "category": "camping"},
        content_type="application/json",
    )

    assert response.status_code == 400
    assert response.json() == {"sku": ["Ya lo usa Carpa Himalaya 4P."]}
    assert admin_api.get(f"{URL}{old.pk}/").json()["sku"] is None


def while_saving(edit: Callable[[], int], other_edit: Callable[[Client], int]) -> tuple[int, int]:
    """Otro administrador cambia el mismo producto justo antes de que `edit` guarde."""
    other_client = Client()
    other_client.force_login(User.objects.create_user(email="otro@example.com", is_staff=True))
    running: list[Future[int]] = []

    def run_other_edit() -> int:
        try:
            return other_edit(other_client)
        finally:
            connection.close()

    with ThreadPoolExecutor(max_workers=1) as other_admin:

        def interrupt(**_kwargs: object) -> None:
            pre_save.disconnect(interrupt, sender=Product)
            running.append(other_admin.submit(run_other_edit))
            wait(running, timeout=0.5)  # Si el producto está bloqueado, el otro espera su turno

        pre_save.connect(interrupt, sender=Product)
        try:
            status = edit()
        finally:
            pre_save.disconnect(interrupt, sender=Product)
        return status, running[0].result(timeout=10)


def patch(client: Client, product: Product, **changes: object) -> int:
    url = f"{URL}{product.pk}/"
    return client.patch(url, changes, content_type="application/json").status_code


@pytest.mark.django_db(transaction=True)
def test_editing_does_not_publish_a_product_disabled_meanwhile(admin_api: Client) -> None:
    product = Product.objects.create(**DATA)

    statuses = while_saving(
        lambda: patch(admin_api, product, name="Carpa nueva"),
        lambda other: other.post(f"{URL}{product.pk}/disable/").status_code,
    )

    assert statuses == (200, 200)
    product.refresh_from_db()
    assert (product.name, product.is_active) == ("Carpa nueva", False)


@pytest.mark.django_db(transaction=True)
def test_editing_keeps_the_price_changed_meanwhile(admin_api: Client) -> None:
    product = Product.objects.create(**DATA)

    statuses = while_saving(
        lambda: patch(admin_api, product, name="Carpa nueva"),
        lambda other: patch(other, product, price="999.00"),
    )

    assert statuses == (200, 200)
    product.refresh_from_db()
    assert (product.name, str(product.price)) == ("Carpa nueva", "999.00")


@pytest.mark.django_db(transaction=True)
def test_editing_keeps_the_stock_changed_meanwhile(admin_api: Client) -> None:
    product = Product.objects.create(**DATA)

    while_saving(
        lambda: patch(admin_api, product, name="Carpa nueva"),
        lambda _other: Product.objects.filter(pk=product.pk).update(stock=1),
    )

    product.refresh_from_db()
    assert (product.name, product.stock) == ("Carpa nueva", 1)


@pytest.mark.django_db(transaction=True)
def test_two_admins_cannot_complete_the_same_product_with_different_skus(
    admin_api: Client,
) -> None:
    product = Product.objects.create(name="Carpa Vieja", brand="Doite", price="100.00")

    statuses = while_saving(
        lambda: patch(admin_api, product, sku="CAR-010", category="camping"),
        lambda other: patch(other, product, sku="CAR-020", category="camping"),
    )

    assert statuses == (200, 400)
    product.refresh_from_db()
    assert product.sku == "CAR-010"


def form_data(**overrides: str) -> dict[str, str]:
    data = {name: str(value) for name, value in DATA.items()}
    return {**data, "description": "", "is_active": "on", **overrides}


@pytest.fixture
def superuser_client() -> Client:
    client = Client()
    client.force_login(User.objects.create_superuser(email="super@example.com"))
    return client


@pytest.mark.django_db(transaction=True)
def test_django_admin_keeps_the_stock_changed_meanwhile(superuser_client: Client) -> None:
    product = Product.objects.create(**DATA)
    url = reverse("admin:catalog_product_change", args=[product.pk])

    while_saving(
        lambda: superuser_client.post(url, form_data(name="Carpa nueva")).status_code,
        lambda _other: Product.objects.filter(pk=product.pk).update(stock=1),
    )

    product.refresh_from_db()
    assert (product.name, product.stock) == ("Carpa nueva", 1)


@pytest.mark.django_db(transaction=True)
@pytest.mark.usefixtures("other_admin_wins")
def test_django_admin_reports_a_sku_repeated_at_the_same_time(superuser_client: Client) -> None:
    response = superuser_client.post(reverse("admin:catalog_product_add"), form_data())

    assert response.status_code == 200
    assert response.context["adminform"].form.errors.keys() == {"sku"}
    assert Product.objects.get().name == "Carpa Himalaya 4P"
