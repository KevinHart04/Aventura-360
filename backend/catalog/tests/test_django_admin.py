import pytest
from django.test import Client
from django.urls import reverse

from accounts.models import User
from catalog.models import Product, SearchQueryRecord

ADD_URL = reverse("admin:catalog_product_add")


def change_url(product: Product) -> str:
    return reverse("admin:catalog_product_change", args=[product.pk])


def form_data(**overrides: str) -> dict[str, str]:
    return {
        "sku": "CAR-001",
        "name": "Carpa Cumbre 2P",
        "brand": "Shelter Pro",
        "category": "camping",
        "price": "280000.00",
        "stock": "5",
        "description": "",
        "is_active": "on",
        **overrides,
    }


@pytest.fixture
def superuser_client(client: Client) -> Client:
    client.force_login(User.objects.create_superuser(email="admin@example.com"))
    return client


@pytest.fixture
def product() -> Product:
    return Product.objects.create(
        sku="CAR-001", name="Carpa", brand="Doite", category="camping", price="100.00", stock=5
    )


@pytest.mark.django_db
def test_product_can_be_created(superuser_client: Client) -> None:
    response = superuser_client.post(ADD_URL, form_data())

    assert response.status_code == 302
    assert Product.objects.get().sku == "CAR-001"


@pytest.mark.django_db
@pytest.mark.parametrize("sku", ["", "CRA-001"])
def test_product_needs_a_valid_sku(superuser_client: Client, sku: str) -> None:
    superuser_client.post(ADD_URL, form_data(sku=sku))

    assert not Product.objects.exists()


@pytest.mark.django_db
def test_edit_keeps_sku_and_stock(superuser_client: Client, product: Product) -> None:
    response = superuser_client.post(
        change_url(product), form_data(sku="CAR-002", stock="99", name="Carpa nueva")
    )

    assert response.status_code == 302
    product.refresh_from_db()
    assert (product.name, product.sku, product.stock) == ("Carpa nueva", "CAR-001", 5)


@pytest.mark.django_db
def test_old_product_can_receive_its_sku(superuser_client: Client) -> None:
    product = Product.objects.create(name="Termo", brand="Stanley", price="100.00", stock=5)

    superuser_client.post(change_url(product), form_data(sku="TER-001"))

    product.refresh_from_db()
    assert product.sku == "TER-001"


@pytest.mark.django_db
def test_products_cannot_be_deleted(superuser_client: Client, product: Product) -> None:
    url = reverse("admin:catalog_product_delete", args=[product.pk])

    assert superuser_client.post(url, {"post": "yes"}).status_code == 403
    assert Product.objects.filter(pk=product.pk).exists()


@pytest.mark.django_db
def test_lowercase_sku_is_saved_in_uppercase(superuser_client: Client) -> None:
    response = superuser_client.post(ADD_URL, form_data(sku="car-001"))

    assert response.status_code == 302
    assert Product.objects.get().sku == "CAR-001"


@pytest.mark.django_db
def test_lowercase_sku_already_used_is_rejected(superuser_client: Client, product: Product) -> None:
    response = superuser_client.post(ADD_URL, form_data(sku="car-001"))

    assert response.status_code == 200
    assert Product.objects.get() == product


@pytest.mark.django_db
def test_product_with_price_zero_cannot_be_enabled(superuser_client: Client) -> None:
    product = Product.objects.create(name="Termo", brand="Stanley", price="0.00", is_active=False)

    response = superuser_client.post(change_url(product), form_data(sku="TER-001", price="0.00"))

    assert response.context["adminform"].form.errors == {
        "price": ["El precio tiene que ser mayor que cero."]
    }
    product.refresh_from_db()
    assert not product.is_active


@pytest.mark.django_db
def test_published_products_with_price_zero_can_be_listed(superuser_client: Client) -> None:
    for name, price, is_active in [("A", "0", True), ("B", "0", False), ("C", "5", True)]:
        Product.objects.create(name=name, brand="Doite", price=price, is_active=is_active)

    response = superuser_client.get(
        reverse("admin:catalog_product_changelist"), {"price__exact": "0", "is_active__exact": "1"}
    )

    assert [product.name for product in response.context["cl"].result_list] == ["A"]


@pytest.mark.django_db
def test_search_records_cannot_be_added_or_edited_but_superuser_can_delete(
    superuser_client: Client,
) -> None:
    record = SearchQueryRecord.objects.create(term="carpa")
    base = reverse("admin:catalog_searchqueryrecord_changelist")
    change = reverse("admin:catalog_searchqueryrecord_change", args=[record.pk])
    add = reverse("admin:catalog_searchqueryrecord_add")
    delete = reverse("admin:catalog_searchqueryrecord_delete", args=[record.pk])

    assert superuser_client.get(base).status_code == 200
    assert superuser_client.get(change).status_code == 200
    assert superuser_client.post(add, {"term": "manual"}).status_code == 403
    assert superuser_client.post(change, {"term": "editado"}).status_code == 403
    record.refresh_from_db()
    assert record.term == "carpa"

    assert superuser_client.post(delete, {"post": "yes"}).status_code == 302
    assert SearchQueryRecord.objects.count() == 0
