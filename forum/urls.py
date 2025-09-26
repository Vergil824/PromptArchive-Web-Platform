from django.urls import path
from . import views

urlpatterns = [
    path("post/", views.PostListCreate.as_view(), name="post-list-create"),
    path("post/<int:pk>/", views.PostDetail.as_view(), name="post-detail"),
    path("comments/", views.CommentListCreate.as_view(), name="comment-list-create"),
    path("tags/", views.TagListCreate.as_view(), name="tag-list-create"),
    path("votes/", views.VoteListCreate.as_view(), name="vote-list-create"),
    path("auth/register", views.RegisterView.as_view(), name="auth-register"),
]
