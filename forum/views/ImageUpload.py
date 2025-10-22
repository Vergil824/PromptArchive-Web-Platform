"""
Image upload view for testing Supabase Storage integration
"""
from rest_framework import status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from django.core.files.storage import default_storage
from django.core.files.base import ContentFile
import uuid
from datetime import datetime


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def test_image_upload(request):
    """
    Test endpoint for uploading images to Supabase Storage
    
    POST /api/test-upload/
    Body: multipart/form-data with 'image' field
    """
    if 'image' not in request.FILES:
        return Response(
            {'error': 'No image file provided'}, 
            status=status.HTTP_400_BAD_REQUEST
        )
    
    image_file = request.FILES['image']
    
    # Validate file type
    allowed_types = ['image/jpeg', 'image/png', 'image/gif', 'image/webp']
    if image_file.content_type not in allowed_types:
        return Response(
            {'error': f'File type {image_file.content_type} not allowed'}, 
            status=status.HTTP_400_BAD_REQUEST
        )
    
    # Validate file size (e.g., 5MB max)
    max_size = 5 * 1024 * 1024  # 5MB
    if image_file.size > max_size:
        return Response(
            {'error': f'File size {image_file.size} exceeds maximum {max_size} bytes'}, 
            status=status.HTTP_400_BAD_REQUEST
        )
    
    try:
        # Generate unique filename
        timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
        unique_id = str(uuid.uuid4())[:8]
        extension = image_file.name.split('.')[-1].lower()
        filename = f"test/{timestamp}_{unique_id}.{extension}"
        
        # Save file using configured storage backend
        saved_name = default_storage.save(filename, image_file)
        
        # Get public URL
        file_url = default_storage.url(saved_name)
        
        return Response({
            'success': True,
            'filename': saved_name,
            'url': file_url,
            'size': image_file.size,
            'content_type': image_file.content_type,
        }, status=status.HTTP_201_CREATED)
        
    except Exception as e:
        return Response(
            {'error': f'Upload failed: {str(e)}'}, 
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )


@api_view(['DELETE'])
@permission_classes([IsAuthenticated])
def test_image_delete(request, filename):
    """
    Test endpoint for deleting images from Supabase Storage
    
    DELETE /api/test-upload/<filename>/
    """
    try:
        # Check if file exists
        if not default_storage.exists(filename):
            return Response(
                {'error': 'File not found'}, 
                status=status.HTTP_404_NOT_FOUND
            )
        
        # Delete file
        default_storage.delete(filename)
        
        return Response({
            'success': True,
            'message': f'File {filename} deleted successfully'
        }, status=status.HTTP_200_OK)
        
    except Exception as e:
        return Response(
            {'error': f'Delete failed: {str(e)}'}, 
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )
