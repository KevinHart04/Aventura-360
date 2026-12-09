from django.contrib.auth import login
from django.middleware.csrf import get_token
from django.utils.decorators import method_decorator
from django.views.decorators.csrf import csrf_protect, ensure_csrf_cookie
from rest_framework import status
from rest_framework.exceptions import NotAuthenticated
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import User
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
