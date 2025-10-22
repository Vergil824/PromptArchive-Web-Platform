from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status, permissions

from django.contrib.auth.decorators import login_required
from django.shortcuts import get_object_or_404

from ..models import Post, Vote
from ..permissions import can_perform


class LikePostView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, post_id: int):
        """
        Adds the given account’s like to the given post.
        Idempotent: converts an existing dislike to like.
        Returns 201 on success.
        """
        post = get_object_or_404(Post, pk=post_id)
        vote, created = Vote.objects.get_or_create(
            user=request.user, post=post, defaults={"value": 1}
        )
        if not can_perform(
                request.user.has_perm("forum.mk_like_self"),
                request.user.has_perm("forum.mk_like_other"),
                vote.user == request.user
            ):
            return Response({"detail": "User has no permission to perform this action"}, status = status.HTTP_401_UNAUTHORIZED)

        if not created and vote.value != 1:
            vote.value = 1
            vote.save(update_fields=["value"])
        return Response({"detail": "liked"}, status=status.HTTP_201_CREATED)

    def delete(self, request, post_id: int):
        """
        Removes the given account’s like from the given post.
        Returns 201 on success (idempotent if no like to remove).
        """
        post = get_object_or_404(Post, pk=post_id)
        try:
            vote = Vote.objects.get(user=request.user, post=post, value=1)
            # Check if the user has permissions to delete this
            if not can_perform(
                request.user.has_perm("forum.mk_like_self"),
                request.user.has_perm("forum.mk_like_other"),
                vote.user == request.user
            ):
                return Response({"detail": "User has no permission to perform this action"}, status = status.HTTP_401_UNAUTHORIZED)
            
            vote.delete()
            detail = "unliked"
        except Vote.DoesNotExist:
            detail = "no like to remove"
        return Response({"detail": detail}, status=status.HTTP_201_CREATED)


class DislikePostView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, post_id: int):
        """
        Adds the given account’s dislike to the given post.
        Idempotent: converts an existing like to dislike.
        Returns 201 on success.
        """
        post = get_object_or_404(Post, pk=post_id)
        vote, created = Vote.objects.get_or_create(
            user=request.user, post=post, defaults={"value": -1}
        )
        if not can_perform(
            request.user.has_perm("forum.mk_dislike_self"),
            request.user.has_perm("forum.mk_dislike_other"),
            vote.user == request.user
        ):
            return Response({"detail": "User has no permission to perform this action"}, status = status.HTTP_401_UNAUTHORIZED)
        
    
        if not created and vote.value != -1:
            vote.value = -1
            vote.save(update_fields=["value"])
        return Response({"detail": "disliked"}, status=status.HTTP_201_CREATED)

    def delete(self, request, post_id: int):
        """
        Removes the given account’s dislike from the given post.
        Returns 201 on success (idempotent if no dislike to remove).
        """
        post = get_object_or_404(Post, pk=post_id)
        
        try:
            vote = Vote.objects.get(user=request.user, post=post, value=-1)
            if not can_perform(
                request.user.has_perm("forum.mk_dislike_self"),
                request.user.has_perm("forum.mk_dislike_other"),
                vote.user == request.user
            ):
                return Response({"detail": "User has no permission to perform this action"}, status = status.HTTP_401_UNAUTHORIZED)
            

            
            vote.delete()
            detail = "undisliked"
        except Vote.DoesNotExist:
            detail = "no dislike to remove"
        return Response({"detail": detail}, status=status.HTTP_201_CREATED)
