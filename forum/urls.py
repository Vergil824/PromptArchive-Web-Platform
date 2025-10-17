# from django.urls import path
# <<<<<<< HEAD
# from forum.views import LoginView, RegisterView, PostListCreate, PostDetail
# =======
# from forum.views import *
# >>>>>>> main

# urlpatterns = [
#     path("posts/", PostListCreate.as_view(), name="post-list-create"),
#     path("posts/<int:pk>/", PostDetail.as_view(), name="post-detail"),
    
#     #path("comments/", views.CommentListCreate.as_view(), name="comment-list-create"),
#     #path("tags/", views.TagListCreate.as_view(), name="tag-list-create"),
#     #path("votes/", views.VoteListCreate.as_view(), name="vote-list-create"),
    
#     path("auth/register", RegisterView.as_view(), name="auth-register"),
#     path("auth/login", LoginView.as_view(), name="auth-login"),
#     path("auth/logout", LogoutView.as_view(), name="auth-logout"),

#     # Voting
#     path("post/<int:post_id>/vote/like", LikePostView.as_view(), name="post-like"),
#     path("post/<int:post_id>/vote/dislike", DislikePostView.as_view(), name="post-dislike"),
# ]

from django.urls import path
from forum.views import (
    LoginView,
    RegisterView,
    LogoutView,
    UserProfileView,
    PostListCreate,
    PostDetail,
    LikePostView,
    DislikePostView,
)

urlpatterns = [
    # Posts
    path("posts/", PostListCreate.as_view(), name="post-list-create"),
    path("posts/<int:pk>/", PostDetail.as_view(), name="post-detail"),

    # Authentication
    path("auth/register", RegisterView.as_view(), name="auth-register"),
    path("auth/login", LoginView.as_view(), name="auth-login"),
    path("auth/logout", LogoutView.as_view(), name="auth-logout"),

    # User Profile
    path("user/profile", UserProfileView.as_view(), name="user-profile"),

    # Voting
    path("post/<int:post_id>/vote/like", LikePostView.as_view(), name="post-like"),
    path("post/<int:post_id>/vote/dislike", DislikePostView.as_view(), name="post-dislike"),
]
