from rest_framework import generics, permissions, status
from rest_framework.parsers import MultiPartParser, FormParser, JSONParser
from rest_framework.views import APIView # Added from Posts.py
from django.shortcuts import get_object_or_404 # Added from Posts.py
from django.core.cache import cache # Added from Posts.py
from django.db.models import Q  # For search functionality
import requests # Added from Posts.py

from ..models import Post, Comment, Tag, Vote, AI_Model_Name # Merged from Posts.py
from ..serializers import PostSerializer, CommentSerializer, TagSerializer, PostListItemSerializer, AIModelNameSerializer # Merged from Posts.py
from ..permissions import can_perform
from ..pagination import PostPageNumberPagination

from rest_framework.response import Response
from rest_framework.permissions import AllowAny
from django.core.files.storage import default_storage
from django.conf import settings
import json
import uuid
from datetime import datetime


class CreatePostView(generics.CreateAPIView):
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
        
        if not request.user.has_perm("forum.mk_post"):
            return Response({"detail": "User has no permission to perform this action"}, status = status.HTTP_401_UNAUTHORIZED)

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


# queryset --> serializer(data=queryset) --> response
class PostListItemsView(generics.ListAPIView):
    """Read-only list optimized for PostListItem (frontend cards)."""
    serializer_class = PostListItemSerializer
    permission_classes = [permissions.AllowAny]
    pagination_class = PostPageNumberPagination

    def get_queryset(self):
        from django.db.models import Count, Sum, Q as Q_agg, Case, When, IntegerField
        from django.db.models.functions import Coalesce
        
        # Pre-calculate aggregated fields at database level to avoid N+1 queries
        queryset = (
            Post.objects.select_related("creator")
            .prefetch_related("tags", "contents")
            .annotate(
                # Pre-calculate comments count
                comments_count_annotated=Count('comments', distinct=True),
                # Pre-calculate vote score
                score_annotated=Coalesce(Sum('votes__value'), 0),
                # Pre-calculate user's vote if authenticated
                user_vote_annotated=Case(
                    When(
                        votes__user=self.request.user if self.request.user.is_authenticated else None,
                        then='votes__value'
                    ),
                    default=0,
                    output_field=IntegerField()
                ) if self.request.user.is_authenticated else Case(
                    When(pk=None, then=0),  # Dummy case for anonymous users
                    default=0,
                    output_field=IntegerField()
                )
            )
            .order_by("-created_at")
        )
        
        # Add search functionality for title, prompt_text, and author username
        search = self.request.query_params.get('search', '').strip()
        if search:
            queryset = queryset.filter(
                Q(title__icontains=search) |
                Q(prompt_text__icontains=search) |
                Q(creator__username__icontains=search)
            )
        
        return queryset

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
        Adds the given account's like to the given post.
        Idempotent: converts an existing dislike to like.
        Returns 201 on success.
        """
        post = get_object_or_404(Post, pk=post_id)
        
        # Check if user is trying to like their own post (not allowed)
        if post.creator == request.user:
            return Response(
                {"detail": "You cannot like your own post."}, 
                status=status.HTTP_403_FORBIDDEN
            )
        
        # Check if user has permission to like others' posts
        if not request.user.has_perm("forum.mk_like_other"):
            return Response(
                {"detail": "You don't have permission to like posts."}, 
                status=status.HTTP_403_FORBIDDEN
            )

        vote, created = Vote.objects.get_or_create(
            user=request.user, post=post, defaults={"value": 1}
        )
        
        if not created and vote.value != 1:
            vote.value = 1
            vote.save(update_fields=["value"])
        return Response({"detail": "liked"}, status=status.HTTP_201_CREATED)

    def delete(self, request, post_id: int):
        """
        Removes the given account's like from the given post.
        Returns 201 on success (idempotent if no like to remove).
        """
        post = get_object_or_404(Post, pk=post_id)
        
        # Check if user is trying to unlike their own post (shouldn't happen, but be safe)
        if post.creator == request.user:
            return Response(
                {"detail": "You cannot unlike your own post."}, 
                status=status.HTTP_403_FORBIDDEN
            )
        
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
        Adds the given account's dislike to the given post.
        Idempotent: converts an existing like to dislike.
        Returns 201 on success.
        """
        post = get_object_or_404(Post, pk=post_id)
        
        # Check if user is trying to dislike their own post (not allowed)
        if post.creator == request.user:
            return Response(
                {"detail": "You cannot dislike your own post."}, 
                status=status.HTTP_403_FORBIDDEN
            )
        
        # Check if user has permission to dislike others' posts
        if not request.user.has_perm("forum.mk_dislike_other"):
            return Response(
                {"detail": "You don't have permission to dislike posts."}, 
                status=status.HTTP_403_FORBIDDEN
            )

        vote, created = Vote.objects.get_or_create(
            user=request.user, post=post, defaults={"value": -1}
        )
        
        if not created and vote.value != -1:
            vote.value = -1
            vote.save(update_fields=["value"])
        return Response({"detail": "disliked"}, status=status.HTTP_201_CREATED)

    def delete(self, request, post_id: int):
        """
        Removes the given account's dislike from the given post.
        Returns 201 on success (idempotent if no dislike to remove).
        """
        post = get_object_or_404(Post, pk=post_id)
        
        # Check if user is trying to undislike their own post (shouldn't happen, but be safe)
        if post.creator == request.user:
            return Response(
                {"detail": "You cannot undislike your own post."}, 
                status=status.HTTP_403_FORBIDDEN
            )
        
        try:
            vote = Vote.objects.get(user=request.user, post=post, value=-1)
            vote.delete()
            detail = "undisliked"
        except Vote.DoesNotExist:
            detail = "no dislike to remove"
        return Response({"detail": detail}, status=status.HTTP_201_CREATED)


class PostDetailUpdateView(generics.RetrieveUpdateAPIView):
    """
    Retrieve or update individual post with all details including comments.
    GET: Anyone can view; PATCH: Only owner or admin can edit.
    """
    queryset = Post.objects.select_related('creator').prefetch_related(
        'contents', 'tags', 'votes', 'comments__creator'
    )
    serializer_class = PostSerializer
    permission_classes = [permissions.AllowAny]
    parser_classes = [MultiPartParser, FormParser, JSONParser]

    def retrieve(self, request, *args, **kwargs):
        instance = self.get_object()
        serializer = self.get_serializer(instance)
        
        # Add extra context for frontend
        data = serializer.data
        
        # Add user vote status
        user_vote = 0
        if request.user.is_authenticated:
            vote = instance.votes.filter(user=request.user).first()
            if vote:
                user_vote = vote.value
        data['user_vote'] = user_vote
        
        # Add permission flags
        is_owner = request.user.is_authenticated and instance.creator == request.user
        is_admin = request.user.is_authenticated and request.user.is_admin
        
        data['can_edit'] = is_owner or is_admin
        data['can_delete'] = is_owner or is_admin
        
        # Users can like/dislike only if:
        # 1. They are authenticated 
        # 2. They are NOT the post owner (can't like/dislike own posts)
        # 3. They have the required permission
        data['can_like'] = (
            request.user.is_authenticated and 
            not is_owner and 
            request.user.has_perm("forum.mk_like_other")
        )
        data['can_dislike'] = (
            request.user.is_authenticated and 
            not is_owner and 
            request.user.has_perm("forum.mk_dislike_other")
        )
        
        # Calculate vote totals
        from django.db.models import Sum
        from django.db.models.functions import Coalesce
        total_score = instance.votes.aggregate(total=Coalesce(Sum('value'), 0))['total'] or 0
        likes = instance.votes.filter(value=1).count()
        dislikes = instance.votes.filter(value=-1).count()
        
        data['score'] = total_score
        data['likes_count'] = likes
        data['dislikes_count'] = dislikes
        
        # Add serialized comments
        comments = instance.comments.select_related('creator').order_by('created_at')
        data['comments'] = []
        for comment in comments:
            comment_data = CommentSerializer(comment).data
            # Add permission flags for comment deletion
            can_delete_comment = False
            can_edit_comment = False
            if request.user.is_authenticated:
                is_comment_owner = comment.creator == request.user
                can_delete_comment = (
                    (is_comment_owner and request.user.has_perm("forum.rm_comment_self_auth")) or
                    (not is_comment_owner and request.user.has_perm("forum.rm_comment_other_auth")) or
                    is_admin or is_owner  # Post owner can delete any comment on their post
                )
                # Comment editing: only comment owner (with permission) or admin
                can_edit_comment = (
                    (is_comment_owner and request.user.has_perm("forum.mk_comment_edit_self")) or
                    is_admin
                )
            comment_data['can_delete'] = can_delete_comment
            comment_data['can_edit'] = can_edit_comment
            data['comments'].append(comment_data)
        
        return Response(data)

    def update(self, request, *args, **kwargs):
        """
        Update post with support for image replacement in contents.
        Accepts JSON or multipart/form-data. When multipart, 'contents' and 'tags' should be JSON strings.
        Only post owners and admins can edit posts.
        """
        instance = self.get_object()
        
        # Check permissions - only post owner or admin can edit
        is_owner = instance.creator == request.user
        is_admin = request.user.is_admin or request.user.groups.filter(name='Administrators').exists()
        
        if not (is_owner or is_admin):
            return Response(
                {"detail": "You don't have permission to edit this post."},
                status=status.HTTP_403_FORBIDDEN
            )

        # For multipart, convert QueryDict to regular dict to allow modifications
        data = dict(request.data.items()) if hasattr(request.data, 'items') else request.data.copy()

        print("=" * 80)
        print("PATCH request received")
        print("Content-Type:", request.content_type)
        print("request.data keys:", list(data.keys()))
        print("request.FILES keys:", list(request.FILES.keys()))

        # Parse JSON strings in multipart form data
        if 'contents' in data and isinstance(data['contents'], str):
            try:
                data['contents'] = json.loads(data['contents'])
                print(f"✓ Parsed contents JSON ({len(data['contents'])} items)")
            except json.JSONDecodeError as e:
                print(f"Failed to parse contents JSON: {e}")
                return Response(
                    {'contents': ['Invalid JSON format for contents field']},
                    status=status.HTTP_400_BAD_REQUEST
                )

        if 'tags' in data and isinstance(data['tags'], str):
            try:
                parsed_tags = json.loads(data['tags'])
                if not parsed_tags:
                    del data['tags']
                else:
                    data['tags'] = parsed_tags
            except json.JSONDecodeError:
                # optional field; ignore parse errors
                del data['tags']

        # Handle image uploads / replacements
        if request.FILES:
            contents = data.get('contents', [])
            if not isinstance(contents, list):
                contents = []

            for key, image_file in request.FILES.items():
                print(f"Processing file: {key} -> {image_file.name}")

                # Validate file
                allowed_types = ['image/jpeg', 'image/png', 'image/gif', 'image/webp']
                if image_file.content_type not in allowed_types:
                    return Response({'error': f'File type {image_file.content_type} not allowed'}, status=status.HTTP_400_BAD_REQUEST)

                max_size = 5 * 1024 * 1024
                if image_file.size > max_size:
                    return Response({'error': 'File size exceeds 5MB limit'}, status=status.HTTP_400_BAD_REQUEST)

                # Extract index by key: image_{index}
                index = None
                if key.startswith('image_'):
                    try:
                        index = int(key.split('_')[1])
                    except (ValueError, IndexError):
                        pass

                if index is None or index >= len(contents):
                    print(f"  -> Warning: Invalid index for {key}")
                    continue

                if not isinstance(contents[index], dict):
                    contents[index] = {}

                # If replacing an existing content's image, delete old one
                content_id = contents[index].get('id')
                if content_id:
                    try:
                        old_content = instance.contents.get(id=content_id)
                        old_url = getattr(old_content, 'output_type_image_url', '') or ''
                        if old_url:
                            old_path = extract_storage_path_from_url(old_url)
                            if old_path:
                                try:
                                    default_storage.delete(old_path)
                                    print(f"  -> ✓ Deleted old image: {old_path}")
                                except Exception as e:
                                    print(f"  -> Warning: Failed to delete old image: {e}")
                    except Exception:
                        # If not found or other error, skip deletion
                        pass

                # Upload new image
                use_supabase = settings.USE_SUPABASE_STORAGE
                try:
                    if use_supabase:
                        timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
                        unique_id = str(uuid.uuid4())[:8]
                        extension = image_file.name.split('.')[-1].lower()
                        filename = f"posts/{timestamp}_{unique_id}.{extension}"

                        saved_name = default_storage.save(filename, image_file)
                        file_url = default_storage.url(saved_name)

                        contents[index]['image_url'] = file_url
                        print(f"  -> ✓ Uploaded to Supabase: {file_url}")
                    else:
                        contents[index]['image_file'] = image_file
                        print(f"  -> ✓ Assigned file for Django storage")
                except Exception as e:
                    print(f"  -> ✗ Upload failed: {str(e)}")
                    return Response({'error': f'Failed to upload image: {str(e)}'}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

            data['contents'] = contents

        print("Processed data keys:", list(data.keys()))
        print("=" * 80)

        serializer = self.get_serializer(instance, data=data, partial=True)
        if not serializer.is_valid():
            print("Validation errors:", serializer.errors)
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        self.perform_update(serializer)
        return Response(serializer.data)


def extract_storage_path_from_url(image_url: str):
    """
    Extract storage path from Supabase public URL.
    Example: https://.../storage/v1/object/public/images/posts/abc.jpg -> posts/abc.jpg
    """
    if not image_url:
        return None
    try:
        parts = image_url.split('/storage/v1/object/public/')
        if len(parts) < 2:
            return None
        path_with_bucket = parts[1]
        sub_parts = path_with_bucket.split('/', 1)
        if len(sub_parts) < 2:
            return None
        return sub_parts[1]
    except Exception:
        return None


class DeletePostView(APIView):
    """
    Delete a post with proper permission checking.
    Only allows post owners and admins to delete posts.
    """
    permission_classes = [permissions.IsAuthenticated]

    def delete(self, request, post_id):
        post = get_object_or_404(Post, pk=post_id)
        
        is_owner = post.creator == request.user
        is_admin = request.user.is_admin or request.user.groups.filter(name='Administrators').exists()
        
        # Check permissions - owner can delete own post, admin can delete any post
        can_delete = False
        if is_owner and request.user.has_perm("forum.rm_post_self"):
            can_delete = True
        elif is_admin and request.user.has_perm("forum.rm_post_other"):
            can_delete = True
        elif is_admin:  # Fallback for admin users
            can_delete = True
            
        if not can_delete:
            return Response(
                {"detail": "You don't have permission to delete this post."},
                status=status.HTTP_403_FORBIDDEN
            )
        
        # Delete the post (cascades to comments, votes, and post contents)
        post.delete()
        
        return Response(
            {"detail": "Post deleted successfully."},
            status=status.HTTP_200_OK
        )


class CommentCreateView(generics.CreateAPIView):
    """
    Create a new comment on a post.
    """
    serializer_class = CommentSerializer
    permission_classes = [permissions.IsAuthenticated]

    def perform_create(self, serializer):
        post_id = self.kwargs.get('post_id')
        post = get_object_or_404(Post, pk=post_id)
        
        is_own_post = post.creator == self.request.user
        
        # Check permissions
        can_comment = can_perform(
            self.request.user.has_perm("forum.mk_comment_self"),
            self.request.user.has_perm("forum.mk_comment_other"),
            is_own_post
        )
        
        if not can_comment:
            from rest_framework.exceptions import PermissionDenied
            raise PermissionDenied("You don't have permission to comment on this post.")
        
        serializer.save(creator=self.request.user, post=post)


class CommentDeleteView(APIView):
    """
    Delete a comment with proper permission checking.
    Allows comment owners, post owners, and admins to delete comments.
    """
    permission_classes = [permissions.IsAuthenticated]

    def delete(self, request, comment_id):
        comment = get_object_or_404(Comment, pk=comment_id)

        is_comment_owner = comment.creator == request.user
        is_post_owner = comment.post.creator == request.user
        is_admin = request.user.is_admin or request.user.groups.filter(name='Administrators').exists()

        # Check permissions based on user role
        can_delete = False

        if is_admin:
            # Admins can delete any comment
            can_delete = True
        elif is_post_owner:
            # Post owners can delete any comment on their post
            can_delete = True
        elif is_comment_owner and request.user.has_perm("forum.rm_comment_self_auth"):
            # Comment owners can delete their own comments
            can_delete = True

        if not can_delete:
            return Response(
                {"detail": "You don't have permission to delete this comment."},
                status=status.HTTP_403_FORBIDDEN
            )

        comment.delete()

        return Response(
            {"detail": "Comment deleted successfully."},
            status=status.HTTP_200_OK
        )


class CommentUpdateView(APIView):
    """
    Update a comment with proper permission checking.
    Allows comment owners and admins to edit comments.
    Post owners cannot edit others' comments (only delete them).
    """
    permission_classes = [permissions.IsAuthenticated]

    def patch(self, request, comment_id):
        comment = get_object_or_404(Comment, pk=comment_id)

        is_comment_owner = comment.creator == request.user
        is_admin = request.user.is_admin or request.user.groups.filter(name='Administrators').exists()

        # Check permissions based on user role
        can_edit = False

        if is_admin:
            # Admins can edit any comment
            can_edit = True
        elif is_comment_owner and request.user.has_perm("forum.mk_comment_edit_self"):
            # Comment owners can edit their own comments
            can_edit = True

        if not can_edit:
            return Response(
                {"detail": "You don't have permission to edit this comment."},
                status=status.HTTP_403_FORBIDDEN
            )

        # Validate and update the comment
        serializer = CommentSerializer(comment, data=request.data, partial=True)
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        serializer.save()

        return Response(serializer.data, status=status.HTTP_200_OK)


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
                        full_name = item['name']
                        
                        # Split company and model name
                        if ':' in full_name:
                            company = full_name.split(':', 1)[0].strip()
                            model_name = full_name.split(':', 1)[1].strip()
                        else:
                            company = ''
                            model_name = full_name
                        
                        # Store with company for sorting
                        models.append({
                            'company': company,
                            'name': model_name,
                        })
                
                # Sort by company, then by model name
                models.sort(key=lambda x: (x['company'], x['name']))
                
                # Remove company field before returning
                models = [{'name': model['name']} for model in models]
            
            # Cache the result for 30 minutes
            cache.set(cache_key, models, 1800)
            return Response(models)
            
        except (requests.RequestException, ValueError, KeyError) as e:
            # Fall back to local database
            queryset = AI_Model_Name.objects.all().order_by('company', 'model')
            serializer = AIModelNameSerializer(queryset, many=True)
            return Response(serializer.data)


class VerifyPostView(APIView):
    """Admin-only endpoint to verify/unverify a post"""
    permission_classes = [permissions.IsAuthenticated]
    
    def post(self, request, post_id):
        # Check if user is admin
        if not (request.user.is_admin or request.user.groups.filter(name='Administrators').exists()):
            return Response(
                {"detail": "You don't have permission to verify posts."},
                status=status.HTTP_403_FORBIDDEN
            )
        
        # Get the post
        try:
            post = Post.objects.get(id=post_id)
        except Post.DoesNotExist:
            return Response(
                {"detail": "Post not found."},
                status=status.HTTP_404_NOT_FOUND
            )
        
        # Toggle verification status
        post.verified = not post.verified
        post.save()
        
        action = "verified" if post.verified else "unverified"
        
        return Response({
            "detail": f"Post {action} successfully.",
            "verified": post.verified
        }, status=status.HTTP_200_OK)