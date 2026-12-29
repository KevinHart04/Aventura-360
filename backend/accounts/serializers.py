from django.contrib.auth import authenticate, password_validation
from django.core.exceptions import ValidationError as DjangoValidationError
from rest_framework import serializers

from .models import User


class LoginSerializer(serializers.Serializer[dict[str, str]]):
    email = serializers.EmailField(max_length=254)
    password = serializers.CharField(write_only=True)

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
