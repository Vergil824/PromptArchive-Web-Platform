from rest_framework import serializers
from .models import Post, Comment, PostContent, Tag, Vote, Account
from django.contrib.auth.password_validation import validate_password
from django.core import exceptions
from rest_framework import serializers as drf_serializers
from .models import Email
from .utils import is_email_valid_via_purechecker
from django.db.models import Sum
from django.db.models.functions import Coalesce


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

    class Meta:
        model = PostContent
        fields = '__all__'
        extra_kwargs = {
            'post': {'required': False},
        }

class CommentSerializer(serializers.ModelSerializer):
    creator = serializers.StringRelatedField(read_only=True)

    class Meta:
        model = Comment
        fields = "__all__"


class VoteSerializer(serializers.ModelSerializer):
    class Meta:
        model = Vote
        fields = "__all__"

class PostSerializer(serializers.ModelSerializer):
    contents = PostContentSerializer(many=True)
    creator = serializers.StringRelatedField(read_only=True)

    class Meta:
        model = Post
        fields = "__all__"
        extra_kwargs = {
            "tags": {"required": False},
        }

    def create(self, validated_data):
        contents_data = validated_data.pop("contents", [])
        post = Post.objects.create(**validated_data)
        for content_data in contents_data:
            PostContent.objects.create(post=post, **content_data)
        return post


class PostListItemSerializer(serializers.ModelSerializer):
    author = serializers.SerializerMethodField()
    comments_count = serializers.SerializerMethodField()
    score = serializers.SerializerMethodField()
    models = serializers.SerializerMethodField()
    domains = serializers.SerializerMethodField()
    image_urls = serializers.SerializerMethodField()

    user_vote = serializers.SerializerMethodField()

    class Meta:
        model = Post
        fields = [
            'id',
            'title',
            'prompt_text',
            'created_at',
            'updated_at',
            'score',
            'comments_count',
            'author',
            'models',
            'domains',
            'image_urls',
            'user_vote',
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
        return obj.comments.count()

    def get_score(self, obj):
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
        request = self.context.get('request')
        if not request or not getattr(request, 'user', None) or not request.user.is_authenticated:
            return 0
        v = obj.votes.filter(user=request.user).values_list('value', flat=True).first()
        return int(v or 0)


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
        return [{'email': e.email, 'is_verified': e.is_verified} for e in obj.emails.all()]
