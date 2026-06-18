from rest_framework import generics, permissions, status
from rest_framework.response import Response

from .models import ContactSubmission
from .serializers import ContactSubmissionSerializer


class ContactSubmissionCreateView(generics.CreateAPIView):
    """Public contact form submission."""

    queryset = ContactSubmission.objects.all()
    serializer_class = ContactSubmissionSerializer
    permission_classes = (permissions.AllowAny,)

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        submission = serializer.save()
        return Response(
            {
                'detail': 'ok',
                'message': 'Thank you. Your request has been submitted successfully.',
                'id': submission.id,
            },
            status=status.HTTP_201_CREATED,
        )
