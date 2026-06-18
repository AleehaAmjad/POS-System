from django.contrib.auth.tokens import default_token_generator
from django.db.models import Q
from django.utils.encoding import force_str
from django.utils.http import urlsafe_base64_decode
from rest_framework import serializers
from rest_framework.exceptions import AuthenticationFailed
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer

from .email_utils import normalize_email
from .models import User


class CustomTokenObtainPairSerializer(TokenObtainPairSerializer):
    """JWT login with email-or-username lookup and explicit password validation."""

    @classmethod
    def get_token(cls, user):
        token = super().get_token(user)
        token['role'] = user.role
        if getattr(user, 'store_id', None):
            token['store_public_id'] = str(user.store.public_id)
        return token

    def validate(self, attrs):
        login_id = (attrs.get('username') or '').strip()
        password = attrs.get('password') or ''

        if not login_id or not password:
            raise AuthenticationFailed(
                {'detail': 'invalid_credentials', 'message': 'Please enter your email and password.'},
                code='invalid_credentials',
            )

        lookup = login_id
        try:
            lookup = normalize_email(login_id)
        except ValueError:
            pass

        user = User.objects.filter(
            Q(email__iexact=lookup) | Q(username__iexact=login_id)
        ).first()

        if not user:
            raise AuthenticationFailed(
                {
                    'detail': 'email_not_found',
                    'message': 'No account found with this email address.',
                },
                code='email_not_found',
            )

        if not user.is_active:
            raise AuthenticationFailed(
                {'detail': 'inactive', 'message': 'This account is inactive. Contact your administrator.'},
                code='inactive',
            )

        if not user.check_password(password):
            raise AuthenticationFailed(
                {
                    'detail': 'invalid_password',
                    'message': 'Incorrect password. Please try again or use Forgot Password.',
                },
                code='invalid_password',
            )

        refresh = self.get_token(user)
        return {'refresh': str(refresh), 'access': str(refresh.access_token)}


class PasswordResetRequestSerializer(serializers.Serializer):
    email = serializers.EmailField()

    def validate_email(self, value):
        return normalize_email(value)


class PasswordResetConfirmSerializer(serializers.Serializer):
    uid = serializers.CharField()
    token = serializers.CharField()
    new_password = serializers.CharField(write_only=True, min_length=6)

    def validate(self, attrs):
        try:
            uid = force_str(urlsafe_base64_decode(attrs['uid']))
            user = User.objects.get(pk=uid)
        except (TypeError, ValueError, OverflowError, User.DoesNotExist):
            raise serializers.ValidationError({'uid': 'Invalid reset link.'})

        if not default_token_generator.check_token(user, attrs['token']):
            raise serializers.ValidationError({'token': 'Invalid or expired reset link.'})

        attrs['user'] = user
        return attrs

    def save(self):
        user = self.validated_data['user']
        user.set_password(self.validated_data['new_password'])
        user.save(update_fields=['password'])
        return user
