from django.urls import include, path
from rest_framework.routers import SimpleRouter

from . import views

router = SimpleRouter()
router.register("products", views.AdminProductViewSet, basename="admin-product")

urlpatterns = [
    path("products/", views.ProductListView.as_view(), name="catalog-products"),
    path("admin/", include(router.urls)),
]
