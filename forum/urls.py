from django.urls import path

# User authentication and profile views
from .views.User import (
    SessionView,
    RegisterView,
    UserProfileView,
    RefreshTokenView,
    AdminUserListView,
    AdminUserDeleteView,
)

# Post management and interaction views
from .views.Posts import (
    CreatePostView,
    PostListItemsView,
    PostDetailUpdateView,
    DeletePostView,
    CommentCreateView,
    CommentDeleteView,
    CommentUpdateView,
    PublicTagList,
    AIModelListView,
    LikePostView,
    DislikePostView,
    VerifyPostView,
)

# Image upload utilities
from .views.ImageUpload import (
    test_image_upload, 
    test_image_delete,
)

urlpatterns = [
    # === USER AUTHENTICATION & PROFILE ===
    path("user/", RegisterView.as_view(), name="auth-register"),
    path("auth/session", SessionView.as_view(), name="auth-session"), # POST login / DELETE logout
    path("auth/session/refresh", RefreshTokenView.as_view(), name="auth-session-refresh"),
    path("user/profile", UserProfileView.as_view(), name="user-profile"),

    # === POST MANAGEMENT & CONTENT ===
    path("post/", CreatePostView.as_view(), name="post-create"),
    path("posts/", PostListItemsView.as_view(), name="post-list-items"),
    path("post/<int:pk>/", PostDetailUpdateView.as_view(), name="post-detail"),
    path("post/<int:post_id>/delete/", DeletePostView.as_view(), name="post-delete"),
    path("tags/", PublicTagList.as_view(), name="tag-list"),
    path("ai-models/", AIModelListView.as_view(), name="ai-model-list"),
    
    # Post voting/interaction
    path("post/<int:post_id>/upvote", LikePostView.as_view(), name="post-like"),
    path("post/<int:post_id>/downvote", DislikePostView.as_view(), name="post-dislike"),
    path("post/<int:post_id>/verify", VerifyPostView.as_view(), name="post-verify"),
    
    # Comment management
    path("post/<int:post_id>/comments/", CommentCreateView.as_view(), name="comment-create"),
    path("comment/<int:comment_id>/delete/", CommentDeleteView.as_view(), name="comment-delete"),
    path("comment/<int:comment_id>/", CommentUpdateView.as_view(), name="comment-update"),

    # === IMAGE UPLOAD UTILITIES ===
    path("test-upload/", test_image_upload, name="test-image-upload"),
    path("test-upload/<str:filename>/", test_image_delete, name="test-image-delete"),

    # === ADMIN ENDPOINTS ===
    path("admin/users/", AdminUserListView.as_view(), name="admin-user-list"),
    path("admin/users/<int:user_id>/delete/", AdminUserDeleteView.as_view(), name="admin-user-delete"),
]