from django.urls import path
from forum.views import (
    SessionView,
    RegisterView,
    UserProfileView,
    RefreshTokenView,
    PostListCreate,
    PostDetail,
    PostListItemsView,
    PublicTagList,
    AIModelListView,
    LikePostView,
    DislikePostView,
)
from .views.ImageUpload import test_image_upload, test_image_delete

urlpatterns = [
    # Posts
    path("post/", PostListCreate.as_view(), name="post-create"),
    path("posts/", PostListItemsView.as_view(), name="post-list-items"),
    # path("posts/<int:pk>/", PostDetail.as_view(), name="post-detail"),
    path("tags/", PublicTagList.as_view(), name="tag-list"),
    path("ai-models/", AIModelListView.as_view(), name="ai-model-list"),

    # Authentication
    path("user/", RegisterView.as_view(), name="auth-register"),
    path("auth/session", SessionView.as_view(), name="auth-session"),  # POST login / DELETE logout
    path("auth/session/refresh", RefreshTokenView.as_view(), name="auth-session-refresh"),

    # User Profile
    path("user/profile", UserProfileView.as_view(), name="user-profile"),

    # Voting
    path("post/<int:post_id>/upvote", LikePostView.as_view(), name="post-like"),
    path("post/<int:post_id>/downvote", DislikePostView.as_view(), name="post-dislike"),
    
    # Test endpoints for Supabase Storage
    path("test-upload/", test_image_upload, name="test-image-upload"),
    path("test-upload/<str:filename>/", test_image_delete, name="test-image-delete"),
]