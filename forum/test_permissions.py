from django.urls import reverse
from django.shortcuts import get_object_or_404

from rest_framework.test import APITestCase
from rest_framework import status
from django.contrib.auth.models import Permission, Group
from django.contrib.auth import get_user_model
from .models import Account, Email, Post, Vote
from django.contrib.auth.models import Group, Permission

from django.core.management import call_command
from django.contrib.contenttypes.models import ContentType

class PermissionsTests(APITestCase):
    def setUpTestData():
        call_command("setup_permission_groups")
    
    def _getpermission(self, model, name):
        ct = ContentType.objects.get_for_model(model)
        return Permission.objects.get(content_type = ct, codename = name)
        
    def _register(self, uname, pword, email) -> tuple[str, str]:
        '''
            Helper function that creates a new account using the given username and password
        '''
        url = reverse("auth-register")
        response = self.client.post(url, {
            "username": uname,
            "password": pword,
            "email": email,
        }, format = "json")
        
        self.assertEqual(response.status_code, status.HTTP_201_CREATED, msg = f"Detail: {response.content.decode()}")
        
        keys = response.json()
        return (keys.get("access"), keys.get("refresh"))
        
    def _login(self, uname, pword) -> tuple[str, str]:
        '''
            Logs the user in given the username and password and returns the access and refresh tokens as a tuple in that order
            to include in the header
        '''
        url = reverse("auth-session")
        response = self.client.post(url, {
            "username": uname,
            "password": pword,
        }, format = "json")
        
        self.assertEqual(response.status_code, status.HTTP_200_OK, msg = f"Detail: {response.content.decode()}")
        
        keys = response.json()
        return (keys.get("access"), keys.get("refresh"))
        
    def _logout(self, access_tokens:tuple[str, str]):
        '''
            Logs the user out as identified using the access token and refresh token.
        '''
        url = reverse("auth-session")
        response = self.client.delete(url, {
            "refresh": access_tokens[1]
        }, format = "json", HTTP_AUTHORIZATION = f"Bearer {access_tokens[0]}")
        
        
    
    def setUp(self):
        self._register("admin", "StrongPassw0rd!", "admin@admin.com")
        self._register("banned", "banned4mcbannedface!", "banned@gmail.com")
        self._register("norman", "normalHuman1999.", "norman@gmail.com")
        
        # BAN THIS DUDE SPECIFICALLY
        usr = get_user_model().objects.get(username = "banned")
        user_group = Group.objects.get(name = "Regular Users")
        usr.groups.remove(user_group)
        
        # Make some sample posts to like and dislike
        post1 = {
            "title": "like me!",
            "type": "",
            "text_body": "The warmest possible take",
            "model_name": "unknown",
            "model_version": "unknown",
            "tokens_used": 0,
            "cost": 0,
            "latency_ms": 0,
            "contents":[],
        }
        
        post2 = {
            "title": "dislike me!",
            "type": "",
            "text_body": "The hottest possible take",
            "model_name": "unknown",
            "model_version": "unknown",
            "tokens_used": 0,
            "cost": 0,
            "latency_ms": 0,
            "contents":[],
        }
        
        tokens = self._login("admin", "StrongPassw0rd!")
        url = reverse("post-create")

        response = self.client.post(url, post1, format = "json", HTTP_AUTHORIZATION = f"Bearer {tokens[0]}")
        self.assertEqual(response.status_code, status.HTTP_201_CREATED, msg = f"Detail: {response.content.decode()}")
        
        response = self.client.post(url, post2, format = "json", HTTP_AUTHORIZATION = f"Bearer {tokens[0]}")
        self.assertEqual(response.status_code, status.HTTP_201_CREATED, msg = f"Detail: {response.content.decode()}")
        
        self._logout(tokens)
        
    def test_create_post(self):
        # Login using the API rather than via django so we also get the auth
        tokens = self._login("admin", "StrongPassw0rd!")
        
        url = reverse("post-create")
        post_data = {
            "type": 'sample',
            "title": "samplepost",
            "text_body": 'Hello!',
            "model_name": 'unknown',
            "model_version": 'unknown',
            "tokens_used": 0,
            "cost": 0,
            "latency_ms": 0,
            "contents":[],
        }
        response = self.client.post(url, post_data, format = "json", HTTP_AUTHORIZATION = f"Bearer {tokens[0]}")
        self.assertEqual(response.status_code, status.HTTP_201_CREATED, msg = f"Detail: {response.content.decode()}")
        
        self._logout(tokens)
        tokens = self._login("banned", "banned4mcbannedface!")
        
        response = self.client.post(url, post_data, format = "json", HTTP_AUTHORIZATION = f"Bearer {tokens[0]}")
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED, msg = f"Detail: {response.content.decode()}")
        
    def test_liking_posts_authorized(self):
        tokens = self._login("norman", "normalHuman1999.")
        # Retrieve the posts
        post1 = get_object_or_404(Post, title = "like me!")
        post2 = get_object_or_404(Post, title = "dislike me!")

        url = reverse("post-like", args=[post1.pk])
        
        response = self.client.post(url, HTTP_AUTHORIZATION = f"Bearer {tokens[0]}")
        self.assertEqual(response.status_code, status.HTTP_201_CREATED, msg = f"Detail: {response.content.decode()}")
        
        # Check if the superuser now has a +1 on their vote entry
        vote_entry = Vote.objects.get(user__username="norman", post=post1)
        self.assertEqual(vote_entry.value, 1)
        
        # Retract the vote then check again
        response = self.client.delete(url, HTTP_AUTHORIZATION = f"Bearer {tokens[0]}")
        self.assertEqual(response.status_code, status.HTTP_201_CREATED, msg = f"Detail: {response.content.decode()}")
        
        with self.assertRaises(Vote.DoesNotExist):
            Vote.objects.get(user__username = "norman", post = post1)
            
        # Repeat the same on disliking
        url = reverse("post-dislike", args = [post2.pk])
        
        response = self.client.post(url, HTTP_AUTHORIZATION = f"Bearer {tokens[0]}")
        self.assertEqual(response.status_code, status.HTTP_201_CREATED, msg = f"Detail: {response.content.decode()}")
        
        # Check if the superuser now has a -1 on their vote entry
        vote_entry = Vote.objects.get(user__username="norman", post=post2)
        self.assertEqual(vote_entry.value, -1)
        
        # Retract the vote then check again
        response = self.client.delete(url, HTTP_AUTHORIZATION = f"Bearer {tokens[0]}")
        self.assertEqual(response.status_code, status.HTTP_201_CREATED, msg = f"Detail: {response.content.decode()}")
        
        with self.assertRaises(Vote.DoesNotExist):
            Vote.objects.get(user__username = "norman", post = post2)
        
        self._logout(tokens)