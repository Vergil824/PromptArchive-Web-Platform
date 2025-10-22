# # Create your models here.
# from django.db import models
# from django.contrib.auth.models import AbstractUser


# class Account(AbstractUser):
#     is_admin = models.BooleanField(default=False)
#     display_name = models.CharField(max_length=50)


# class Tag(models.Model):
#     name = models.CharField(max_length=50, unique=True)

#     def __str__(self):
#         return self.name


# class Post(models.Model):
#     creator = models.ForeignKey(Account, on_delete=models.CASCADE)
#     title = models.CharField(max_length=200)
# <<<<<<< HEAD
#     # body = models.TextField(blank=True)
#     prompt_text = models.TextField(blank=True)
    
# =======
#     prompt_text = models.TextField(blank=True, max_length=1000) # Double check this
# >>>>>>> main
#     created_at = models.DateTimeField(auto_now_add=True)
#     updated_at = models.DateTimeField(auto_now=True)
#     verified = models.BooleanField(default=False)
#     tags = models.ManyToManyField(Tag, related_name="posts")

#     def __str__(self):
#         return self.title


# class PostContent(models.Model):
#     post = models.ForeignKey(Post, on_delete=models.CASCADE, related_name="contents")
#     output_type = models.CharField(max_length=50, blank=True)
#     output_text = models.TextField(blank=True)
#     screenshot = models.ImageField(upload_to="screenshots/", blank=True, null=True)
#     share_link = models.URLField(blank=True)
#     model_name = models.CharField(max_length=100)
#     model_version = models.CharField(max_length=50)
#     tokens = models.IntegerField(null=True, blank=True)
#     cost = models.FloatField(null=True, blank=True)
#     latency = models.FloatField(null=True, blank=True)


# class Comment(models.Model):
#     creator = models.ForeignKey(Account, on_delete=models.CASCADE)
#     post = models.ForeignKey(Post, on_delete=models.CASCADE, related_name="comments")
#     text = models.TextField()
#     created_at = models.DateTimeField(auto_now_add=True)


# class Vote(models.Model):
#     user = models.ForeignKey(Account, on_delete=models.CASCADE)
#     post = models.ForeignKey(Post, on_delete=models.CASCADE, related_name="votes")
#     value = models.SmallIntegerField()  # 1 for upvote, -1 for downvote

#     class Meta:
#         unique_together = ("user", "post")


# class Email(models.Model):
#     email = models.EmailField(primary_key=True)
#     account = models.ForeignKey(Account, on_delete=models.CASCADE, related_name="emails")
#     is_verified = models.BooleanField(default=False)
#     created_at = models.DateTimeField(auto_now_add=True)

#     def __str__(self):
#         return self.email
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
    
    class Meta:
        permissions = [
            ("mk_post", "Determines if the user can create posts"),
            ("rm_post_self", "Determines if self-created posts can be removed"),
            ("rm_post_other", "Determines if posts not created by the user can be deleted"),
        ]


class PostContent(models.Model):
    post = models.ForeignKey(Post, on_delete=models.CASCADE, related_name="contents")
    output_type = models.CharField(max_length=50, blank=True)
    output_text = models.TextField(blank=True)
    screenshot = models.ImageField(upload_to="screenshots/", blank=True, null=True)
    share_link = models.URLField(blank=True)
    model_name = models.CharField(max_length=100)
    model_version = models.CharField(max_length=50)
    tokens = models.IntegerField(null=True, blank=True)
    cost = models.FloatField(null=True, blank=True)
    latency = models.FloatField(null=True, blank=True)


class Comment(models.Model):
    creator = models.ForeignKey(Account, on_delete=models.CASCADE)
    post = models.ForeignKey(Post, on_delete=models.CASCADE, related_name="comments")
    text = models.TextField()
    created_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        permissions = [
            ("mk_comment_self", "Determines if a given user can create comments for posts that have the creator be the user creating the post."),
            ("mk_comment_other", "Determines if a given user can create comments for posts that have the creator be not the user creating the post."),
            ("rm_comment_self_auth", "Determines if a user can delete comments that they are the author of"),
            ("rm_comment_other_auth", "Determines if a user can delete comments that they are NOT the author of")
            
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
    account = models.ForeignKey(Account, on_delete=models.CASCADE, related_name="emails")
    is_verified = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.email

