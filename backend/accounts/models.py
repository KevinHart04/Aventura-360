from typing import ClassVar

from django.contrib.auth.models import AbstractBaseUser, BaseUserManager, PermissionsMixin
from django.db import models
from django.db.models.functions import Lower
from django.utils import timezone


class UserManager(BaseUserManager["User"]):
    use_in_migrations = True

    def create_user(self, email: str, password: str | None = None, **extra: object) -> User:
        if not email:
            raise ValueError("El email es obligatorio.")
        email = self.normalize_email(email).lower()  # * "Ana@X.com" queda "ana@x.com"
        user = self.model(email=email, **extra)
        user.set_password(password)  # ! Guarda la contraseña encriptada, nunca tal cual
        user.save(using=self._db)
        return user

    def create_superuser(self, email: str, password: str | None = None, **extra: object) -> User:
        extra.setdefault("is_staff", True)
        extra.setdefault("is_superuser", True)
        return self.create_user(email, password, **extra)


class User(AbstractBaseUser, PermissionsMixin):
    email = models.EmailField("email", unique=True)
    first_name = models.CharField("nombre", max_length=150)
    last_name = models.CharField("apellido", max_length=150)
    is_active = models.BooleanField("activo", default=True)
    is_staff = models.BooleanField("staff", default=False)
    date_joined = models.DateTimeField("fecha de registro", default=timezone.now)

    objects = UserManager()

    USERNAME_FIELD = "email"  # * Se inicia sesión con el email, no con un "usuario"
    EMAIL_FIELD = "email"
    REQUIRED_FIELDS: ClassVar[list[str]] = ["first_name", "last_name"]

    class Meta:
        verbose_name = "usuario"
        verbose_name_plural = "usuarios"
        constraints = (
            models.UniqueConstraint(  # ! La base tampoco acepta "Ana@x.com" si ya está "ana@x.com"
                Lower("email"), name="user_email_case_insensitive_unique"
            ),
        )

    def __str__(self) -> str:
        return self.email


class SocialAccount(models.Model):
    """Vincula un usuario local con una cuenta de proveedor externo."""

    usuario = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name="social_accounts",
        verbose_name="usuario",
    )
    proveedor = models.CharField("proveedor", max_length=50)  # google, facebook, instagram
    provider_id = models.CharField(
        "ID del proveedor", max_length=255
    )  # ID único del proveedor externo
    email = models.EmailField("email")  # Email verificado por el proveedor
    creado_en = models.DateTimeField("fecha de vinculación", default=timezone.now)

    class Meta:
        verbose_name = "cuenta social"
        verbose_name_plural = "cuentas sociales"
        constraints = (
            models.UniqueConstraint(
                fields=["proveedor", "provider_id"],
                name="unique_social_account_per_provider",
            ),
        )

    def __str__(self) -> str:
        return f"{self.proveedor}:{self.provider_id} -> {self.usuario.email}"


class PasswordResetToken(models.Model):
    """Token de un solo uso para restablecer contraseña.

    - Se genera al solicitar recuperación y se envía por email.
    - Expira a los 60 minutos.
    - Se invalida tras usarse una vez.
    - No revela si el email existe (respuesta genérica).
    """

    user = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name="password_reset_tokens",
        verbose_name="usuario",
    )
    token = models.CharField("token", max_length=64, unique=True, db_index=True)
    creado_en = models.DateTimeField("creado en", default=timezone.now)
    expira_en = models.DateTimeField("expira en")
    usado = models.BooleanField("usado", default=False)
    usado_en = models.DateTimeField("usado en", null=True, blank=True)

    class Meta:
        verbose_name = "token de recuperación"
        verbose_name_plural = "tokens de recuperación"
        ordering = ("-creado_en",)

    def __str__(self) -> str:
        return f"Reset token for {self.user.email}"

    def is_valid(self) -> bool:
        """Verifica si el token sigue siendo válido (no expirado, no usado)."""
        return not self.usado and timezone.now() < self.expira_en

    def mark_used(self) -> None:
        """Marca el token como usado."""
        self.usado = True
        self.usado_en = timezone.now()
        self.save(update_fields=["usado", "usado_en"])
