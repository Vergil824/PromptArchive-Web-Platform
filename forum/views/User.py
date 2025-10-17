from rest_framework import generics, permissions, status
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle, SimpleRateThrottle
from rest_framework.views import APIView
from rest_framework_simplejwt.tokens import RefreshToken, AccessToken
from rest_framework_simplejwt.exceptions import TokenError
from django.contrib.auth import get_user_model
from uuid import uuid4
from ..models import Post, Comment, Tag, Vote, Email
from ..serializers import RegisterSerializer, LoginSerializer, PostSerializer, UserProfileSerializer
from ..utils import error_envelope
import logging

logger = logging.getLogger(__name__)


class RegisterView(APIView):
    permission_classes = [permissions.AllowAny]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "register"

    def post(self, request):
        serializer = RegisterSerializer(data=request.data)
        if not serializer.is_valid():
            # Log validation errors without exposing raw password
            safe_payload = {
                "username": request.data.get("username"),
                "email": request.data.get("email"),
                "password_len": len(request.data.get("password") or ""),
            }
            logger.info("Registration validation failed: payload=%s errors=%s", safe_payload, serializer.errors)
            field_errors = {}
            for field, errors in serializer.errors.items():
                field_errors[field] = errors
            return error_envelope(
                code="VALIDATION_ERROR",
                message="Invalid registration data.",
                fields=field_errors,
                status_code=status.HTTP_400_BAD_REQUEST,
            )

        account = serializer.save()
        refresh = RefreshToken.for_user(account)
        return Response({
            "access": str(refresh.access_token),
            "refresh": str(refresh),
            "username": str(account.username),
        }, status=status.HTTP_201_CREATED)


class LoginUsernameIpThrottle(SimpleRateThrottle):
    scope = "login"

    def get_cache_key(self, request, view):
        ident = self.get_ident(request)
        try:
            raw_name = (request.data.get("username") or "").strip()
        except Exception:
            raw_name = ""
        token = raw_name if raw_name else "_blank_"
        return f"throttle_{self.scope}_{ident}_{token}"


class LoginView(APIView):
    permission_classes = [permissions.AllowAny]
    throttle_classes = [LoginUsernameIpThrottle]

    def throttled(self, request, wait):
        resp = error_envelope(
            code="RATE_LIMIT_EXCEEDED",
            message="Too many login attempts. Please try again later.",
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
        )
        if wait is not None:
            resp["Retry-After"] = str(int(wait))
        return resp

    def post(self, request):
        trace_id = str(uuid4())
        serializer = LoginSerializer(data=request.data)
        if not serializer.is_valid():
            return error_envelope(
                code="VALIDATION_ERROR",
                message="Invalid login data.",
                fields=serializer.errors,
                status_code=status.HTTP_400_BAD_REQUEST,
                trace_id=trace_id,
            )

        username = serializer.validated_data["username"]
        password = serializer.validated_data["password"]

        User = get_user_model()
        user = User.objects.filter(username__iexact=username).first()
        if not user or not user.check_password(password):
            return error_envelope(
                code="AUTH_INVALID_CREDENTIALS",
                message="Invalid username or password.",
                status_code=status.HTTP_401_UNAUTHORIZED,
                trace_id=trace_id,
            )

        if not user.is_active:
            return error_envelope(
                code="AUTH_ACCOUNT_DISABLED",
                message="Account is disabled.",
                status_code=status.HTTP_403_FORBIDDEN,
                trace_id=trace_id,
            )

        refresh = RefreshToken.for_user(user)
        return Response({
            "access": str(refresh.access_token),
            "refresh": str(refresh),
            "username": str(user.username),
        }, status=status.HTTP_200_OK)

class LogoutView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        """Blacklist both refresh and access tokens on logout.
        The client should send the refresh token in the body; access token comes from Authorization header.
        """
        refresh_str = request.data.get("refresh")

        # Attempt to blacklist the refresh token first (if provided)
        if refresh_str:
            try:
                refresh_token = RefreshToken(refresh_str)
                # Blacklist refresh token (idempotent if already blacklisted)
                try:
                    refresh_token.blacklist()
                except AttributeError:
                    # If blacklist mixin not available, ignore silently
                    pass
            except TokenError:
                # Invalid/expired refresh token; proceed to handle access token
                pass

        # Extract bearer access token from Authorization header
        auth_header = request.META.get("HTTP_AUTHORIZATION", "")
        token_str = ""
        if auth_header.lower().startswith("bearer "):
            token_str = auth_header.split(" ", 1)[1].strip()

        if token_str:
            try:
                access_token = AccessToken(token_str)
                try:
                    access_token.blacklist()
                except AttributeError:
                    pass
            except TokenError:
                # Access token invalid/expired; nothing else to do
                pass

        return Response({"detail": "Logged out"}, status=status.HTTP_200_OK)


class UserProfileView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        """Get the authenticated user's profile"""
        serializer = UserProfileSerializer(request.user)
        return Response(serializer.data, status=status.HTTP_200_OK)

    def patch(self, request):
        """Update the authenticated user's profile"""
        serializer = UserProfileSerializer(request.user, data=request.data, partial=True)
        if not serializer.is_valid():
            return error_envelope(
                code="VALIDATION_ERROR",
                message="Invalid profile data.",
                fields=serializer.errors,
                status_code=status.HTTP_400_BAD_REQUEST,
            )
        serializer.save()
        return Response(serializer.data, status=status.HTTP_200_OK)