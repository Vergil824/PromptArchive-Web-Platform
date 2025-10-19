# Create your views here.
from rest_framework import generics, permissions
from ..models import Post, Comment, Tag, Vote
from ..serializers import PostSerializer, CommentSerializer, TagSerializer, VoteSerializer, PostListItemSerializer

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
        
        self.perform_create(serializer)
        headers = self.get_success_headers(serializer.data)
        return Response(serializer.data, status=201, headers=headers)


class PostListItemsView(generics.ListAPIView):
    """Read-only list optimized for PostListItem (frontend cards)."""
    serializer_class = PostListItemSerializer
    permission_classes = [permissions.AllowAny]

    def get_queryset(self):
        return (
            Post.objects.select_related("creator")
            .prefetch_related("tags", "comments", "votes", "contents")
            .order_by("-created_at")
        )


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