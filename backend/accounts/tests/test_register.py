import secrets

import pytest
from django.test import Client

from accounts.models import User

STRONG_PASSWORD = secrets.token_urlsafe(16)

URL = "/api/auth/register/"


def payload(**overrides: str) -> dict[str, str]:
    data = {
        "first_name": "Ana",
        "last_name": "Gómez",
        "email": "ana@example.com",
        "password": STRONG_PASSWORD,
    }
    data.update(overrides)
    return data


def register(client: Client, **overrides: str) -> tuple[int, dict[str, object]]:
    response = client.post(URL, payload(**overrides), content_type="application/json")
    return response.status_code, response.json()


@pytest.mark.django_db
def test_valid_registration_creates_account_and_starts_session(client: Client) -> None:
    status, body = register(client)

    assert status == 201
    assert body == {
        "id": body["id"],
        "email": "ana@example.com",
        "first_name": "Ana",
        "last_name": "Gómez",
        "is_staff": False,
    }
    me = client.get("/api/auth/me/")
    assert me.status_code == 200
    assert me.json()["email"] == "ana@example.com"


@pytest.mark.django_db
def test_password_is_stored_hashed_and_never_returned(client: Client) -> None:
    _, body = register(client)

    user = User.objects.get(email="ana@example.com")
    assert "password" not in body
    assert user.password != STRONG_PASSWORD
    assert user.check_password(STRONG_PASSWORD)


@pytest.mark.django_db
def test_email_is_saved_in_lowercase(client: Client) -> None:
    register(client, email="Ana@Example.COM")

    assert User.objects.filter(email="ana@example.com").exists()


@pytest.mark.django_db
@pytest.mark.parametrize("email", ["ana@example.com", "ANA@example.com"])
def test_duplicate_email_is_rejected_ignoring_case(client: Client, email: str) -> None:
    User.objects.create_user(email="ana@example.com", password=STRONG_PASSWORD)

    status, body = register(client, email=email)

    assert status == 400
    assert body == {"email": ["Ya existe una cuenta con este correo."]}
    assert User.objects.count() == 1


@pytest.mark.django_db
def test_invalid_email_format_is_rejected(client: Client) -> None:
    status, body = register(client, email="no-es-un-email")

    assert status == 400
    assert "email" in body
    assert not User.objects.exists()


@pytest.mark.django_db
@pytest.mark.parametrize("field", ["first_name", "last_name", "email", "password"])
def test_every_field_is_required(client: Client, field: str) -> None:
    data = payload()
    del data[field]

    response = client.post(URL, data, content_type="application/json")

    assert response.status_code == 400
    assert field in response.json()
    assert not User.objects.exists()


@pytest.mark.django_db
@pytest.mark.parametrize("field", ["first_name", "last_name"])
def test_blank_names_are_rejected(client: Client, field: str) -> None:
    status, body = register(client, **{field: "   "})

    assert status == 400
    assert field in body


@pytest.mark.django_db
@pytest.mark.parametrize(
    "password",
    [
        "corta1",  # menos de 8 caracteres
        "password",  # contraseña común
        "8452739160",  # solo números
        "ana@example.com",  # igual al email
    ],
)
def test_weak_passwords_are_rejected(client: Client, password: str) -> None:
    status, body = register(client, password=password)

    assert status == 400
    assert "password" in body
    assert not User.objects.exists()


@pytest.mark.django_db
def test_registration_requires_csrf_token() -> None:
    strict_client = Client(enforce_csrf_checks=True)

    response = strict_client.post(URL, payload(), content_type="application/json")

    assert response.status_code == 403
    assert not User.objects.exists()


@pytest.mark.django_db
def test_registration_with_csrf_token_is_accepted() -> None:
    strict_client = Client(enforce_csrf_checks=True)
    token = strict_client.get("/api/auth/csrf/").json()["csrfToken"]

    response = strict_client.post(
        URL, payload(), content_type="application/json", headers={"X-CSRFToken": token}
    )

    assert response.status_code == 201


@pytest.mark.django_db
def test_registration_is_rate_limited_per_ip(client: Client) -> None:
    for number in range(10):
        status, _ = register(client, email=f"user{number}@example.com")
        assert status == 201

    status, _ = register(client, email="user-extra@example.com")

    assert status == 429
    assert User.objects.count() == 10
