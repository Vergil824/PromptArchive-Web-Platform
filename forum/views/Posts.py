from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status, permissions, generics
from django.shortcuts import get_object_or_404
from django.core.cache import cache
import requests

from ..models import Post, Vote, AI_Model_Name
from ..serializers import AIModelNameSerializer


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


class AIModelListView(APIView):
    """
    Public endpoint that returns AI model names.
    Tries to fetch from OpenRouter API first, falls back to local database.
    """
    permission_classes = [permissions.AllowAny]
    
    def get(self, request):
        # Try to get cached data first (5 minutes cache)
        cache_key = 'openrouter_models'
        cached_data = cache.get(cache_key)
        
        if cached_data is not None:
            return Response(cached_data)
        
        # Try to fetch from OpenRouter API
        try:
            response = requests.get(
                'https://openrouter.ai/api/v1/models',
                timeout=10
            )
            response.raise_for_status()
            
            # Parse response
            data = response.json()
            models = []
            
            if 'data' in data and isinstance(data['data'], list):
                for item in data['data']:
                    if 'name' in item and isinstance(item['name'], str):
                        model_name = item['name']
                        # Extract text after colon if present
                        if ':' in model_name:
                            model_name = model_name.split(':', 1)[1].strip()
                        
                        # Create consistent format
                        models.append({
                            'name': model_name,
                        })
            
            # Cache the result for 30 minutes
            cache.set(cache_key, models, 1800)
            return Response(models)
            
        except (requests.RequestException, ValueError, KeyError) as e:
            # Fall back to local database
            queryset = AI_Model_Name.objects.all().order_by('company', 'model')
            serializer = AIModelNameSerializer(queryset, many=True)
            return Response(serializer.data)
