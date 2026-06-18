"""Shared email normalization for auth, registration, and contact flows."""

from django.core.validators import EmailValidator
from django.core.exceptions import ValidationError as DjangoValidationError


_email_validator = EmailValidator()


def normalize_email(value: str) -> str:
    """Lowercase and strip email; raises ValueError if invalid."""
    email = (value or '').strip().lower()
    if not email:
        raise ValueError('Email is required.')
    try:
        _email_validator(email)
    except DjangoValidationError as exc:
        raise ValueError('Enter a valid email address.') from exc
    return email
