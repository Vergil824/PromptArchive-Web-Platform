# Create your views here.
from rest_framework import generics, permissions, status
from rest_framework.parsers import MultiPartParser, FormParser, JSONParser
from ..models import Post, Comment, Tag, Vote
from ..serializers import PostSerializer, CommentSerializer, TagSerializer, PostListItemSerializer

from rest_framework.response import Response
from rest_framework.permissions import AllowAny
from django.core.files.storage import default_storage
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
            (type, model_name, tokens, cost, latency, share_link, output_type_image_url, text_body, etc.)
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
                
                # Try to upload to Supabase Storage (primary method)
                upload_success = False
                try:
                    # Generate unique filename (similar to ImageUpload.py)
                    timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
                    unique_id = str(uuid.uuid4())[:8]
                    extension = image_file.name.split('.')[-1].lower()
                    filename = f"posts/{timestamp}_{unique_id}.{extension}"
                    
                    # Upload to Supabase Storage using default_storage
                    saved_name = default_storage.save(filename, image_file)
                    file_url = default_storage.url(saved_name)
                    
                    print(f"  -> ✓ Uploaded to storage: {saved_name}")
                    print(f"  -> ✓ Public URL: {file_url}")
                    
                    contents[index]['image_url'] = file_url
                    print(f"  -> ✓ Assigned URL to contents[{index}].image_url")
                    upload_success = True
                    
                except Exception as e:
                    print(f"  -> ✗ Supabase upload failed: {str(e)}")
                    print(f"  -> Falling back to file storage (backup method)")
                
                # Fallback: Save file directly if Supabase upload failed
                if not upload_success:
                    try:
                        # Reset file pointer in case it was read during failed upload
                        image_file.seek(0)
                        # Save the file object - use 'image_file' (serializer field name), not 'output_type_image'
                        contents[index]['image_file'] = image_file
                        print(f"  -> ✓ Fallback: Assigned file to contents[{index}].image_file")
                    except Exception as e:
                        print(f"  -> ✗ Fallback also failed: {str(e)}")
                        return Response(
                            {'error': f'Both Supabase upload and file backup failed for {key}: {str(e)}'}, 
                            status=status.HTTP_500_INTERNAL_SERVER_ERROR
                        )
            
            data['contents'] = contents
        
        # Transform field names from frontend format to serializer format
        # Frontend sends: output_type_image_url, but serializer expects: image_url
        for idx, content in enumerate(data.get('contents', [])):
            if isinstance(content, dict):
                # Transform output_type_image_url -> image_url
                if 'output_type_image_url' in content:
                    content['image_url'] = content.pop('output_type_image_url')
                    print(f"  Transformed content[{idx}]: output_type_image_url -> image_url")
                
                # Transform output_type_image -> image_file (if exists)
                if 'output_type_image' in content:
                    content['image_file'] = content.pop('output_type_image')
                    print(f"  Transformed content[{idx}]: output_type_image -> image_file")
                
                print(f"  Final content[{idx}]: {content}")
        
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


class PostDetail(generics.RetrieveDestroyAPIView):
    queryset = Post.objects.all()
    serializer_class = PostSerializer
    permission_classes = [permissions.IsAuthenticatedOrReadOnly]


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