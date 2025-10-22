from rest_framework import generics, permissions, status
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle, SimpleRateThrottle
from rest_framework.views import APIView
from rest_framework.exceptions import Throttled
from rest_framework_simplejwt.tokens import RefreshToken, AccessToken
from rest_framework_simplejwt.exceptions import TokenError
from django.contrib.auth import get_user_model
from django.conf import settings
from uuid import uuid4
from ..models import Post, Comment, Tag, Vote, Email
from ..serializers import RegisterSerializer, LoginSerializer, UserProfileSerializer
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
        
        # Grant basic commenting permissions to new users
        from django.contrib.auth.models import Permission
        try:
            comment_self_perm = Permission.objects.get(codename="mk_comment_self")
            comment_other_perm = Permission.objects.get(codename="mk_comment_other")
            like_other_perm = Permission.objects.get(codename="mk_like_other")
            dislike_other_perm = Permission.objects.get(codename="mk_dislike_other")
            mk_post_perm = Permission.objects.get(codename="mk_post")
            rm_post_self_perm = Permission.objects.get(codename="rm_post_self")
            rm_comment_self_perm = Permission.objects.get(codename="rm_comment_self_auth")
            
            account.user_permissions.add(
                comment_self_perm, comment_other_perm, 
                like_other_perm, dislike_other_perm,
                mk_post_perm, rm_post_self_perm, rm_comment_self_perm
            )
        except Permission.DoesNotExist:
            logger.warning("Some permissions not found - user may have limited functionality")
        
        refresh = RefreshToken.for_user(account)
        
        # Create response with access token and username
        response = Response({
            "access": str(refresh.access_token),
            "username": str(account.username),
            "display_name": str(account.display_name) if account.display_name else None,
        }, status=status.HTTP_201_CREATED)
        
        # Set refresh token in httpOnly cookie with secure settings
        response.set_cookie(
            key='refresh_token',
            value=str(refresh),
            httponly=True,  # Prevents JavaScript from reading it
            secure=not settings.DEBUG,  # Only send over HTTPS in production
            samesite= 'Strict' if not settings.DEBUG else 'Lax',  # Prevents CSRF attacks
            max_age=60 * 60 * 24 * 3,  # 3 days (match REFRESH_TOKEN_LIFETIME)
            path='/api/auth/',  # Only send cookie to auth endpoints
        )
        
        return response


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


class SessionView(APIView):
    """Combine login (POST) and logout (DELETE) into one controller."""
    throttle_classes = [LoginUsernameIpThrottle]

    def get_permissions(self):
        # DELETE (logout) requires auth; POST (login) is public
        if self.request.method == 'DELETE':
            return [permissions.IsAuthenticated()]
        return [permissions.AllowAny()]

    def get_throttles(self):
        # Throttle only POST login
        if self.request.method == 'POST':
            return [throttle() for throttle in self.throttle_classes]
        return []

    def throttled(self, request, wait):
        # DRF expects this to raise to halt request processing
        raise Throttled(wait=wait)

    def handle_exception(self, exc):
        if isinstance(exc, Throttled):
            response = error_envelope(
                code="RATE_LIMIT_EXCEEDED",
                message="Too many login attempts. Please try again later.",
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            )
            if getattr(exc, 'wait', None) is not None:
                response["Retry-After"] = str(int(exc.wait))
            return response
        return super().handle_exception(exc)

    # Endpoint: POST /api/auth/session → login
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
        
        response = Response({
            "access": str(refresh.access_token),
            "username": str(user.username),
            "display_name": str(user.display_name) if user.display_name else None,
        }, status=status.HTTP_200_OK)
        
        response.set_cookie(
            key='refresh_token',
            value=str(refresh),
            httponly=True,
            secure=not settings.DEBUG,
            samesite= 'Strict' if not settings.DEBUG else 'Lax',
            max_age=60 * 60 * 24 * 3,
            path='/api/auth/',
        )
        return response

    # DELETE /auth/session → logout
    def delete(self, request):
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
                pass

        # Attempt to blacklist the refresh token from httpOnly cookie
        refresh_str = request.COOKIES.get('refresh_token')
        if refresh_str:
            try:
                refresh_token = RefreshToken(refresh_str)
                refresh_token.blacklist()
            except TokenError:
                pass

        response = Response({"detail": "Logged out"}, status=status.HTTP_200_OK)
        response.delete_cookie('refresh_token', path='/api/auth/')
        return response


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

    def delete(self, request):
        """Delete the authenticated user's account and clear auth cookies.

        Security note: We also attempt to blacklist the presented access token
        similar to Logout to reduce reuse risk, then delete the refresh cookie.
        """
        # Blacklist access token if present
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
                pass

        refresh_str = request.COOKIES.get('refresh_token')
        if refresh_str:
            try:
                refresh_token = RefreshToken(refresh_str)
                refresh_token.blacklist()
            except TokenError:
                # Invalid/expired refresh token from cookie; ignore
                pass

        # Delete the user account
        user = request.user
        user.delete()

        # Respond and clear refresh_token cookie (scoped to /api/auth/)
        response = Response({"detail": "Account deleted"}, status=status.HTTP_200_OK)
        response.delete_cookie('refresh_token', path='/api/auth/')
        return response


class RefreshTokenView(APIView):
    """Refresh access token using the refresh token from httpOnly cookie."""
    permission_classes = [permissions.AllowAny]
    
    def post(self, request):
        # Get refresh token from httpOnly cookie
        refresh_token_str = request.COOKIES.get('refresh_token')
        
        if not refresh_token_str:
            return error_envelope(
                code="AUTH_REFRESH_TOKEN_MISSING",
                message="Refresh token not found in cookie.",
                status_code=status.HTTP_401_UNAUTHORIZED,
            )
        
        try:
            # Validate and decode the refresh token
            refresh_token = RefreshToken(refresh_token_str)
            
            # Generate a new access token
            new_access_token = str(refresh_token.access_token)
            
            # Return the new access token
            response = Response({
                "access": new_access_token,
            }, status=status.HTTP_200_OK)
            
            return response
            
        except TokenError as e:
            return error_envelope(
                code="AUTH_INVALID_REFRESH_TOKEN",
                message="Invalid or expired refresh token.",
                status_code=status.HTTP_401_UNAUTHORIZED,
            )