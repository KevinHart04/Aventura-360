import secrets
from datetime import timedelta

from django.contrib.auth import authenticate, password_validation
from django.core.exceptions import ValidationError as DjangoValidationError
from django.utils import timezone
from rest_framework import serializers

from .models import PasswordResetToken, User


class LoginSerializer(serializers.Serializer[dict[str, str]]):
    email = serializers.EmailField(max_length=254)
    password = serializers.CharField(write_only=True, trim_whitespace=False)

    _user: User | None = None

    def validate_email(self, value: str) -> str:
        return value.lower()

    def validate(self, attrs: dict[str, str]) -> dict[str, str]:
        request = self.context.get("request")
        user = authenticate(request, email=attrs["email"], password=attrs["password"])
        if user is None or not user.is_active:
            raise serializers.ValidationError("Credenciales inválidas.")
        self._user = user
        return attrs

    @property
    def user(self) -> User:
        if self._user is None:
            msg = "Serializer no validado o credenciales inválidas"
            raise AssertionError(msg)
        return self._user


class UserSerializer(serializers.ModelSerializer[User]):
    class Meta:
        model = User
        fields = ("id", "email", "first_name", "last_name", "is_staff")
        read_only_fields = fields


class RegisterSerializer(serializers.ModelSerializer[User]):
    email = serializers.EmailField(max_length=254)  # ? El "repetido" lo revisamos nosotros abajo
    password = serializers.CharField(write_only=True, trim_whitespace=False)  # ! Nunca se devuelve

    class Meta:
        model = User
        fields = ("email", "first_name", "last_name", "password")

    def validate_email(self, value: str) -> str:
        email = value.lower()
        if User.objects.filter(email__iexact=email).exists():
            raise serializers.ValidationError("Ya existe una cuenta con este correo.")
        return email

    def validate(self, attrs: dict[str, str]) -> dict[str, str]:
        candidate = User(  # ? Usuario de mentira, solo para comparar la contraseña con sus datos
            email=attrs["email"],
            first_name=attrs["first_name"],
            last_name=attrs["last_name"],
        )
        try:
            password_validation.validate_password(attrs["password"], user=candidate)
        except DjangoValidationError as error:
            raise serializers.ValidationError({"password": list(error.messages)}) from error
        return attrs

    def create(self, validated_data: dict[str, str]) -> User:
        return User.objects.create_user(**validated_data)


class PasswordResetRequestSerializer(serializers.Serializer[dict[str, str]]):
    """Serializer para solicitar restablecimiento de contraseña.

    Respuesta genérica para no revelar si el email existe.
    """

    email = serializers.EmailField(max_length=254)

    def validate_email(self, value: str) -> str:
        return value.lower()

    def create(self, validated_data: dict[str, str]) -> dict[str, str]:
        """Envía email de recuperación si el usuario existe y tiene contraseña usable."""
        email = validated_data["email"]
        try:
            user = User.objects.get(email__iexact=email)
        except User.DoesNotExist:
            # Respuesta genérica: no revelamos si el email existe
            return {}

        # Solo enviamos email si el usuario tiene contraseña usable (no solo social login)
        if not user.has_usable_password():
            return {}

        # Invalidar tokens previos no usados del usuario
        PasswordResetToken.objects.filter(user=user, usado=False).update(usado=True)

        # Crear nuevo token
        token = secrets.token_urlsafe(32)
        expira_en = timezone.now() + timedelta(hours=1)
        PasswordResetToken.objects.create(user=user, token=token, expira_en=expira_en)

        # Enviar email (implementado en la vista para acceso a request)
        self._send_reset_email(user, token)

        return {}

    def _send_reset_email(self, user: User, token: str) -> None:
        """Envía el email con el enlace de recuperación.

        Se implementa en la vista para tener acceso al request y construir
        la URL absoluta del frontend.
        """
        pass  # Se sobrescribe en la vista


class PasswordResetConfirmSerializer(serializers.Serializer[dict[str, str]]):
    """Serializer para confirmar el restablecimiento con el token."""

    token = serializers.CharField(max_length=64)
    password = serializers.CharField(write_only=True, trim_whitespace=False)
    password_confirm = serializers.CharField(write_only=True, trim_whitespace=False)

    def validate(self, attrs: dict[str, str]) -> dict[str, str]:
        token_str = attrs["token"]
        password = attrs["password"]
        password_confirm = attrs["password_confirm"]

        if password != password_confirm:
            raise serializers.ValidationError(
                {"password_confirm": ["Las contraseñas no coinciden."]}
            )

        # Verificar token primero para obtener el usuario
        try:
            reset_token = PasswordResetToken.objects.select_related("user").get(token=token_str)
        except PasswordResetToken.DoesNotExist:
            raise serializers.ValidationError({"token": ["Token inválido o expirado."]}) from None

        if not reset_token.is_valid():
            raise serializers.ValidationError({"token": ["Token inválido o expirado."]}) from None

        # Verificar que el usuario tenga contraseña usable (no solo social)
        if not reset_token.user.has_usable_password():
            raise serializers.ValidationError(
                {"non_field_errors": ["Esta cuenta usa login social. Usá ese método para entrar."]}
            )

        # Validar fortaleza de la contraseña con el email del usuario
        candidate = User(email=reset_token.user.email)
        try:
            password_validation.validate_password(password, user=candidate)
        except DjangoValidationError as error:
            raise serializers.ValidationError({"password": list(error.messages)}) from error

        # Guardar el token string para usarlo en save()
        attrs["token"] = token_str
        return attrs

    def save(self, **kwargs: object) -> dict[str, str]:
        token_str = self.validated_data["token"]
        password = self.validated_data["password"]

        reset_token = PasswordResetToken.objects.select_related("user").get(token=token_str)
        user = reset_token.user
        user.set_password(password)
        user.save(update_fields=["password"])

        reset_token.mark_used()

        return {}
