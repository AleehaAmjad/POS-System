import logging

from django.conf import settings
from django.contrib.auth.tokens import default_token_generator
from django.core.mail import send_mail
from django.utils.encoding import force_bytes
from django.utils.http import urlsafe_base64_encode
from rest_framework import permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView

from .auth_serializers import PasswordResetConfirmSerializer, PasswordResetRequestSerializer
from .models import User

logger = logging.getLogger(__name__)


class PasswordResetRequestView(APIView):
    permission_classes = (permissions.AllowAny,)

    def post(self, request):
        serializer = PasswordResetRequestSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        email = serializer.validated_data['email']
        user = User.objects.filter(email__iexact=email).first()

        if not user:
            return Response(
                {
                    'detail': 'email_not_found',
                    'message': 'No account found with this email address.',
                },
                status=status.HTTP_404_NOT_FOUND,
            )

        if not user.is_active:
            return Response(
                {
                    'detail': 'inactive',
                    'message': 'This account is inactive. Contact your administrator.',
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        uid = urlsafe_base64_encode(force_bytes(user.pk))
        token = default_token_generator.make_token(user)
        frontend = getattr(settings, 'FRONTEND_URL', 'http://localhost:5173').rstrip('/')
        reset_url = f'{frontend}/?uid={uid}&token={token}'

        try:
            send_mail(
                subject='Vv POS — Password reset',
                message=(
                    f'You requested a password reset for your Vv POS account.\n\n'
                    f'Open this link to set a new password:\n{reset_url}\n\n'
                    f'If you did not request this, you can ignore this email.'
                ),
                from_email=getattr(settings, 'DEFAULT_FROM_EMAIL', 'noreply@vvpos.local'),
                recipient_list=[user.email],
                fail_silently=False,
            )
        except Exception:
            logger.exception('Password reset email failed for %s', email)
            return Response(
                {
                    'detail': 'email_send_failed',
                    'message': 'Unable to send password reset email. Please try again later.',
                },
                status=status.HTTP_503_SERVICE_UNAVAILABLE,
            )

        return Response(
            {
                'detail': 'ok',
                'message': 'Password reset email sent successfully.',
            },
            status=status.HTTP_200_OK,
        )


class PasswordResetConfirmView(APIView):
    permission_classes = (permissions.AllowAny,)

    def post(self, request):
        serializer = PasswordResetConfirmSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(
            {'detail': 'ok', 'message': 'Your password has been reset. You can sign in now.'},
            status=status.HTTP_200_OK,
        )
