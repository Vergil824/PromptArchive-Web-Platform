from rest_framework import serializers
from .models import Post, Comment, PostContent, Tag, Vote, Account, AI_Model_Name
from django.contrib.auth.password_validation import validate_password
from django.core import exceptions
from rest_framework import serializers as drf_serializers
from .models import Email
from .utils import is_email_valid_via_purechecker
from django.db.models import Sum
from django.db.models.functions import Coalesce
from django.db import transaction


class TagSerializer(serializers.ModelSerializer):
    class Meta:
        model = Tag
        fields = "__all__"

class PostContentSerializer(serializers.ModelSerializer):
    type = serializers.CharField(source='output_type')  # Made required
    text_body = serializers.CharField(source='output_type_text', required=False, allow_blank=True)
    tokens_used = serializers.IntegerField(source='tokens')  # Made required
    latency_ms = serializers.FloatField(source='latency')  # Made required
    image_url = serializers.CharField(source='output_type_image_url', required=False, allow_blank=True)
    image_file = serializers.ImageField(source='output_type_image', required=False, allow_null=True)

    class Meta:
        model = PostContent
        # Explicitly list fields to avoid conflicts with source mappings
        fields = [
            'id', 'post', 'type', 'text_body', 'image_url', 'image_file',
            'share_link', 'model_name', 'tokens_used', 'cost', 'latency_ms'
        ]
        extra_kwargs = {
            'post': {'required': False},
            'id': {'read_only': True},
        }
    
    def validate(self, attrs):
        """
        Validate that content matches the output_type:
        - 'text' type must have text_body
        - 'image' type will have either image_url (Supabase) or image_file (backup)
          set by the view, so we don't validate strictly here
        """
        output_type = attrs.get('output_type')
        text_body = attrs.get('output_type_text', '').strip()
        
        if output_type == 'text':
            if not text_body:
                raise serializers.ValidationError({
                    'text_body': 'Text output type requires text_body to be provided.'
                })
        elif output_type == 'image':
            # Image URL or file will be set by the view after upload
            # View handles Supabase upload (primary) with file storage fallback (backup)
            # So we don't validate it here during creation
            pass
        
        return attrs

class CommentSerializer(serializers.ModelSerializer):
    creator = serializers.StringRelatedField(read_only=True)

    class Meta:
        model = Comment
        fields = ['id', 'creator', 'text', 'created_at', 'updated_at']
        read_only_fields = ['id', 'creator', 'created_at', 'updated_at']

class PostSerializer(serializers.ModelSerializer):
    contents = PostContentSerializer(many=True)
    creator = serializers.StringRelatedField(read_only=True)
    tags = serializers.SlugRelatedField(
        many=True,
        slug_field='name',
        queryset=Tag.objects.all(),
        required=False  # Make tags optional for update
    )

    class Meta:
        model = Post
        fields = [
            'id', 'creator', 'title', 'prompt_text', 'created_at',
            'updated_at', 'verified', 'tags', 'contents'
        ]

    def create(self, validated_data):
        contents_data = validated_data.pop("contents", [])
        tags_names = validated_data.pop("tags", None)
        
        with transaction.atomic():
            post = Post.objects.create(**validated_data)
            
            if tags_names is not None:
                # Convert tag names to Tag instances or create new ones
                tags_instances = []
                for tag_name in tags_names:
                    tag_instance, created = Tag.objects.get_or_create(name=tag_name)
                    tags_instances.append(tag_instance)
                post.tags.set(tags_instances)
            
            # Create PostContent instances
            for idx, content_data in enumerate(contents_data):
                # Ensure nested content is linked
                content_data.pop('post', None)
                
                # Handle image file if present in context
                # The view will inject the file into the content_data if needed
                PostContent.objects.create(post=post, **content_data)
        
        return post

    # Not done yet
    def update(self, instance, validated_data):
        contents_data = validated_data.pop("contents", None)
        tags_names = validated_data.pop("tags", None) # Renamed to tags_names

        with transaction.atomic():
            # Update simple fields on Post
            for attr, value in validated_data.items():
                setattr(instance, attr, value)
            instance.save()

            # Update tags (M2M)
            if tags_names is not None:
                tags_instances = []
                for tag_name in tags_names:
                    tag_instance, created = Tag.objects.get_or_create(name=tag_name)
                    tags_instances.append(tag_instance)
                instance.tags.set(tags_instances)

            # Update nested PostContent list if provided
            if contents_data is not None:
                existing_by_id = {c.id: c for c in instance.contents.all()}
                seen_ids = set()

                for content in contents_data:
                    content_id = content.get("id")
                    # Prevent client changing ownership
                    content.pop('post', None)

                    if content_id and content_id in existing_by_id:
                        pc = existing_by_id[content_id]
                        for field, value in content.items():
                            if field == 'id':
                                continue
                            setattr(pc, field, value)
                        pc.save()
                        seen_ids.add(content_id)
                    else:
                        # Create new nested content
                        PostContent.objects.create(post=instance, **content)

                # Delete contents removed from payload
                to_delete_ids = set(existing_by_id.keys()) - seen_ids
                if to_delete_ids:
                    instance.contents.filter(id__in=to_delete_ids).delete()

        return instance

class PostListItemSerializer(serializers.ModelSerializer):
    author = serializers.SerializerMethodField()
    comments_count = serializers.SerializerMethodField()
    score = serializers.SerializerMethodField()
    models = serializers.SerializerMethodField()
    domains = serializers.SerializerMethodField()
    image_urls = serializers.SerializerMethodField()

    user_vote = serializers.SerializerMethodField()
    can_like = serializers.SerializerMethodField()
    can_dislike = serializers.SerializerMethodField()

    class Meta:
        model = Post
        fields = [
            'id',
            'title',
            'prompt_text',
            'created_at',
            'updated_at',
            'verified',
            'score',
            'comments_count',
            'author',
            'models',
            'domains',
            'image_urls',
            'user_vote',
            'can_like',
            'can_dislike',
        ]
        read_only_fields = fields

    def get_author(self, obj):
        creator = getattr(obj, 'creator', None)
        if not creator:
            return None
        return {
            'username': getattr(creator, 'username', ''),
        }

    def get_comments_count(self, obj):
        # Use annotated field if available to avoid extra query
        if hasattr(obj, 'comments_count_annotated'):
            return obj.comments_count_annotated
        return obj.comments.count()

    def get_score(self, obj):
        # Use annotated field if available to avoid extra query
        if hasattr(obj, 'score_annotated'):
            return int(obj.score_annotated or 0)
        total = obj.votes.aggregate(total=Coalesce(Sum('value'), 0))['total']
        return int(total or 0)

    def get_models(self, obj):
        names = {c.model_name for c in obj.contents.all() if getattr(c, 'model_name', None)}
        return list(names)

    def get_domains(self, obj):
        return [t.name for t in obj.tags.all() if getattr(t, 'name', None)]

    def get_image_urls(self, obj):
        urls = []
        for c in obj.contents.all():
            output_type_image = getattr(c, 'output_type_image', None)
            # Ensure file exists and has URL
            if output_type_image and getattr(output_type_image, 'name', ''):
                try:
                    urls.append(output_type_image.url)
                except Exception:
                    # In case file storage backend cannot resolve URL
                    pass
            # Include direct URL field if present
            direct_url = getattr(c, 'output_type_image_url', '') or ''
            if direct_url.strip():
                urls.append(direct_url.strip())
        return urls

    def get_user_vote(self, obj):
        # Use annotated field if available to avoid extra query
        if hasattr(obj, 'user_vote_annotated'):
            return int(obj.user_vote_annotated or 0)
        
        request = self.context.get('request')
        if not request or not getattr(request, 'user', None) or not request.user.is_authenticated:
            return 0
        v = obj.votes.filter(user=request.user).values_list('value', flat=True).first()
        return int(v or 0)

    def get_can_like(self, obj):
        request = self.context.get('request')
        if not request or not getattr(request, 'user', None) or not request.user.is_authenticated:
            return False
        is_owner = obj.creator == request.user
        return not is_owner and request.user.has_perm("forum.mk_like_other")

    def get_can_dislike(self, obj):
        request = self.context.get('request')
        if not request or not getattr(request, 'user', None) or not request.user.is_authenticated:
            return False
        is_owner = obj.creator == request.user
        return not is_owner and request.user.has_perm("forum.mk_dislike_other")


class RegisterSerializer(drf_serializers.Serializer):
    username = drf_serializers.CharField(max_length=150)
    email = drf_serializers.EmailField()
    password = drf_serializers.CharField(write_only=True)

    def validate_email(self, value):
        if not is_email_valid_via_purechecker(value):
            raise drf_serializers.ValidationError("Invalid email address.")
        if Email.objects.filter(email=value).exists():
            raise drf_serializers.ValidationError("Email already registered.")
        return value

    def validate_username(self, value):
        if Account.objects.filter(username=value).exists():
            raise drf_serializers.ValidationError("Username already taken.")
        return value

    def validate_password(self, value):
        try:
            validate_password(value)
        except exceptions.ValidationError as e:
            raise drf_serializers.ValidationError(list(e.messages))
        return value

    def create(self, validated_data):
        username = validated_data["username"]
        email_value = validated_data["email"]
        password = validated_data["password"]

        account = Account.objects.create_user(username=username, password=password)
        Email.objects.create(email=email_value, account=account, is_verified=False)
        return account


class LoginSerializer(drf_serializers.Serializer):
    username = drf_serializers.CharField()
    password = drf_serializers.CharField(write_only=True)

    def validate(self, attrs):
        username = str(attrs.get("username") or "").strip()
        password = str(attrs.get("password") or "")
        if not username or not password:
            raise drf_serializers.ValidationError({
                "username": ["Username and password are required."]
            })
        # Enforce username-only login (no email allowed)
        if "@" in username:
            raise drf_serializers.ValidationError({
                "username": ["Email is not allowed for login. Use username."]
            })
        attrs["username"] = username
        attrs["password"] = password
        return attrs


class UserProfileSerializer(drf_serializers.ModelSerializer):
    emails = drf_serializers.SerializerMethodField()

    class Meta:
        model = Account
        fields = ['username', 'display_name', 'is_admin', 'emails', 'date_joined']
        # Only allow display_name to be writable; keep username, date_joined, is_admin and emails read-only
        read_only_fields = ['username', 'date_joined', 'is_admin', 'emails']

    def get_emails(self, obj):
        # OneToOneField: obj.emails returns a single Email instance, not a queryset
        try:
            email = obj.emails
            return [{'email': email.email, 'is_verified': email.is_verified}]
        except Email.DoesNotExist:
            return []


class AIModelNameSerializer(serializers.ModelSerializer):
    name = drf_serializers.CharField(source='model', max_length=150)
    class Meta:
        model = AI_Model_Name
        fields = ["name"]

class AdminUserListSerializer(drf_serializers.ModelSerializer):
    """Serializer for admin user list - shows essential user info for admin management"""
    emails = drf_serializers.SerializerMethodField()

    class Meta:
        model = Account
        fields = ['id', 'username', 'display_name', 'is_admin', 'emails', 'date_joined']
        read_only_fields = fields

    def get_emails(self, obj):
        # OneToOneField: obj.emails returns a single Email instance, not a queryset
        try:
            email = obj.emails
            return [{'email': email.email, 'is_verified': email.is_verified}]
        except Email.DoesNotExist:
            return []
