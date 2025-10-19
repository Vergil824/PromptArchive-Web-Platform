from django.urls import path
from forum.views import (
    SessionView,
    RegisterView,
    UserProfileView,
    RefreshTokenView,
    PostListCreate,
    PostDetail,
    PostListItemsView,
    LikePostView,
    DislikePostView,
)

urlpatterns = [
    # Posts
    #path("posts/", PostListCreate.as_view(), name="post-list-create"),
    path("posts/", PostListItemsView.as_view(), name="post-list-items"),
    path("posts/<int:pk>/", PostDetail.as_view(), name="post-detail"),

    # Authentication
    path("user/", RegisterView.as_view(), name="auth-register"),
    path("auth/session", SessionView.as_view(), name="auth-session"),  # POST login / DELETE logout
    path("auth/session/refresh", RefreshTokenView.as_view(), name="auth-session-refresh"),

    # User Profile
    path("user/profile", UserProfileView.as_view(), name="user-profile"),

    # Voting
    path("post/<int:post_id>/upvote", LikePostView.as_view(), name="post-like"),
    path("post/<int:post_id>/downvote", DislikePostView.as_view(), name="post-dislike"),
]