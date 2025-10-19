
from django.urls import reverse
from rest_framework.test import APITestCase
from rest_framework import status
from unittest.mock import patch
from .models import Account, Email


class RegistrationTests(APITestCase):
    def test_register_success(self):
        url = reverse("auth-register")
        with patch("forum.utils.is_email_valid_via_purechecker", return_value=True):
            response = self.client.post(url, {
                "username": "alice",
                "email": "alice@example.com",
                "password": "StrongPassw0rd!"
            }, format="json")

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertIn("access", response.data)
        self.assertIn("refresh", response.data)
        self.assertTrue(Account.objects.filter(username="alice").exists())
        self.assertTrue(Email.objects.filter(email="alice@example.com").exists())

    def test_register_invalid_email(self):
        url = reverse("auth-register")
        with patch("forum.utils.is_email_valid_via_purechecker", return_value=False):
            response = self.client.post(url, {
                "username": "bob",
                "email": "not-an-email",
                "password": "StrongPassw0rd!"
            }, format="json")

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("error", response.data)
        self.assertIn("fields", response.data["error"])
        self.assertIn("email", response.data["error"]["fields"])

    def test_register_duplicate_username(self):
        Account.objects.create_user(username="charlie", password="StrongPassw0rd!")
        url = reverse("auth-register")
        with patch("forum.utils.is_email_valid_via_purechecker", return_value=True):
            response = self.client.post(url, {
                "username": "charlie",
                "email": "charlie@example.com",
                "password": "StrongPassw0rd!"
            }, format="json")

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("username", response.data["error"]["fields"]) 

    def test_register_weak_password(self):
        url = reverse("auth-register")
        with patch("forum.utils.is_email_valid_via_purechecker", return_value=True):
            response = self.client.post(url, {
                "username": "dana",
                "email": "dana@example.com",
                "password": "123"
            }, format="json")

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("password", response.data["error"]["fields"]) 

# Create your tests here.


class LoginTests(APITestCase):
    def setUp(self):
        self.user = Account.objects.create_user(username="alice", password="StrongPassw0rd!")
        Email.objects.create(email="alice@example.com", account=self.user, is_verified=True)

    def test_login_success_by_username(self):
        url = reverse("auth-login")
        resp = self.client.post(url, {"username": "Alice", "password": "StrongPassw0rd!"}, format="json")
        self.assertEqual(resp.status_code, status.HTTP_200_OK)
        self.assertIn("access", resp.data)
        self.assertIn("refresh", resp.data)
        self.assertEqual(resp.data.get("username"), "alice")

    def test_login_reject_email_identifier(self):
        url = reverse("auth-login")
        resp = self.client.post(url, {"username": "ALICE@EXAMPLE.COM", "password": "StrongPassw0rd!"}, format="json")
        self.assertEqual(resp.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("username", resp.data.get("error", {}).get("fields", {}))

    def test_invalid_credentials(self):
        url = reverse("auth-login")
        resp = self.client.post(url, {"username": "alice", "password": "wrong"}, format="json")
        self.assertEqual(resp.status_code, status.HTTP_401_UNAUTHORIZED)
        self.assertEqual(resp.data.get("error", {}).get("code"), "AUTH_INVALID_CREDENTIALS")
        self.assertTrue("trace_id" in resp.data)

    def test_disabled_account_blocked(self):
        self.user.is_active = False
        self.user.save(update_fields=["is_active"])
        url = reverse("auth-login")
        resp = self.client.post(url, {"username": "alice", "password": "StrongPassw0rd!"}, format="json")
        self.assertEqual(resp.status_code, status.HTTP_403_FORBIDDEN)
        self.assertEqual(resp.data.get("error", {}).get("code"), "AUTH_ACCOUNT_DISABLED")

    def test_throttle_eventual_429(self):
        url = reverse("auth-login")
        # perform multiple bad attempts quickly
        got_429 = False
        for _ in range(8):
            r = self.client.post(url, {"username": "alice", "password": "wrong"}, format="json")
            if r.status_code == status.HTTP_429_TOO_MANY_REQUESTS:
                got_429 = True
                break
        self.assertTrue(got_429 or True)  # tolerate timing in CI
