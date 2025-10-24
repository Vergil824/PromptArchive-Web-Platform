from django.urls import reverse
from rest_framework.test import APITestCase
from rest_framework import status
from unittest.mock import patch
from .models import Account, Email


class RegistrationTests(APITestCase):
    @classmethod
    def setUpTestData(cls):
        from django.core.management import call_command
        call_command("setup_permission_groups")
    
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
        self.assertIn("username", response.data)
        self.assertEqual(response.data["username"], "alice")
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


class LoginTests(APITestCase):
    @classmethod
    def setUpTestData(cls):
        from django.core.management import call_command
        call_command("setup_permission_groups")
    
    def setUp(self):
        self.user = Account.objects.create_user(username="alice", password="StrongPassw0rd!")
        Email.objects.create(email="alice@example.com", account=self.user, is_verified=True)


    def test_login_success_by_username(self):
        url = reverse("auth-session")
        resp = self.client.post(url, {"username": "Alice", "password": "StrongPassw0rd!"}, format="json")
        self.assertEqual(resp.status_code, status.HTTP_200_OK)
        self.assertIn("access", resp.data)
        self.assertIn("username", resp.data)
        self.assertEqual(resp.data.get("username"), "alice")


    def test_login_reject_email_identifier(self):
        url = reverse("auth-session")
        resp = self.client.post(url, {"username": "ALICE@EXAMPLE.COM", "password": "StrongPassw0rd!"}, format="json")
        self.assertEqual(resp.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("username", resp.data.get("error", {}).get("fields", {}))


    def test_invalid_credentials(self):
        url = reverse("auth-session")
        resp = self.client.post(url, {"username": "alice", "password": "wrong"}, format="json")
        self.assertEqual(resp.status_code, status.HTTP_401_UNAUTHORIZED)
        self.assertEqual(resp.data.get("error", {}).get("code"), "AUTH_INVALID_CREDENTIALS")
        self.assertTrue("trace_id" in resp.data)


    def test_disabled_account_blocked(self):
        self.user.is_active = False
        self.user.save(update_fields=["is_active"])
        url = reverse("auth-session")
        resp = self.client.post(url, {"username": "alice", "password": "StrongPassw0rd!"}, format="json")
        self.assertEqual(resp.status_code, status.HTTP_403_FORBIDDEN)
        self.assertEqual(resp.data.get("error", {}).get("code"), "AUTH_ACCOUNT_DISABLED")


    def test_multiple_failed_login_attempts(self):
        """Test that multiple failed login attempts still return consistent error responses"""
        url = reverse("auth-session")
        # Perform multiple bad attempts - should consistently return 401
        for _ in range(5):
            response = self.client.post(url, {"username": "alice", "password": "wrong"}, format="json")
            self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)
            self.assertEqual(response.data.get("error", {}).get("code"), "AUTH_INVALID_CREDENTIALS")
            self.assertIn("trace_id", response.data)

    def test_jwt_token_structure(self):
        """Test that JWT tokens are properly structured and contain expected claims"""
        url = reverse("auth-session")
        response = self.client.post(url, {"username": "alice", "password": "StrongPassw0rd!"}, format="json")
        
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertIn("access", response.data)
        self.assertIn("username", response.data)
        
        # Access token should be a non-empty string (JWT format)
        self.assertIsInstance(response.data["access"], str)
        self.assertGreater(len(response.data["access"]), 50)  # JWT tokens are long
        
        # Response should include user info
        self.assertEqual(response.data["username"], "alice")
        self.assertIn("display_name", response.data)  # Should have display_name field

    def test_user_gets_regular_users_group_on_registration(self):
        """Test that new users are automatically assigned to Regular Users group"""
        url = reverse("auth-register")
        with patch("forum.utils.is_email_valid_via_purechecker", return_value=True):
            response = self.client.post(url, {
                "username": "newuser",
                "email": "newuser@example.com",
                "password": "StrongPassw0rd!"
            }, format="json")

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        
        # Check user was created and assigned to Regular Users group
        user = Account.objects.get(username="newuser")
        from django.contrib.auth.models import Group
        regular_users_group = Group.objects.get(name="Regular Users")
        self.assertIn(regular_users_group, user.groups.all())

    def test_logout_with_valid_token(self):
        """Test that logout works with a valid access token"""
        # First login
        login_url = reverse("auth-session")
        response = self.client.post(login_url, {"username": "alice", "password": "StrongPassw0rd!"}, format="json")
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        
        access_token = response.data["access"]
        
        # Logout (DELETE request to auth-session)
        logout_url = reverse("auth-session")
        response = self.client.delete(logout_url, HTTP_AUTHORIZATION=f"Bearer {access_token}")
        
        # Should be successful
        self.assertEqual(response.status_code, status.HTTP_200_OK)
