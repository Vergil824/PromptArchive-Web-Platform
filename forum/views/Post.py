from django.shortcuts import render
from rest_framework import status, permissions

from ..permissions import can_perform

# Create your views here.
from rest_framework import generics, permissions
from ..models import Post, Comment, Tag, Vote
from ..serializers import PostSerializer, CommentSerializer, TagSerializer, VoteSerializer


# ---- POSTS ----
# class PostListCreate(generics.ListCreateAPIView):
#     queryset = Post.objects.all().order_by("-created_at")
#     serializer_class = PostSerializer
#     permission_classes = [permissions.IsAuthenticatedOrReadOnly]

#     def perform_create(self, serializer):
#         serializer.save(creator=self.request.user)

from rest_framework.response import Response

class PostListCreate(generics.ListCreateAPIView):
    queryset = Post.objects.all().order_by("-created_at")
    serializer_class = PostSerializer
    permission_classes = [permissions.IsAuthenticatedOrReadOnly]

    def perform_create(self, serializer):
        serializer.save(creator=self.request.user)

    # Override create to print errors
    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        if not serializer.is_valid():
            # Print errors to console for debugging
            print("POST data received:", request.data)
            print("Serializer errors:", serializer.errors)
            return Response(serializer.errors, status=400)
        
        if not request.user.has_perm("forum.mk_post"):
            return Response({"detail": "User has no permission to perform this action"}, status = status.HTTP_401_UNAUTHORIZED)
        
        self.perform_create(serializer)
        headers = self.get_success_headers(serializer.data)
        return Response(serializer.data, status=201, headers=headers)


class PostDetail(generics.RetrieveDestroyAPIView):
    queryset = Post.objects.all()
    serializer_class = PostSerializer
    permission_classes = [permissions.IsAuthenticatedOrReadOnly]


# ---- COMMENTS ----
class CommentListCreate(generics.ListCreateAPIView):
    queryset = Comment.objects.all()
    serializer_class = CommentSerializer
    permission_classes = [permissions.IsAuthenticatedOrReadOnly]

    def perform_create(self, serializer):
        serializer.save(creator=self.request.user)


# ---- TAGS ----
class TagListCreate(generics.ListCreateAPIView):
    queryset = Tag.objects.all()
    serializer_class = TagSerializer
    permission_classes = [permissions.IsAuthenticatedOrReadOnly]


# ---- VOTES ----
class VoteListCreate(generics.ListCreateAPIView):
    queryset = Vote.objects.all()
    serializer_class = VoteSerializer
    permission_classes = [permissions.IsAuthenticated]