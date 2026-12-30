from django.urls import path

from . import views

urlpatterns = [
    path("csrf/", views.CsrfTokenView.as_view(), name="auth-csrf"),
    path("register/", views.RegisterView.as_view(), name="auth-register"),
    path("login/", views.LoginView.as_view(), name="auth-login"),
    path("logout/", views.LogoutView.as_view(), name="auth-logout"),
    path("social/<str:provider>/", views.SocialAuthStartView.as_view(), name="auth-social-start"),
    path(
        "social/<str:provider>/callback/",
        views.SocialAuthCallbackView.as_view(),
        name="auth-social-callback",
    ),
    path("me/", views.MeView.as_view(), name="auth-me"),
    path(
        "password/reset/",
        views.PasswordResetRequestView.as_view(),
        name="auth-password-reset-request",
    ),
    path(
        "password/reset/confirm/",
        views.PasswordResetConfirmView.as_view(),
        name="auth-password-reset-confirm",
    ),
]
