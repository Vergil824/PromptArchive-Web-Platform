# Create your views here.
from rest_framework import generics, permissions, status
from rest_framework.parsers import MultiPartParser, FormParser, JSONParser
from rest_framework.views import APIView # Added from Posts.py
from django.shortcuts import get_object_or_404 # Added from Posts.py
from django.core.cache import cache # Added from Posts.py
import requests # Added from Posts.py

from ..models import Post, Comment, Tag, Vote, AI_Model_Name # Merged from Posts.py
from ..serializers import PostSerializer, CommentSerializer, TagSerializer, PostListItemSerializer, AIModelNameSerializer # Merged from Posts.py

from rest_framework.response import Response
from rest_framework.permissions import AllowAny
from django.core.files.storage import default_storage
from django.conf import settings
import json
import uuid
from datetime import datetime

class PostListCreate(generics.ListCreateAPIView):
    serializer_class = PostSerializer
    permission_classes = [permissions.IsAuthenticatedOrReadOnly]
    # Support multipart/form-data for image uploads and JSON
    parser_classes = [MultiPartParser, FormParser, JSONParser]

    def perform_create(self, serializer):
        serializer.save(creator=self.request.user)

    def create(self, request, *args, **kwargs):
        """
        Enhanced create method that uploads images to storage and saves URLs.
        
        Expected request format:
        - For JSON without files: standard JSON payload with full contents array
        - For multipart with files: 
          * 'contents': JSON string containing array of content objects with metadata
            (type, model_name, tokens, cost, latency, share_link, image_url, text_body, etc.)
          * Image files as 'image_0', 'image_1', etc. matching the contents array indices
          
        Note: This method preserves ALL fields from the frontend 'contents' JSON and only adds
        the uploaded image URL to the appropriate content object without overwriting existing data.
        """
        # For multipart, convert QueryDict to regular dict to allow modifications
        data = dict(request.data.items()) if hasattr(request.data, 'items') else request.data.copy()
        
        # Debug logging
        print("=" * 80)
        print("POST request received")
        print("Content-Type:", request.content_type)
        print("request.data keys:", list(data.keys()))
        print("request.FILES keys:", list(request.FILES.keys()))
        
        # Handle multipart form data where 'contents' and 'tags' are JSON strings(Json stringified at the frontend)
        if 'contents' in data and isinstance(data['contents'], str):
            try:
                data['contents'] = json.loads(data['contents'])
                print(f"✓ Parsed contents JSON ({len(data['contents'])} items)")
                for idx, content in enumerate(data['contents']):
                    print(f"  Content[{idx}]: {content}")
            except json.JSONDecodeError as e:
                print(f"Failed to parse contents JSON: {e}")
                return Response(
                    {'contents': ['Invalid JSON format for contents field']},
                    status=status.HTTP_400_BAD_REQUEST
                )
        
        # Parse tags if provided as JSON string
        if 'tags' in data and isinstance(data['tags'], str):
            try:
                parsed_tags = json.loads(data['tags'])
                # If tags is empty array or null, remove it from data
                if not parsed_tags:
                    del data['tags']
                else:
                    data['tags'] = parsed_tags
            except json.JSONDecodeError as e:
                print(f"Failed to parse tags JSON: {e}")
                # If tags parse fails, just remove it (it's optional)
                del data['tags']
        
        # Upload images to Supabase Storage and get URLs
        if request.FILES:
            contents = data.get('contents', [])
            if not isinstance(contents, list):
                contents = []
            
            for key, image_file in request.FILES.items():
                print(f"Processing file: {key} -> {image_file.name}")
                
                # Validate file type
                allowed_types = ['image/jpeg', 'image/png', 'image/gif', 'image/webp']
                if image_file.content_type not in allowed_types:
                    return Response(
                        {'error': f'File type {image_file.content_type} not allowed for {key}'}, 
                        status=status.HTTP_400_BAD_REQUEST
                    )
                
                # Validate file size (5MB max)
                max_size = 5 * 1024 * 1024  # 5MB
                if image_file.size > max_size:
                    return Response(
                        {'error': f'File {key} size {image_file.size} exceeds maximum {max_size} bytes'},
                        status=status.HTTP_400_BAD_REQUEST
                    )
                
                # Extract index from key first
                index = None
                if '[' in key and ']' in key:
                    # Format: 'contents[0].image' or 'contents[0].image_file'
                    try:
                        index = int(key.split('[')[1].split(']')[0])
                    except (ValueError, IndexError):
                        pass
                elif key.startswith('image_'):
                    # Format: 'image_0'
                    try:
                        index = int(key.split('_')[1])
                    except (ValueError, IndexError):
                        pass
                
                if index is None or index >= len(contents):
                    print(f"  -> Warning: Could not determine valid content index for {key}")
                    continue
                
                if not isinstance(contents[index], dict):
                    contents[index] = {}
                
                # Check which storage backend is configured
                use_supabase = settings.USE_SUPABASE_STORAGE
                print(f"  -> Storage backend: {'Supabase' if use_supabase else 'FileSystem'}")
                
                try:
                    if use_supabase:
                        # Supabase Storage: upload file and get public URL
                        timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
                        unique_id = str(uuid.uuid4())[:8]
                        extension = image_file.name.split('.')[-1].lower()
                        filename = f"posts/{timestamp}_{unique_id}.{extension}"
                        
                        saved_name = default_storage.save(filename, image_file)
                        file_url = default_storage.url(saved_name)
                        
                        print(f"  -> ✓ Uploaded to Supabase: {saved_name}")
                        print(f"  -> ✓ Public URL: {file_url}")
                        
                        # Store public URL in image_url field (maps to output_type_image_url)
                        contents[index]['image_url'] = file_url
                        print(f"  -> ✓ Assigned Supabase URL to contents[{index}].image_url")
                    else:
                        # FileSystem Storage: save file object directly
                        # The serializer will handle saving to ImageField (output_type_image)
                        # and Django will automatically generate the URL
                        contents[index]['image_file'] = image_file
                        print(f"  -> ✓ Assigned file object to contents[{index}].image_file")
                        print(f"  -> Django will save to media folder and generate URL automatically")
                    
                except Exception as e:
                    print(f"  -> ✗ Storage upload failed: {str(e)}")
                    return Response(
                        {'error': f'Failed to upload image for {key}: {str(e)}'},
                        status=status.HTTP_500_INTERNAL_SERVER_ERROR
                    )
            
            data['contents'] = contents
        

        print("Processed data keys:", list(data.keys()))
        print("=" * 80)
        
        # Validate and create
        serializer = self.get_serializer(data=data)
        if not serializer.is_valid():
            print("Validation errors:", serializer.errors)
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
        
        self.perform_create(serializer)
        headers = self.get_success_headers(serializer.data)
        return Response(serializer.data, status=status.HTTP_201_CREATED, headers=headers)


class PostListItemsView(generics.ListAPIView):
    """Read-only list optimized for PostListItem (frontend cards)."""
    serializer_class = PostListItemSerializer
    permission_classes = [permissions.AllowAny]

    def get_queryset(self):
        return (
            Post.objects.select_related("creator")
            .prefetch_related("tags", "comments", "votes", "contents")
            .order_by("-created_at")
        )

# ---- COMMENTS ----
class CommentListCreate(generics.ListCreateAPIView):
    queryset = Comment.objects.all()
    serializer_class = CommentSerializer
    permission_classes = [permissions.IsAuthenticatedOrReadOnly]

    def perform_create(self, serializer):
        serializer.save(creator=self.request.user)


# ---- TAGS ----
class PublicTagList(generics.ListAPIView):
    """Public read-only tag list for populating tag pickers on the frontend."""
    queryset = Tag.objects.all().order_by('name')
    serializer_class = TagSerializer
    permission_classes = [AllowAny]

# Views from Posts.py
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
