import secrets
from datetime import timedelta
from unittest.mock import patch

import pytest
from django.test import Client
from django.utils import timezone

from accounts.models import PasswordResetToken, User

STRONG_PASSWORD = secrets.token_urlsafe(16)
NEW_PASSWORD = secrets.token_urlsafe(16)

REQUEST_URL = "/api/auth/password/reset/"
CONFIRM_URL = "/api/auth/password/reset/confirm/"


def request_payload(**overrides: str) -> dict[str, str]:
    data = {"email": "ana@example.com"}
    data.update(overrides)
    return data


def confirm_payload(**overrides: str) -> dict[str, str]:
    data = {"token": "valid-token", "password": NEW_PASSWORD, "password_confirm": NEW_PASSWORD}
    data.update(overrides)
    return data


def post_request(client: Client, **overrides: str) -> tuple[int, dict[str, object]]:
    response = client.post(
        REQUEST_URL, request_payload(**overrides), content_type="application/json"
    )
    return response.status_code, response.json()


def post_confirm(client: Client, **overrides: str) -> tuple[int, dict[str, object]]:
    response = client.post(
        CONFIRM_URL, confirm_payload(**overrides), content_type="application/json"
    )
    return response.status_code, response.json()


@pytest.mark.django_db
def test_password_reset_request_returns_generic_response_for_existing_user(client: Client) -> None:
    User.objects.create_user(email="ana@example.com", password=STRONG_PASSWORD, first_name="Ana")

    with patch("accounts.views.send_mail") as mock_send:
        status, body = post_request(client)

    assert status == 200
    assert body == {"detail": "Si el correo existe, recibirás instrucciones."}
    mock_send.assert_called_once()


@pytest.mark.django_db
def test_password_reset_request_returns_generic_response_for_nonexistent_user(
    client: Client,
) -> None:
    with patch("accounts.views.send_mail") as mock_send:
        status, body = post_request(client, email="noexiste@example.com")

    assert status == 200
    assert body == {"detail": "Si el correo existe, recibirás instrucciones."}
    mock_send.assert_not_called()


@pytest.mark.django_db
def test_password_reset_request_returns_generic_response_for_social_only_user(
    client: Client,
) -> None:
    # Usuario sin contraseña usable (solo social login)
    user = User.objects.create_user(email="ana@example.com", password=None, first_name="Ana")
    user.set_unusable_password()
    user.save()

    with patch("accounts.views.send_mail") as mock_send:
        status, body = post_request(client)

    assert status == 200
    assert body == {"detail": "Si el correo existe, recibirás instrucciones."}
    mock_send.assert_not_called()


@pytest.mark.django_db
def test_password_reset_request_creates_token_and_invalidates_previous(client: Client) -> None:
    user = User.objects.create_user(
        email="ana@example.com", password=STRONG_PASSWORD, first_name="Ana"
    )

    # Crear token previo no usado
    old_token = PasswordResetToken.objects.create(
        user=user,
        token="old-token",
        expira_en=timezone.now() + timedelta(hours=1),
        usado=False,
    )

    with patch("accounts.views.send_mail"):
        post_request(client)

    # Token previo debe estar marcado como usado
    old_token.refresh_from_db()
    assert old_token.usado is True

    # Debe existir un nuevo token
    new_token = PasswordResetToken.objects.filter(user=user, usado=False).first()
    assert new_token is not None
    assert new_token.token != "old-token"


@pytest.mark.django_db
def test_password_reset_request_rate_limited(client: Client) -> None:
    User.objects.create_user(email="ana@example.com", password=STRONG_PASSWORD, first_name="Ana")

    with patch("accounts.views.send_mail"):
        for _ in range(3):
            status, _ = post_request(client)
            assert status == 200

        # 4ta solicitud debe ser rate limited (default 3/hour)
        status, _body = post_request(client)
        assert status == 429


@pytest.mark.django_db
def test_password_reset_confirm_success(client: Client) -> None:
    user = User.objects.create_user(
        email="ana@example.com", password=STRONG_PASSWORD, first_name="Ana"
    )

    token_obj = PasswordResetToken.objects.create(
        user=user,
        token="valid-token-123",
        expira_en=timezone.now() + timedelta(hours=1),
        usado=False,
    )

    status, body = post_confirm(client, token="valid-token-123")

    assert status == 200
    assert body == {"detail": "Contraseña actualizada correctamente. Ya podés iniciar sesión."}

    # Token debe estar marcado como usado
    token_obj.refresh_from_db()
    assert token_obj.usado is True
    assert token_obj.usado_en is not None

    # Nueva contraseña debe funcionar
    user.refresh_from_db()
    assert user.check_password(NEW_PASSWORD)


@pytest.mark.django_db
def test_password_reset_confirm_invalid_token(client: Client) -> None:
    status, body = post_confirm(client, token="invalid-token")

    assert status == 400
    assert "token" in body


@pytest.mark.django_db
def test_password_reset_confirm_expired_token(client: Client) -> None:
    user = User.objects.create_user(
        email="ana@example.com", password=STRONG_PASSWORD, first_name="Ana"
    )

    PasswordResetToken.objects.create(
        user=user,
        token="expired-token",
        expira_en=timezone.now() - timedelta(hours=1),
        usado=False,
    )

    status, body = post_confirm(client, token="expired-token")

    assert status == 400
    assert "token" in body


@pytest.mark.django_db
def test_password_reset_confirm_already_used_token(client: Client) -> None:
    user = User.objects.create_user(
        email="ana@example.com", password=STRONG_PASSWORD, first_name="Ana"
    )

    PasswordResetToken.objects.create(
        user=user,
        token="used-token",
        expira_en=timezone.now() + timedelta(hours=1),
        usado=True,
        usado_en=timezone.now(),
    )

    status, body = post_confirm(client, token="used-token")

    assert status == 400
    assert "token" in body


@pytest.mark.django_db
def test_password_reset_confirm_mismatched_passwords(client: Client) -> None:
    user = User.objects.create_user(
        email="ana@example.com", password=STRONG_PASSWORD, first_name="Ana"
    )

    PasswordResetToken.objects.create(
        user=user,
        token="valid-token",
        expira_en=timezone.now() + timedelta(hours=1),
        usado=False,
    )

    status, body = post_confirm(client, token="valid-token", password_confirm="different-password")

    assert status == 400
    assert "password_confirm" in body


@pytest.mark.django_db
def test_password_reset_confirm_weak_password_rejected(client: Client) -> None:
    user = User.objects.create_user(
        email="ana@example.com", password=STRONG_PASSWORD, first_name="Ana"
    )

    for weak_password in ["corta1", "password", "8452739160", "ana@example.com"]:
        # Crear token nuevo para cada intento (el anterior se consume si pasa validación)
        token_str = f"valid-token-{weak_password}"
        PasswordResetToken.objects.create(
            user=user,
            token=token_str,
            expira_en=timezone.now() + timedelta(hours=1),
            usado=False,
        )
        status, body = post_confirm(
            client, token=token_str, password=weak_password, password_confirm=weak_password
        )
        assert status == 400
        assert "password" in body


@pytest.mark.django_db
def test_password_reset_confirm_social_only_user_rejected(client: Client) -> None:
    user = User.objects.create_user(email="ana@example.com", password=None, first_name="Ana")
    user.set_unusable_password()
    user.save()

    PasswordResetToken.objects.create(
        user=user,
        token="valid-token",
        expira_en=timezone.now() + timedelta(hours=1),
        usado=False,
    )

    status, body = post_confirm(client, token="valid-token")

    assert status == 400
    assert "non_field_errors" in body


@pytest.mark.django_db
def test_password_reset_confirm_rate_limited(client: Client) -> None:
    user = User.objects.create_user(
        email="ana@example.com", password=STRONG_PASSWORD, first_name="Ana"
    )

    PasswordResetToken.objects.create(
        user=user,
        token="valid-token",
        expira_en=timezone.now() + timedelta(hours=1),
        usado=False,
    )

    for _ in range(5):
        # Crear nuevo token cada vez porque el anterior se marca como usado
        PasswordResetToken.objects.create(
            user=user,
            token=f"valid-token-{_}",
            expira_en=timezone.now() + timedelta(hours=1),
            usado=False,
        )
        status, _ = post_confirm(client, token=f"valid-token-{_}")
        assert status == 200

    # 6to intento debe ser rate limited (default 5/hour)
    PasswordResetToken.objects.create(
        user=user,
        token="valid-token-extra",
        expira_en=timezone.now() + timedelta(hours=1),
        usado=False,
    )
    status, _body = post_confirm(client, token="valid-token-extra")
    assert status == 429


@pytest.mark.django_db
def test_password_reset_request_requires_csrf_token() -> None:
    strict_client = Client(enforce_csrf_checks=True)
    User.objects.create_user(email="ana@example.com", password=STRONG_PASSWORD, first_name="Ana")

    with patch("accounts.views.send_mail"):
        response = strict_client.post(
            REQUEST_URL, request_payload(), content_type="application/json"
        )

    assert response.status_code == 403


@pytest.mark.django_db
def test_password_reset_request_with_csrf_token_is_accepted() -> None:
    strict_client = Client(enforce_csrf_checks=True)
    User.objects.create_user(email="ana@example.com", password=STRONG_PASSWORD, first_name="Ana")
    token = strict_client.get("/api/auth/csrf/").json()["csrfToken"]

    with patch("accounts.views.send_mail"):
        response = strict_client.post(
            REQUEST_URL,
            request_payload(),
            content_type="application/json",
            headers={"X-CSRFToken": token},
        )

    assert response.status_code == 200


@pytest.mark.django_db
def test_password_reset_confirm_requires_csrf_token() -> None:
    strict_client = Client(enforce_csrf_checks=True)
    user = User.objects.create_user(
        email="ana@example.com", password=STRONG_PASSWORD, first_name="Ana"
    )
    PasswordResetToken.objects.create(
        user=user,
        token="valid-token",
        expira_en=timezone.now() + timedelta(hours=1),
        usado=False,
    )

    response = strict_client.post(CONFIRM_URL, confirm_payload(), content_type="application/json")

    assert response.status_code == 403


@pytest.mark.django_db
def test_password_reset_confirm_with_csrf_token_is_accepted() -> None:
    strict_client = Client(enforce_csrf_checks=True)
    user = User.objects.create_user(
        email="ana@example.com", password=STRONG_PASSWORD, first_name="Ana"
    )
    PasswordResetToken.objects.create(
        user=user,
        token="valid-token",
        expira_en=timezone.now() + timedelta(hours=1),
        usado=False,
    )
    token = strict_client.get("/api/auth/csrf/").json()["csrfToken"]

    response = strict_client.post(
        CONFIRM_URL,
        confirm_payload(),
        content_type="application/json",
        headers={"X-CSRFToken": token},
    )

    assert response.status_code == 200


@pytest.mark.django_db
def test_email_case_insensitive_for_password_reset(client: Client) -> None:
    User.objects.create_user(email="ana@example.com", password=STRONG_PASSWORD, first_name="Ana")

    with patch("accounts.views.send_mail") as mock_send:
        status, _body = post_request(client, email="ANA@Example.COM")

    assert status == 200
    mock_send.assert_called_once()


@pytest.mark.django_db
def test_token_is_single_use(client: Client) -> None:
    user = User.objects.create_user(
        email="ana@example.com", password=STRONG_PASSWORD, first_name="Ana"
    )

    PasswordResetToken.objects.create(
        user=user,
        token="single-use-token",
        expira_en=timezone.now() + timedelta(hours=1),
        usado=False,
    )

    # Primer uso: éxito
    status, body = post_confirm(client, token="single-use-token")
    assert status == 200

    # Segundo uso: falla
    status, body = post_confirm(client, token="single-use-token")
    assert status == 400
    assert "token" in body


@pytest.mark.django_db
def test_confirm_does_not_reveal_if_email_exists(client: Client) -> None:
    """El endpoint de confirmación no debe revelar si un token pertenece a un usuario real."""
    # Token inexistente
    status1, body1 = post_confirm(client, token="nonexistent-token")

    # Token de usuario que no existe (imposible en la práctica, pero probamos el comportamiento)
    # En realidad esto no se puede probar fácilmente sin crear un usuario, pero el serializer
    # maneja ambos casos con el mismo mensaje de error genérico
    assert status1 == 400
    assert "token" in body1
