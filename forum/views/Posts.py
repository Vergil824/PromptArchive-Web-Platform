from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status, permissions
from django.shortcuts import get_object_or_404

from ..models import Post, Vote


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
            vote.delete()
            detail = "undisliked"
        except Vote.DoesNotExist:
            detail = "no dislike to remove"
        return Response({"detail": detail}, status=status.HTTP_201_CREATED)
