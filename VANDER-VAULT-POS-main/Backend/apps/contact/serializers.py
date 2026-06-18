from rest_framework import serializers

from apps.users.email_utils import normalize_email

from .models import ContactSubmission


class ContactSubmissionSerializer(serializers.ModelSerializer):
    name = serializers.CharField(source='full_name', max_length=200)
    comments = serializers.CharField(source='message')

    class Meta:
        model = ContactSubmission
        fields = ('name', 'email', 'phone', 'comments')

    def validate_email(self, value):
        return normalize_email(value)

    def validate_name(self, value):
        name = (value or '').strip()
        if not name:
            raise serializers.ValidationError('Name is required.')
        return name

    def validate_phone(self, value):
        return (value or '').strip()

    def validate_comments(self, value):
        message = (value or '').strip()
        if not message:
            raise serializers.ValidationError('Message is required.')
        return message
