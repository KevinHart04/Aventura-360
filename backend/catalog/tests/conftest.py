import pytest
from django.test import Client

from accounts.models import User


@pytest.fixture
def admin_api(client: Client) -> Client:
    admin = User.objects.create_user(email="admin@example.com", is_staff=True)
    client.force_login(admin)
    return client
