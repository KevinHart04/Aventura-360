import secrets
import urllib.parse
from typing import cast

import requests
from django.conf import settings
from django.contrib.auth import login
from django.http import HttpResponseRedirect
from django.middleware.csrf import get_token
from django.shortcuts import redirect
from django.utils.decorators import method_decorator
from django.views.decorators.csrf import csrf_protect, ensure_csrf_cookie
from rest_framework import status
from rest_framework.exceptions import NotAuthenticated
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import SocialAccount, User
from .serializers import LoginSerializer, RegisterSerializer, UserSerializer
from .throttling import LoginRateThrottle, RegisterRateThrottle


@method_decorator(ensure_csrf_cookie, name="dispatch")
class CsrfTokenView(APIView):
    permission_classes = (AllowAny,)

    def get(self, request: Request) -> Response:
        return Response({"csrfToken": get_token(request)})


@method_decorator(csrf_protect, name="dispatch")  # ! Sin el token CSRF, se rechaza
class RegisterView(APIView):
    permission_classes = (AllowAny,)  # ? Público: quien se registra todavía no tiene cuenta
    throttle_classes = (RegisterRateThrottle,)  # ! Máximo de cuentas por hora desde una IP

    def post(self, request: Request) -> Response:
        serializer = RegisterSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        login(request._request, user)  # * Inicia la sesión: queda logueado
        return Response(UserSerializer(user).data, status=status.HTTP_201_CREATED)


@method_decorator(csrf_protect, name="dispatch")  # ! Sin el token CSRF, se rechaza
class LoginView(APIView):
    permission_classes = (AllowAny,)  # ? Público: quien inicia sesión todavía no tiene sesión
    throttle_classes = (LoginRateThrottle,)  # ! Máximo de intentos de login por minuto desde una IP

    def post(self, request: Request) -> Response:
        serializer = LoginSerializer(data=request.data, context={"request": request})
        serializer.is_valid(raise_exception=True)
        user = serializer.user
        login(request._request, user)  # * Crea la sesión de Django y establece la cookie
        return Response(UserSerializer(user).data, status=status.HTTP_200_OK)


class MeView(APIView):
    permission_classes = (IsAuthenticated,)

    def get(self, request: Request) -> Response:
        user = request.user
        if not isinstance(user, User):  # ? Nunca pasa, pero mypy necesita saber que es un User
            raise NotAuthenticated
        return Response(UserSerializer(user).data)  # TODO HU-02: el front lo usa para el login


_PROVIDER_SESSION_KEY = "social_oauth_state_{provider}"


def _provider_config(provider: str) -> dict[str, str] | None:
    """Devuelve la configuración OAuth2 del proveedor, o None si no existe."""
    return cast(dict[str, str], settings.SOCIAL_AUTH_PROVIDERS.get(provider))


def _provider_app(provider: str) -> dict[str, str] | None:
    """Devuelve client_id y secret del proveedor desde variables de entorno."""
    keys = {
        "google": (settings.SOCIAL_AUTH_GOOGLE_KEY, settings.SOCIAL_AUTH_GOOGLE_SECRET),
        "facebook": (
            settings.SOCIAL_AUTH_FACEBOOK_KEY,
            settings.SOCIAL_AUTH_FACEBOOK_SECRET,
        ),
        "instagram": (
            settings.SOCIAL_AUTH_INSTAGRAM_KEY,
            settings.SOCIAL_AUTH_INSTAGRAM_SECRET,
        ),
    }
    credentials = keys.get(provider)
    if not credentials or not credentials[0] or not credentials[1]:
        return None
    return {"client_id": credentials[0], "secret": credentials[1]}


def _build_redirect_uri(request: Request, provider: str) -> str:
    """Construye la URL absoluta del callback para el proveedor."""
    return request.build_absolute_uri(f"/api/auth/social/{provider}/callback/")


def _session_state_key(provider: str) -> str:
    return _PROVIDER_SESSION_KEY.format(provider=provider)


def _frontend_redirect(path: str, query: str) -> HttpResponseRedirect:
    return redirect(f"{settings.FRONTEND_URL}{path}?{query}")


class SocialAuthStartView(APIView):
    """Inicia el flujo OAuth2 con el proveedor indicado.

    Redirige al navegador a la URL de autorización del proveedor con el
    parámetro state (anti-CSRF) guardado en la sesión de Django.
    """

    permission_classes = (AllowAny,)

    def get(self, request: Request, provider: str) -> HttpResponseRedirect:
        config = _provider_config(provider)
        app = _provider_app(provider)
        if not config or not app:
            return _frontend_redirect("/login", "error=unsupported_provider")

        state = secrets.token_urlsafe(32)
        request.session[_session_state_key(provider)] = state

        params = {
            "client_id": app["client_id"],
            "redirect_uri": _build_redirect_uri(request, provider),
            "scope": config["scope"],
            "state": state,
            "response_type": "code",
        }
        auth_url = f"{config['auth_url']}?{urllib.parse.urlencode(params)}"
        return redirect(auth_url)


class SocialAuthCallbackView(APIView):
    """Recibe el código de autorización del proveedor, lo intercambia por un
    token de acceso, consulta el perfil del usuario, crea o vincula la cuenta
    local y finaliza con login de Django."""

    permission_classes = (AllowAny,)

    def get(self, request: Request, provider: str) -> HttpResponseRedirect:
        init = self._init_callback(request, provider)
        if isinstance(init, HttpResponseRedirect):
            return init
        config, app, code, state = init

        state_result = self._validate_state(request, provider, state)
        if isinstance(state_result, HttpResponseRedirect):
            return state_result

        token_result = self._exchange_code_for_token(request, provider, config, app, code)
        if isinstance(token_result, HttpResponseRedirect):
            return token_result
        access_token = token_result

        userinfo_result = self._fetch_userinfo(config, access_token, provider)
        if isinstance(userinfo_result, HttpResponseRedirect):
            return userinfo_result
        userinfo = userinfo_result

        identity_result = self._extract_identity(userinfo)
        if isinstance(identity_result, HttpResponseRedirect):
            return identity_result
        email, provider_id = identity_result

        return self._process_user(request, provider, email, provider_id, userinfo)

    def _init_callback(
        self, request: Request, provider: str
    ) -> tuple[dict[str, str], dict[str, str], str, str] | HttpResponseRedirect:
        config = _provider_config(provider)
        app = _provider_app(provider)
        if not config or not app:
            return _frontend_redirect("/login", "error=unsupported_provider")

        code = request.query_params.get("code")
        state = request.query_params.get("state")
        error = request.query_params.get("error")

        if error:
            return _frontend_redirect("/login", "error=provider_rejected")

        if not code or not state:
            return _frontend_redirect("/login", "error=missing_params")

        return config, app, code, state

    def _validate_state(
        self, request: Request, provider: str, state: str
    ) -> HttpResponseRedirect | None:
        expected_state = request.session.pop(_session_state_key(provider), None)
        if not expected_state or state != expected_state:
            return _frontend_redirect("/login", "error=invalid_state")
        return None

    def _exchange_code_for_token(
        self,
        request: Request,
        provider: str,
        config: dict[str, str],
        app: dict[str, str],
        code: str,
    ) -> str | HttpResponseRedirect:
        token_data = {
            "client_id": app["client_id"],
            "client_secret": app["secret"],
            "code": code,
            "redirect_uri": _build_redirect_uri(request, provider),
            "grant_type": "authorization_code",
        }
        token_response = requests.post(config["token_url"], data=token_data, timeout=10)
        if not token_response.ok:
            return _frontend_redirect("/login", "error=token_exchange_failed")

        token_json = cast(dict[str, str], token_response.json())
        access_token = token_json.get("access_token")
        if not access_token:
            return _frontend_redirect("/login", "error=no_access_token")

        return str(access_token)

    def _fetch_userinfo(
        self, config: dict[str, str], access_token: str, provider: str
    ) -> dict[str, str] | HttpResponseRedirect:
        headers = {"Authorization": f"Bearer {access_token}"}
        userinfo_response = requests.get(
            config["userinfo_url"],
            headers=headers,
            params=self._userinfo_params(provider),
            timeout=10,
        )
        if not userinfo_response.ok:
            return _frontend_redirect("/login", "error=userinfo_failed")

        return cast(dict[str, str], userinfo_response.json())

    def _extract_identity(self, userinfo: dict[str, str]) -> tuple[str, str] | HttpResponseRedirect:
        email = (userinfo.get("email") or "").lower()
        provider_id = str(userinfo.get("id") or "")

        if not email or not provider_id:
            return _frontend_redirect("/login", "error=missing_email_or_id")

        return email, provider_id

    def _process_user(
        self,
        request: Request,
        provider: str,
        email: str,
        provider_id: str,
        userinfo: dict[str, str],
    ) -> HttpResponseRedirect:
        # Buscar usuario local por email (case-insensitive)
        try:
            user = User.objects.get(email__iexact=email)
        except User.DoesNotExist:
            user = None

        if user:
            return self._handle_existing_user(request, user, provider, provider_id)
        return self._handle_new_user(request, provider, provider_id, email, userinfo)

    def _handle_existing_user(
        self, request: Request, user: User, provider: str, provider_id: str
    ) -> HttpResponseRedirect:
        # El email ya existe: si tiene contraseña convencional, rechazar login social
        if user.has_usable_password():
            return _frontend_redirect("/login", "error=email_registered_with_password")

        # Usuario sin contraseña: verificar vinculación con este proveedor
        social_account = SocialAccount.objects.filter(
            proveedor=provider, provider_id=provider_id
        ).first()
        if social_account and social_account.usuario_id == user.pk:
            login(request._request, user)
            return _frontend_redirect("/login", "social=success")
        return _frontend_redirect("/login", "error=email_not_linked")

    def _handle_new_user(
        self,
        request: Request,
        provider: str,
        provider_id: str,
        email: str,
        userinfo: dict[str, str],
    ) -> HttpResponseRedirect:
        # Verificar si ya hay una SocialAccount con este proveedor+ID
        social_account = SocialAccount.objects.filter(
            proveedor=provider, provider_id=provider_id
        ).first()
        if social_account:
            login(request._request, social_account.usuario)
            return _frontend_redirect("/login", "social=success")

        # Crear nuevo usuario sin contraseña (solo social)
        first_name, last_name = self._extract_names(userinfo)
        user = User.objects.create_user(
            email=email,
            password=None,
            first_name=first_name,
            last_name=last_name,
        )
        user.set_unusable_password()  # ! No hay contraseña local: el proveedor la gestiona
        user.save()

        SocialAccount.objects.create(
            usuario=user,
            proveedor=provider,
            provider_id=provider_id,
            email=email,
        )

        login(request._request, user)
        return _frontend_redirect("/login", "social=success")

    def _userinfo_params(self, provider: str) -> dict[str, str]:
        if provider == "facebook":
            return {"fields": "id,email,name"}
        if provider == "instagram":
            return {"fields": "id,username,account_type"}
        return {}

    @staticmethod
    def _extract_names(userinfo: dict[str, str]) -> tuple[str, str]:
        """Extrae nombre y apellido del userinfo del proveedor."""
        name = userinfo.get("name") or ""
        parts = name.split()
        first_name = (
            userinfo.get("given_name") or userinfo.get("first_name") or (parts[0] if parts else "")
        )
        last_name = (
            userinfo.get("family_name")
            or userinfo.get("last_name")
            or (" ".join(parts[1:]) if len(parts) > 1 else "")
        )
        return first_name, last_name
