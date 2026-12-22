import secrets
from unittest.mock import Mock, patch

import pytest
from django.contrib.sessions.middleware import SessionMiddleware
from django.http import HttpRequest, HttpResponse
from django.test import Client, RequestFactory, override_settings

from accounts.models import SocialAccount, User
from accounts.views import SocialAuthCallbackView

GOOGLE_SETTINGS = {
    "SOCIAL_AUTH_GOOGLE_KEY": "test-client-id",
    "SOCIAL_AUTH_GOOGLE_SECRET": "test-secret",
}

START_URL = "/api/auth/social/google/"
CALLBACK_URL = "/api/auth/social/google/callback/"


def _mock_token_response(access_token: str | None = None) -> Mock:
    if access_token is None:
        access_token = secrets.token_urlsafe(16)
    response = Mock()
    response.ok = True
    response.json.return_value = {"access_token": access_token}
    return response


def _mock_userinfo_response(email: str, provider_id: str) -> Mock:
    response = Mock()
    response.ok = True
    response.json.return_value = {"email": email, "id": provider_id}
    return response


def _dummy_get_response(_req: HttpRequest) -> HttpResponse:
    return HttpResponse()


def _make_request_with_session(path: str, state: str) -> HttpRequest:
    """Crea un request con sesión configurada para probar la vista de callback."""
    factory = RequestFactory()
    request: HttpRequest = factory.get(path)
    middleware = SessionMiddleware(get_response=_dummy_get_response)
    middleware.process_request(request)
    request.session["social_oauth_state_google"] = state
    request.session.save()
    return request


@pytest.mark.django_db
@override_settings(**GOOGLE_SETTINGS)
def test_social_start_redirects_to_provider(client: Client) -> None:
    response = client.get(START_URL, follow=False)

    assert response.status_code == 302
    location = response.headers["Location"]
    assert "accounts.google.com/o/oauth2/v2/auth" in location
    assert "client_id=test-client-id" in location
    assert "redirect_uri=" in location
    assert "state=" in location
    assert "scope=openid+email+profile" in location


@pytest.mark.django_db
@override_settings(**GOOGLE_SETTINGS)
def test_social_start_unsupported_provider_redirects_with_error(
    client: Client,
) -> None:
    response = client.get("/api/auth/social/proveedor-inexistente/", follow=False)

    assert response.status_code == 302
    assert "error=unsupported_provider" in response.headers["Location"]


@pytest.mark.django_db
@override_settings(**GOOGLE_SETTINGS)
@patch("accounts.views.requests.post")
@patch("accounts.views.requests.get")
def test_social_callback_email_registered_with_password(mock_get: Mock, mock_post: Mock) -> None:
    User.objects.create_user(
        email="existente@example.com",
        password=secrets.token_urlsafe(16),
        first_name="Existente",
    )

    mock_post.return_value = _mock_token_response()
    mock_get.return_value = _mock_userinfo_response("existente@example.com", "12345")

    request = _make_request_with_session(
        CALLBACK_URL + "?code=test-code&state=test-state", "test-state"
    )

    view = SocialAuthCallbackView.as_view()
    response = view(request, provider="google")

    assert response.status_code == 302
    assert "error=email_registered_with_password" in response.headers["Location"]
    assert User.objects.filter(email="existente@example.com").count() == 1
    assert not SocialAccount.objects.exists()


@pytest.mark.django_db
@override_settings(**GOOGLE_SETTINGS)
@patch("accounts.views.requests.post")
@patch("accounts.views.requests.get")
def test_social_callback_creates_new_user_and_social_account(
    mock_get: Mock, mock_post: Mock
) -> None:
    mock_post.return_value = _mock_token_response()
    mock_get.return_value = _mock_userinfo_response("nuevo@example.com", "67890")

    request = _make_request_with_session(
        CALLBACK_URL + "?code=test-code&state=test-state", "test-state"
    )

    view = SocialAuthCallbackView.as_view()
    response = view(request, provider="google")

    assert response.status_code == 302
    assert "social=success" in response.headers["Location"]

    user = User.objects.get(email="nuevo@example.com")
    assert not user.has_usable_password()
    assert user.first_name == ""
    assert user.last_name == ""

    social_account = SocialAccount.objects.get(proveedor="google", provider_id="67890")
    assert social_account.usuario_id == user.pk
    assert social_account.email == "nuevo@example.com"


@pytest.mark.django_db
@override_settings(**GOOGLE_SETTINGS)
@patch("accounts.views.requests.post")
@patch("accounts.views.requests.get")
def test_social_callback_existing_social_account_logs_in(mock_get: Mock, mock_post: Mock) -> None:
    existing_user = User.objects.create_user(
        email="vinculado@example.com",
        password=None,
        first_name="Vinculado",
    )
    existing_user.set_unusable_password()
    existing_user.save()

    SocialAccount.objects.create(
        usuario=existing_user,
        proveedor="google",
        provider_id="social-id-1",
        email="vinculado@example.com",
    )

    mock_post.return_value = _mock_token_response()
    mock_get.return_value = _mock_userinfo_response("vinculado@example.com", "social-id-1")

    request = _make_request_with_session(
        CALLBACK_URL + "?code=test-code&state=test-state", "test-state"
    )

    view = SocialAuthCallbackView.as_view()
    response = view(request, provider="google")

    assert response.status_code == 302
    assert "social=success" in response.headers["Location"]

    # Verificar que se creó sesión
    assert request.session["_auth_user_id"] == str(existing_user.pk)


@pytest.mark.django_db
@override_settings(**GOOGLE_SETTINGS)
@patch("accounts.views.requests.post")
@patch("accounts.views.requests.get")
def test_social_callback_invalid_state_is_rejected(mock_get: Mock, mock_post: Mock) -> None:
    mock_post.return_value = _mock_token_response()
    mock_get.return_value = _mock_userinfo_response("nuevo@example.com", "67890")

    request = _make_request_with_session(
        CALLBACK_URL + "?code=test-code&state=wrong-state", "correct-state"
    )

    view = SocialAuthCallbackView.as_view()
    response = view(request, provider="google")

    assert response.status_code == 302
    assert "error=invalid_state" in response.headers["Location"]
    assert not User.objects.filter(email="nuevo@example.com").exists()


@pytest.mark.django_db
@override_settings(**GOOGLE_SETTINGS)
def test_social_callback_missing_code_redirects_with_error(client: Client) -> None:
    response = client.get(CALLBACK_URL, follow=False)

    assert response.status_code == 302
    assert "error=missing_params" in response.headers["Location"]
