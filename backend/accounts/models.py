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
