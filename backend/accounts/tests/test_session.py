import secrets

import pytest
from django.test import Client

from accounts.models import User

STRONG_PASSWORD = secrets.token_urlsafe(16)


@pytest.mark.django_db
def test_me_requires_authentication(client: Client) -> None:
    response = client.get("/api/auth/me/")

    assert response.status_code == 403


@pytest.mark.django_db
def test_me_returns_logged_in_user(client: Client) -> None:
    user = User.objects.create_user(
        email="ana@example.com", password=STRONG_PASSWORD, first_name="Ana"
    )
    client.force_login(user)

    response = client.get("/api/auth/me/")

    assert response.status_code == 200
    assert response.json() == {
        "id": user.pk,
        "email": "ana@example.com",
        "first_name": "Ana",
        "last_name": "",
    }


@pytest.mark.django_db
def test_csrf_endpoint_is_public_and_sets_cookie(client: Client) -> None:
    response = client.get("/api/auth/csrf/")

    assert response.status_code == 200
    assert isinstance(response.json()["csrfToken"], str)
    assert "csrftoken" in response.cookies


@pytest.mark.django_db
def test_create_superuser_grants_admin_flags() -> None:
    admin = User.objects.create_superuser(email="Admin@Example.com", password=STRONG_PASSWORD)

    assert admin.email == "admin@example.com"
    assert admin.is_staff
    assert admin.is_superuser


@pytest.mark.django_db
def test_create_user_requires_email() -> None:
    with pytest.raises(ValueError, match="email es obligatorio"):
        User.objects.create_user(email="", password=STRONG_PASSWORD)
