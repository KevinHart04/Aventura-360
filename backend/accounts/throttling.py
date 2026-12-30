from rest_framework.request import Request
from rest_framework.throttling import SimpleRateThrottle
from rest_framework.views import APIView


class RegisterRateThrottle(SimpleRateThrottle):
    scope = "register"

    def get_cache_key(self, request: Request, _view: APIView) -> str:
        ip = self.get_ident(request)  # ! Siempre por IP: registrarse ya inicia sesión
        return self.cache_format % {"scope": self.scope, "ident": ip}


class LoginRateThrottle(SimpleRateThrottle):
    scope = "login"

    def get_cache_key(self, request: Request, _view: APIView) -> str:
        ip = self.get_ident(request)  # ! Limita intentos de login por IP
        return self.cache_format % {"scope": self.scope, "ident": ip}


class PasswordResetRequestRateThrottle(SimpleRateThrottle):
    scope = "password_reset_request"

    def get_cache_key(self, request: Request, _view: APIView) -> str:
        ip = self.get_ident(request)  # ! Limita solicitudes de recuperación por IP
        return self.cache_format % {"scope": self.scope, "ident": ip}


class PasswordResetConfirmRateThrottle(SimpleRateThrottle):
    scope = "password_reset_confirm"

    def get_cache_key(self, request: Request, _view: APIView) -> str:
        ip = self.get_ident(request)  # ! Limita intentos de confirmación por IP
        return self.cache_format % {"scope": self.scope, "ident": ip}
