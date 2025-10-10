from django.urls import path
from forum.views import LoginView, RegisterView, LogoutView

urlpatterns = [
    #path("post/", views.PostListCreate.as_view(), name="post-list-create"),
    #path("post/<int:pk>/", views.PostDetail.as_view(), name="post-detail"),
    #path("comments/", views.CommentListCreate.as_view(), name="comment-list-create"),
    #path("tags/", views.TagListCreate.as_view(), name="tag-list-create"),
    #path("votes/", views.VoteListCreate.as_view(), name="vote-list-create"),
    path("auth/register", RegisterView.as_view(), name="auth-register"),
    path("auth/login", LoginView.as_view(), name="auth-login"),
    path("auth/logout", LogoutView.as_view(), name="auth-logout"),
]
