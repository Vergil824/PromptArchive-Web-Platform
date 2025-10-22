"""
Custom Django storage backend for Supabase Storage
"""
import io
import os
from urllib.parse import urljoin

from django.conf import settings
from django.core.files.base import ContentFile
from django.core.files.storage import Storage
from django.utils.deconstruct import deconstructible
from supabase import create_client, Client


@deconstructible
class SupabaseStorage(Storage):
    """
    Custom storage class for Supabase Storage integration
    """
    
    def __init__(self, bucket_name="images"):
        # Allow passing via STORAGES.OPTIONS or fallback to settings
        self.bucket_name = getattr(settings, "SUPABASE_STORAGE_BUCKET_NAME", bucket_name)
        self.supabase: Client = create_client(
            settings.SUPABASE_URL,
            settings.SUPABASE_SERVICE_KEY  # Use service key for server-side operations
        )
    
    def _open(self, name, mode='rb'):
        """
        Retrieve file from Supabase Storage
        """
        try:
            response = self.supabase.storage.from_(self.bucket_name).download(name)
            return ContentFile(response)
        except Exception as e:
            raise IOError(f"Error opening file {name}: {str(e)}")
    
    def _save(self, name, content):
        """
        Save file to Supabase Storage
        """
        try:
            # Normalize path separators for Supabase (always use forward slashes)
            name = name.replace('\\', '/')
            
            # Read content
            if hasattr(content, 'read'):
                file_content = content.read()
            else:
                file_content = content
            
            # Upload to Supabase Storage
            response = self.supabase.storage.from_(self.bucket_name).upload(
                path=name,
                file=file_content,
                file_options={"content-type": self._get_content_type(name)}
            )
            
            # Check if upload was successful
            if hasattr(response, 'error') and response.error:
                raise IOError(f"Upload failed: {response.error}")
            
            return name
        except Exception as e:
            raise IOError(f"Error saving file {name}: {str(e)}")
    
    def delete(self, name):
        """
        Delete file from Supabase Storage
        """
        try:
            response = self.supabase.storage.from_(self.bucket_name).remove([name])
            if hasattr(response, 'error') and response.error:
                raise IOError(f"Delete failed: {response.error}")
        except Exception as e:
            raise IOError(f"Error deleting file {name}: {str(e)}")
    
    def exists(self, name):
        """
        Check if file exists in Supabase Storage
        """
        try:
            # Try to get file info
            response = self.supabase.storage.from_(self.bucket_name).list(
                path=os.path.dirname(name)
            )
            
            filename = os.path.basename(name)
            for file_obj in response:
                if file_obj.get('name') == filename:
                    return True
            return False
        except Exception:
            return False
    
    def size(self, name):
        """
        Get file size from Supabase Storage
        """
        try:
            response = self.supabase.storage.from_(self.bucket_name).list(
                path=os.path.dirname(name)
            )
            
            filename = os.path.basename(name)
            for file_obj in response:
                if file_obj.get('name') == filename:
                    return file_obj.get('metadata', {}).get('size', 0)
            return 0
        except Exception:
            return 0
    
    def url(self, name):
        """
        Get public URL for file in Supabase Storage
        """
        try:
            # Get public URL (supabase-py returns dict-like)
            result = self.supabase.storage.from_(self.bucket_name).get_public_url(name)
            if isinstance(result, dict):
                data = result.get("data") or {}
                public_url = data.get("publicUrl") or data.get("public_url")
                if public_url:
                    return public_url
            # Some versions may return string directly
            if isinstance(result, str):
                return result
            # Fallback to manual construction
            return f"{settings.SUPABASE_URL}/storage/v1/object/public/{self.bucket_name}/{name}"
        except Exception as e:
            # Fallback to constructing URL manually
            return f"{settings.SUPABASE_URL}/storage/v1/object/public/{self.bucket_name}/{name}"
    
    def get_available_name(self, name, max_length=None):
        """
        Generate unique filename to avoid conflicts
        """
        import uuid
        from pathlib import Path
        
        # Get file extension
        file_path = Path(name)
        extension = file_path.suffix
        
        # Generate unique name with timestamp and UUID
        from datetime import datetime
        timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
        unique_id = str(uuid.uuid4())[:8]
        
        # Create new filename: timestamp_uuid.extension
        new_name = f"{timestamp}_{unique_id}{extension}"
        
        # Add directory if original had one
        if file_path.parent != Path('.'):
            new_name = str(file_path.parent / new_name)
        
        return new_name
    
    def _get_content_type(self, name):
        """
        Get content type based on file extension
        """
        extension = os.path.splitext(name.lower())[1]
        content_types = {
            '.jpg': 'image/jpeg',
            '.jpeg': 'image/jpeg',
            '.png': 'image/png',
            '.gif': 'image/gif',
            '.webp': 'image/webp',
            '.svg': 'image/svg+xml',
        }
        return content_types.get(extension, 'application/octet-stream')
