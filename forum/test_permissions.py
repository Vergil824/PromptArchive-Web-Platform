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
    
    @classmethod
    def setUpTestData(cls):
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
        
        # MAKE THE "admin" USER A REAL ADMIN
        try:
            admin_user = get_user_model().objects.get(username="admin")
            admin_user.is_admin = True
            admin_user.save()
            
            # Move admin from Regular Users to Administrators group
            regular_users_group = Group.objects.get(name="Regular Users")
            admin_group = Group.objects.get(name="Administrators")
            
            admin_user.groups.remove(regular_users_group)
            admin_user.groups.add(admin_group)
            
        except (get_user_model().DoesNotExist, Group.DoesNotExist) as e:
            self.fail(f"Failed to set up admin user: {e}")
        
        # BAN THIS DUDE SPECIFICALLY (remove from Regular Users group)
        try:
            banned_user = get_user_model().objects.get(username="banned")
            regular_users_group = Group.objects.get(name="Regular Users")
            banned_user.groups.remove(regular_users_group)
        except (get_user_model().DoesNotExist, Group.DoesNotExist) as e:
            self.fail(f"Failed to set up banned user: {e}")
        
        # Make some sample posts to like and dislike
        post1 = {
            "title": "like me!",
            "prompt_text": "Generate something likeable",
            "contents": [{
                "type": "text",
                "text_body": "The warmest possible take",
                "model_name": "unknown",
                "tokens_used": 0,
                "cost": 0,
                "latency_ms": 0,
                "share_link": "",
            }],
        }
        
        post2 = {
            "title": "dislike me!",
            "prompt_text": "Generate something controversial",
            "contents": [{
                "type": "text",
                "text_body": "The hottest possible take",
                "model_name": "unknown",
                "tokens_used": 0,
                "cost": 0,
                "latency_ms": 0,
                "share_link": "",
            }],
        }
        
        tokens = self._login("admin", "StrongPassw0rd!")
        url = reverse("post-create")

        response = self.client.post(url, post1, format = "json", HTTP_AUTHORIZATION = f"Bearer {tokens[0]}")
        self.assertEqual(response.status_code, status.HTTP_201_CREATED, msg = f"Detail: {response.content.decode()}")
        
        response = self.client.post(url, post2, format = "json", HTTP_AUTHORIZATION = f"Bearer {tokens[0]}")
        self.assertEqual(response.status_code, status.HTTP_201_CREATED, msg = f"Detail: {response.content.decode()}")
        
        self._logout(tokens)
        

    def _create_sample_post_data(self, title="samplepost"):
        """Helper method to create consistent post data for tests"""
        return {
            "title": title,
            "prompt_text": "Generate a sample post",
            "contents": [{
                "type": "text",
                "text_body": "Hello!",
                "model_name": "unknown",
                "tokens_used": 0,
                "cost": 0,
                "latency_ms": 0,
                "share_link": "",
            }],
        }

    
    def test_admin_has_elevated_permissions(self):
        """Test that admin users have admin-level permissions that regular users don't have"""
        # Check that admin user has is_admin=True
        admin_user = get_user_model().objects.get(username="admin")
        self.assertTrue(admin_user.is_admin, "Admin user should have is_admin=True")
        
        # Check that admin user is in Administrators group
        admin_group = Group.objects.get(name="Administrators")
        self.assertIn(admin_group, admin_user.groups.all(), "Admin user should be in Administrators group")
        
        # Check that admin user is NOT in Regular Users group  
        regular_group = Group.objects.get(name="Regular Users")
        self.assertNotIn(regular_group, admin_user.groups.all(), "Admin user should not be in Regular Users group")
        
        # Verify admin has permissions that regular users don't have
        # Admin should have 'rm_post_other' permission
        self.assertTrue(admin_user.has_perm("forum.rm_post_other"), 
                       "Admin should be able to delete other users' posts")
        
        # Admin should have 'rm_comment_other_auth' permission
        self.assertTrue(admin_user.has_perm("forum.rm_comment_other_auth"), 
                       "Admin should be able to delete other users' comments")

        # Admin should have 'mk_comment_edit_other' permission
        self.assertTrue(admin_user.has_perm("forum.mk_comment_edit_other"), 
                       "Admin should be able to edit other users' comments")

        # Regular user should NOT have these permissions
        regular_user = get_user_model().objects.get(username="norman")
        self.assertFalse(regular_user.has_perm("forum.rm_post_other"),
                        "Regular user should not be able to delete other users' posts")

        self.assertFalse(regular_user.has_perm("forum.mk_comment_edit_other"), 
                        "Regular user should not be able to edit other users' comments")


    def test_admin_can_create_post(self):
        """Test that admin users can successfully create posts"""
        tokens = self._login("admin", "StrongPassw0rd!")
        
        url = reverse("post-create")
        post_data = self._create_sample_post_data("admin_test_post")
        
        response = self.client.post(url, post_data, format="json", HTTP_AUTHORIZATION=f"Bearer {tokens[0]}")
        self.assertEqual(response.status_code, status.HTTP_201_CREATED, 
                        msg=f"Admin should be able to create posts. Detail: {response.content.decode()}")
        
        self._logout(tokens)

    def test_regular_user_can_create_post(self):
        """Test that regular users can successfully create posts"""
        tokens = self._login("norman", "normalHuman1999.")
        
        url = reverse("post-create")
        post_data = self._create_sample_post_data("norman_test_post")
        
        response = self.client.post(url, post_data, format="json", HTTP_AUTHORIZATION=f"Bearer {tokens[0]}")
        self.assertEqual(response.status_code, status.HTTP_201_CREATED,
                        msg=f"Regular user should be able to create posts. Detail: {response.content.decode()}")
        
        self._logout(tokens)

    def test_banned_user_cannot_create_post(self):
        """Test that banned users (no group membership) cannot create posts"""
        tokens = self._login("banned", "banned4mcbannedface!")
        
        url = reverse("post-create")
        post_data = self._create_sample_post_data("banned_test_post")
        
        response = self.client.post(url, post_data, format="json", HTTP_AUTHORIZATION=f"Bearer {tokens[0]}")
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED,
                        msg=f"Banned user should not be able to create posts. Detail: {response.content.decode()}")
        
        self._logout(tokens)
    

    def _get_test_post(self, title):
        """Helper method to retrieve test posts created in setUp"""
        return get_object_or_404(Post, title=title)


    def test_regular_user_can_like_post(self):
        """Test that regular users can like posts created by others"""
        tokens = self._login("norman", "normalHuman1999.")
        post = self._get_test_post("like me!")
        
        url = reverse("post-like", args=[post.pk])
        response = self.client.post(url, HTTP_AUTHORIZATION=f"Bearer {tokens[0]}")
        
        self.assertEqual(response.status_code, status.HTTP_201_CREATED,
                        msg=f"Regular user should be able to like posts. Detail: {response.content.decode()}")
        
        # Verify the vote was recorded correctly
        vote_entry = Vote.objects.get(user__username="norman", post=post)
        self.assertEqual(vote_entry.value, 1, "Like vote should have value +1")
        
        self._logout(tokens)


    def test_regular_user_can_retract_like(self):
        """Test that regular users can retract their likes"""
        tokens = self._login("norman", "normalHuman1999.")
        post = self._get_test_post("like me!")
        
        # First like the post
        url = reverse("post-like", args=[post.pk])
        response = self.client.post(url, HTTP_AUTHORIZATION=f"Bearer {tokens[0]}")
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        
        # Then retract the like
        response = self.client.delete(url, HTTP_AUTHORIZATION=f"Bearer {tokens[0]}")
        self.assertEqual(response.status_code, status.HTTP_201_CREATED,
                        msg=f"Regular user should be able to retract likes. Detail: {response.content.decode()}")
        
        # Verify the vote was removed
        with self.assertRaises(Vote.DoesNotExist, msg="Vote should be deleted after retraction"):
            Vote.objects.get(user__username="norman", post=post)
        
        self._logout(tokens)


    def test_regular_user_can_dislike_post(self):
        """Test that regular users can dislike posts created by others"""
        tokens = self._login("norman", "normalHuman1999.")
        post = self._get_test_post("dislike me!")
        
        url = reverse("post-dislike", args=[post.pk])
        response = self.client.post(url, HTTP_AUTHORIZATION=f"Bearer {tokens[0]}")
        
        self.assertEqual(response.status_code, status.HTTP_201_CREATED,
                        msg=f"Regular user should be able to dislike posts. Detail: {response.content.decode()}")
        
        # Verify the vote was recorded correctly
        vote_entry = Vote.objects.get(user__username="norman", post=post)
        self.assertEqual(vote_entry.value, -1, "Dislike vote should have value -1")
        
        self._logout(tokens)


    def test_regular_user_can_retract_dislike(self):
        """Test that regular users can retract their dislikes"""
        tokens = self._login("norman", "normalHuman1999.")
        post = self._get_test_post("dislike me!")
        
        # First dislike the post
        url = reverse("post-dislike", args=[post.pk])
        response = self.client.post(url, HTTP_AUTHORIZATION=f"Bearer {tokens[0]}")
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        
        # Then retract the dislike
        response = self.client.delete(url, HTTP_AUTHORIZATION=f"Bearer {tokens[0]}")
        self.assertEqual(response.status_code, status.HTTP_201_CREATED,
                        msg=f"Regular user should be able to retract dislikes. Detail: {response.content.decode()}")
        
        # Verify the vote was removed
        with self.assertRaises(Vote.DoesNotExist, msg="Vote should be deleted after retraction"):
            Vote.objects.get(user__username="norman", post=post)
        
        self._logout(tokens)

    def test_user_can_delete_own_post(self):
        """Test that users can delete their own posts"""
        tokens = self._login("norman", "normalHuman1999.")
        
        # Create a post as norman
        url = reverse("post-create")
        post_data = self._create_sample_post_data("norman_deletable_post")
        response = self.client.post(url, post_data, format="json", HTTP_AUTHORIZATION=f"Bearer {tokens[0]}")
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        
        # Get the created post
        post_id = response.json()['id']
        
        # Delete own post
        delete_url = reverse("post-delete", args=[post_id])
        response = self.client.delete(delete_url, HTTP_AUTHORIZATION=f"Bearer {tokens[0]}")
        self.assertEqual(response.status_code, status.HTTP_200_OK,
                        msg=f"User should be able to delete their own posts. Detail: {response.content.decode()}")
        
        self._logout(tokens)

    def test_user_cannot_delete_others_post(self):
        """Test that regular users cannot delete other users' posts"""
        tokens = self._login("norman", "normalHuman1999.")
        
        # Try to delete admin's post (created in setUp)
        admin_post = self._get_test_post("like me!")
        
        delete_url = reverse("post-delete", args=[admin_post.pk])
        response = self.client.delete(delete_url, HTTP_AUTHORIZATION=f"Bearer {tokens[0]}")
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN,
                        msg=f"Regular user should not be able to delete others' posts. Detail: {response.content.decode()}")
        
        self._logout(tokens)

    def test_admin_can_delete_any_post(self):
        """Test that admin users can delete any post"""
        # First create a post as norman
        norman_tokens = self._login("norman", "normalHuman1999.")
        url = reverse("post-create")
        post_data = self._create_sample_post_data("norman_post_for_admin_deletion")
        response = self.client.post(url, post_data, format="json", HTTP_AUTHORIZATION=f"Bearer {norman_tokens[0]}")
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        post_id = response.json()['id']
        self._logout(norman_tokens)
        
        # Now admin tries to delete norman's post
        admin_tokens = self._login("admin", "StrongPassw0rd!")
        delete_url = reverse("post-delete", args=[post_id])
        response = self.client.delete(delete_url, HTTP_AUTHORIZATION=f"Bearer {admin_tokens[0]}")
        self.assertEqual(response.status_code, status.HTTP_200_OK,
                        msg=f"Admin should be able to delete any post. Detail: {response.content.decode()}")
        
        self._logout(admin_tokens)
    

    def test_banned_user_cannot_like_post(self):
        """Test that banned users (no group membership) cannot like posts"""
        tokens = self._login("banned", "banned4mcbannedface!")
        post = self._get_test_post("like me!")
        
        url = reverse("post-like", args=[post.pk])
        response = self.client.post(url, HTTP_AUTHORIZATION=f"Bearer {tokens[0]}")
        
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN,
                        msg=f"Banned user should not be able to like posts. Detail: {response.content.decode()}")
        
        self._logout(tokens)


    def test_banned_user_cannot_dislike_post(self):
        """Test that banned users (no group membership) cannot dislike posts"""
        tokens = self._login("banned", "banned4mcbannedface!")
        post = self._get_test_post("dislike me!")
        
        url = reverse("post-dislike", args=[post.pk])
        response = self.client.post(url, HTTP_AUTHORIZATION=f"Bearer {tokens[0]}")
        
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN,
                        msg=f"Banned user should not be able to dislike posts. Detail: {response.content.decode()}")
        
        self._logout(tokens)


    def test_user_can_comment_on_others_posts(self):
        """Test that users can comment on posts created by others"""
        tokens = self._login("norman", "normalHuman1999.")
        admin_post = self._get_test_post("like me!")
        
        url = reverse("comment-create", args=[admin_post.pk])
        comment_data = {"text": "This is a comment on admin's post"}
        
        response = self.client.post(url, comment_data, format="json", HTTP_AUTHORIZATION=f"Bearer {tokens[0]}")
        self.assertEqual(response.status_code, status.HTTP_201_CREATED,
                        msg=f"User should be able to comment on others' posts. Detail: {response.content.decode()}")
        
        self._logout(tokens)


    def test_user_can_delete_own_comment(self):
        """Test that users can delete their own comments"""
        tokens = self._login("norman", "normalHuman1999.")
        admin_post = self._get_test_post("like me!")
        
        # Create a comment
        url = reverse("comment-create", args=[admin_post.pk])
        comment_data = {"text": "Norman's comment to be deleted"}
        response = self.client.post(url, comment_data, format="json", HTTP_AUTHORIZATION=f"Bearer {tokens[0]}")
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        comment_id = response.json()['id']
        
        # Delete own comment
        delete_url = reverse("comment-delete", args=[comment_id])
        response = self.client.delete(delete_url, HTTP_AUTHORIZATION=f"Bearer {tokens[0]}")
        self.assertEqual(response.status_code, status.HTTP_200_OK,
                        msg=f"User should be able to delete their own comments. Detail: {response.content.decode()}")
        
        self._logout(tokens)


    def test_user_can_edit_own_comment(self):
        """Test that users can edit their own comments"""
        tokens = self._login("norman", "normalHuman1999.")
        admin_post = self._get_test_post("like me!")
        
        # Create a comment
        url = reverse("comment-create", args=[admin_post.pk])
        comment_data = {"text": "Original comment text"}
        response = self.client.post(url, comment_data, format="json", HTTP_AUTHORIZATION=f"Bearer {tokens[0]}")
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        comment_id = response.json()['id']
        
        # Edit own comment
        edit_url = reverse("comment-update", args=[comment_id])
        edit_data = {"text": "Updated comment text"}
        response = self.client.patch(edit_url, edit_data, format="json", HTTP_AUTHORIZATION=f"Bearer {tokens[0]}")
        self.assertEqual(response.status_code, status.HTTP_200_OK,
                        msg=f"User should be able to edit their own comments. Detail: {response.content.decode()}")
        
        # Verify the edit worked
        updated_comment = response.json()
        self.assertEqual(updated_comment['text'], "Updated comment text")
        
        self._logout(tokens)


    def test_user_cannot_delete_others_comments(self):
        """Test that regular users cannot delete other users' comments"""
        # First, admin creates a comment on their own post
        admin_tokens = self._login("admin", "StrongPassw0rd!")
        admin_post = self._get_test_post("like me!")
        
        url = reverse("comment-create", args=[admin_post.pk])
        comment_data = {"text": "Admin's comment"}
        response = self.client.post(url, comment_data, format="json", HTTP_AUTHORIZATION=f"Bearer {admin_tokens[0]}")
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        comment_id = response.json()['id']
        self._logout(admin_tokens)
        
        # Now norman tries to delete admin's comment
        norman_tokens = self._login("norman", "normalHuman1999.")
        delete_url = reverse("comment-delete", args=[comment_id])
        response = self.client.delete(delete_url, HTTP_AUTHORIZATION=f"Bearer {norman_tokens[0]}")
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN,
                        msg=f"Regular user should not be able to delete others' comments. Detail: {response.content.decode()}")
        
        self._logout(norman_tokens)


    def test_banned_user_cannot_create_comments(self):
        """Test that banned users cannot create comments"""
        tokens = self._login("banned", "banned4mcbannedface!")
        admin_post = self._get_test_post("like me!")
        
        url = reverse("comment-create", args=[admin_post.pk])
        comment_data = {"text": "Banned user trying to comment"}
        
        response = self.client.post(url, comment_data, format="json", HTTP_AUTHORIZATION=f"Bearer {tokens[0]}")
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN,
                        msg=f"Banned user should not be able to create comments. Detail: {response.content.decode()}")
        
        self._logout(tokens)


    def test_user_cannot_vote_on_own_posts(self):
        """Test that users cannot like or dislike their own posts"""
        tokens = self._login("norman", "normalHuman1999.")
        
        # Create a post as norman
        url = reverse("post-create")
        post_data = self._create_sample_post_data("norman_own_post")
        response = self.client.post(url, post_data, format="json", HTTP_AUTHORIZATION=f"Bearer {tokens[0]}")
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        post_id = response.json()['id']
        
        # Try to like own post - should be forbidden
        like_url = reverse("post-like", args=[post_id])
        response = self.client.post(like_url, HTTP_AUTHORIZATION=f"Bearer {tokens[0]}")
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN,
                        msg=f"User should not be able to like their own posts. Detail: {response.content.decode()}")
        
        # Try to dislike own post - should also be forbidden
        dislike_url = reverse("post-dislike", args=[post_id])
        response = self.client.post(dislike_url, HTTP_AUTHORIZATION=f"Bearer {tokens[0]}")
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN,
                        msg=f"User should not be able to dislike their own posts. Detail: {response.content.decode()}")
        
        self._logout(tokens)
