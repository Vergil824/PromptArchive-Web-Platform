from django.db import models
from django.contrib.auth.models import AbstractUser


class Account(AbstractUser):
    is_admin = models.BooleanField(default=False)
    display_name = models.CharField(max_length=50)


class Tag(models.Model):
    name = models.CharField(max_length=50, unique=True)

    def __str__(self):
        return self.name


class Post(models.Model):
    creator = models.ForeignKey(Account, on_delete=models.CASCADE)
    title = models.CharField(max_length=200)
    prompt_text = models.TextField(blank=True, max_length=1000)  # Keep with max_length
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    verified = models.BooleanField(default=False)
    tags = models.ManyToManyField(Tag, related_name="posts")

    def __str__(self):
        return self.title
    
    def clean(self):
        """
        Validate that the post has at least one PostContent.
        Note: This validation only works for existing posts, not during creation.
        For creation, validation should be handled at the API/form level.
        """
        from django.core.exceptions import ValidationError
        
        # Only validate if this is an existing post (has an ID)
        if self.pk and not self.contents.exists():
            raise ValidationError("A post must have at least one output (PostContent).")
    
    class Meta:
        permissions = [
            ("mk_post", "Determines if the user can create posts"),
            ("rm_post_self", "Determines if self-created posts can be removed"),
            ("rm_post_other", "Determines if posts not created by the user can be deleted"),
        ]


class PostContent(models.Model):
    # Define output type choices
    OUTPUT_TYPE_CHOICES = [
        ('text', 'Text Output'),
        ('image', 'Image Output'),
    ]
    
    post = models.ForeignKey(Post, on_delete=models.CASCADE, related_name="contents")
    output_type = models.CharField(max_length=50, choices=OUTPUT_TYPE_CHOICES)  # Made mandatory
    output_type_text = models.TextField(blank=True)
    output_type_image = models.ImageField(upload_to="images/", blank=True, null=True)
    output_type_image_url = models.URLField(blank=True)  # Optional URL alternative to file
    share_link = models.URLField(blank=True)  # Optional as intended
    
    # Mandatory metadata fields
    model_name = models.CharField(max_length=100)
    tokens = models.IntegerField()  # Made mandatory
    cost = models.FloatField()  # Made mandatory
    latency = models.FloatField()  # Made mandatory
    
    def clean(self):
        """
        Validate that content matches the output_type:
        - 'text' type must have output_type_text and no output_type_image
        - 'image' type must have exactly one of: output_type_image OR output_type_image_url, and no output_type_text
        """
        from django.core.exceptions import ValidationError
        
        if self.output_type == 'text':
            if not self.output_type_text.strip():
                raise ValidationError("Text output type requires output_type_text to be provided.")
            if self.output_type_image:
                raise ValidationError("Text output type cannot have an image.")
        
        elif self.output_type == 'image':
            has_file = bool(self.output_type_image)
            has_url = bool((self.output_type_image_url or '').strip())
            if has_file == has_url:  # both True or both False
                raise ValidationError("Image output type requires either an image file OR an image URL (exactly one).")
            if self.output_type_text.strip():
                raise ValidationError("Image output type cannot have text content.")
    
    def save(self, *args, **kwargs):
        # Run validation before saving
        self.clean()
        super().save(*args, **kwargs)


class Comment(models.Model):
    creator = models.ForeignKey(Account, on_delete=models.CASCADE)
    post = models.ForeignKey(Post, on_delete=models.CASCADE, related_name="comments")
    text = models.TextField()
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        permissions = [
            ("mk_comment_self", "Determines if a given user can create comments for posts that have the creator be the user creating the post."),
            ("mk_comment_other", "Determines if a given user can create comments for posts that have the creator be not the user creating the post."),
            ("rm_comment_self_auth", "Determines if a user can delete comments that they are the author of"),
            ("rm_comment_other_auth", "Determines if a user can delete comments that they are NOT the author of"),
            ("mk_comment_edit_self", "Determines if a user can edit comments that they are the author of"),
            ("mk_comment_edit_other", "Determines if a user can edit comments that they are NOT the author of")

        ]


class Vote(models.Model):
    user = models.ForeignKey(Account, on_delete=models.CASCADE)
    post = models.ForeignKey(Post, on_delete=models.CASCADE, related_name="votes")
    value = models.SmallIntegerField()  # 1 for upvote, -1 for downvote

    class Meta:
        unique_together = ("user", "post")
        permissions = [
            ("mk_like_self", "Determines if likes can be added (and removed) on self-made posts"),
            ("mk_like_other", "Determines if likes can be added (and removed) on posts not created by the user"),
            ("mk_dislike_self", "Determines if dislikes can be added (and removed) on self-made posts"),
            ("mk_dislike_other", "Determines if dislikes can be added (and removed) on posts not created by the user"),
        ]


class Email(models.Model):
    email = models.EmailField(primary_key=True)
    account = models.OneToOneField(Account, on_delete=models.CASCADE, related_name="emails")
    is_verified = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.email


# ---- AI Model(This is just the backup api for the OpenRouter API) ----
class AI_Model_Name(models.Model):
    """Simple catalog for AI model names by company."""
    company = models.CharField(max_length=100, blank=True)
    model = models.CharField(max_length=200, unique=True)

    class Meta:
        verbose_name = "AI Model Name"
        verbose_name_plural = "AI Model Names"
        ordering = ["company", "model"]

    def __str__(self) -> str:
        prefix = f"{self.company}: " if self.company else ""
        return f"{prefix}{self.model}"

