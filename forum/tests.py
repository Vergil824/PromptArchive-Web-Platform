from django.urls import reverse
from rest_framework.test import APITestCase
from rest_framework import status
from unittest.mock import patch
from .models import Account, Email


class RegistrationTests(APITestCase):
    def test_register_success(self):
        url = reverse("auth-register")
        with patch("forum.utils.is_email_valid_via_sweepmails", return_value=True):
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
        with patch("forum.utils.is_email_valid_via_sweepmails", return_value=False):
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
        with patch("forum.utils.is_email_valid_via_sweepmails", return_value=True):
            response = self.client.post(url, {
                "username": "charlie",
                "email": "charlie@example.com",
                "password": "StrongPassw0rd!"
            }, format="json")

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("username", response.data["error"]["fields"]) 

    def test_register_weak_password(self):
        url = reverse("auth-register")
        with patch("forum.utils.is_email_valid_via_sweepmails", return_value=True):
            response = self.client.post(url, {
                "username": "dana",
                "email": "dana@example.com",
                "password": "123"
            }, format="json")

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("password", response.data["error"]["fields"]) 

# Create your tests here.
