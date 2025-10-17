from rest_framework import serializers
from .models import Post, Comment, PostContent, Tag, Vote, Account
from django.contrib.auth.password_validation import validate_password
from django.core import exceptions
from rest_framework import serializers as drf_serializers
from .models import Email
from .utils import is_email_valid_via_purechecker


class TagSerializer(serializers.ModelSerializer):
    class Meta:
        model = Tag
        fields = "__all__"


# class PostContentSerializer(serializers.ModelSerializer):
#     # class Meta:
#     #     model = PostContent
#     #     fields = "__all__"
#     class Meta:
#         model = PostContent
#         fields = "__all__"
#         extra_kwargs = {
#             "post": {"required": False},  # don't require post from frontend
#         }
class PostContentSerializer(serializers.ModelSerializer):
    type = serializers.CharField(source='output_type', required=False)
    text_body = serializers.CharField(source='output_text', required=False, allow_blank = True)
    tokens_used = serializers.IntegerField(source='tokens', required=False)
    latency_ms = serializers.FloatField(source='latency', required=False)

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


# class PostSerializer(serializers.ModelSerializer):
#     comments = CommentSerializer(many=True, read_only=True)
#     contents = PostContentSerializer(many=True, read_only=True)
#     tags = TagSerializer(many=True, read_only=True)
#     votes = VoteSerializer(many=True, read_only=True)
#     creator = serializers.StringRelatedField(read_only=True)  # <- add this line

#     class Meta:
#         model = Post
#         fields = "__all__"

# class PostSerializer(serializers.ModelSerializer):
#     contents = PostContentSerializer(many=True)

#     class Meta:
#         model = Post
#         fields = "__all__"

#     def create(self, validated_data):
#         contents_data = validated_data.pop('contents', [])
#         post = Post.objects.create(**validated_data)
#         for content_data in contents_data:
#             PostContent.objects.create(post=post, **content_data)
#         return post

class PostSerializer(serializers.ModelSerializer):
    #contents = PostContentSerializer(many=True)
    contents = PostContentSerializer(many=True, required=False)  # <- optional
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
        fields = ['id', 'username', 'display_name', 'first_name', 'last_name', 'is_admin', 'emails', 'date_joined']
        read_only_fields = ['id', 'username', 'date_joined']

    def get_emails(self, obj):
        return [{'email': e.email, 'is_verified': e.is_verified} for e in obj.emails.all()]
