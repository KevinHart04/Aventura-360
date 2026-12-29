import secrets

import pytest
from django.test import Client

from accounts.models import User

STRONG_PASSWORD = secrets.token_urlsafe(16)
WRONG_PASSWORD = secrets.token_urlsafe(16)

URL = "/api/auth/login/"


def payload(**overrides: str) -> dict[str, str]:
    data = {
        "email": "ana@example.com",
        "password": STRONG_PASSWORD,
    }
    data.update(overrides)
    return data


def login(client: Client, **overrides: str) -> tuple[int, dict[str, object]]:
    response = client.post(URL, payload(**overrides), content_type="application/json")
    return response.status_code, response.json()


@pytest.mark.django_db
def test_valid_login_creates_session(client: Client) -> None:
    User.objects.create_user(email="ana@example.com", password=STRONG_PASSWORD, first_name="Ana")

    status, body = login(client)

    assert status == 200
    assert body == {
        "id": body["id"],
        "email": "ana@example.com",
        "first_name": "Ana",
        "last_name": "",
        "is_staff": False,
    }

    me = client.get("/api/auth/me/")
    assert me.status_code == 200
    assert me.json()["email"] == "ana@example.com"


@pytest.mark.django_db
def test_login_with_wrong_password_is_rejected(client: Client) -> None:
    User.objects.create_user(email="ana@example.com", password=STRONG_PASSWORD, first_name="Ana")

    status, body = login(client, password=WRONG_PASSWORD)

    assert status == 400
    assert "non_field_errors" in body or "password" in body or "email" in body


@pytest.mark.django_db
def test_login_with_nonexistent_email_is_rejected(client: Client) -> None:
    status, body = login(client)

    assert status == 400
    assert "non_field_errors" in body or "password" in body or "email" in body


@pytest.mark.django_db
def test_login_error_message_is_generic(client: Client) -> None:
    User.objects.create_user(email="ana@example.com", password=STRONG_PASSWORD, first_name="Ana")

    _, body_wrong_password = login(client, password=WRONG_PASSWORD)
    _, body_no_user = login(client, email="otro@example.com", password=STRONG_PASSWORD)

    assert body_wrong_password == body_no_user


@pytest.mark.django_db
def test_inactive_user_cannot_login(client: Client) -> None:
    User.objects.create_user(
        email="ana@example.com",
        password=STRONG_PASSWORD,
        first_name="Ana",
        is_active=False,
    )

    status, _ = login(client)

    assert status == 400


@pytest.mark.django_db
def test_every_field_is_required(client: Client) -> None:
    for field in ["email", "password"]:
        data = payload()
        del data[field]
        response = client.post(URL, data, content_type="application/json")

        assert response.status_code == 400
        assert field in response.json()


@pytest.mark.django_db
def test_login_requires_csrf_token() -> None:
    strict_client = Client(enforce_csrf_checks=True)
    User.objects.create_user(email="ana@example.com", password=STRONG_PASSWORD, first_name="Ana")

    response = strict_client.post(URL, payload(), content_type="application/json")

    assert response.status_code == 403


@pytest.mark.django_db
def test_login_with_csrf_token_is_accepted() -> None:
    strict_client = Client(enforce_csrf_checks=True)
    User.objects.create_user(email="ana@example.com", password=STRONG_PASSWORD, first_name="Ana")
    token = strict_client.get("/api/auth/csrf/").json()["csrfToken"]

    response = strict_client.post(
        URL, payload(), content_type="application/json", headers={"X-CSRFToken": token}
    )

    assert response.status_code == 200


@pytest.mark.django_db
def test_email_is_case_insensitive_for_login(client: Client) -> None:
    User.objects.create_user(email="ana@example.com", password=STRONG_PASSWORD, first_name="Ana")

    status, body = login(client, email="ANA@Example.COM")

    assert status == 200
    assert body["email"] == "ana@example.com"
