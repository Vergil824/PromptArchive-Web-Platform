from django.core.validators import EmailValidator
from django.core.exceptions import ValidationError
from rest_framework.response import Response
from rest_framework import status
from uuid import uuid4


def is_email_valid_via_sweepmails(email: str) -> bool:
    """Validate email syntax and (optionally) integrate with SweepMails.

    For now, performs robust syntax validation. External validation can be added later.
    Tests can patch this function to simulate external invalidation.
    """
    validator = EmailValidator()
    try:
        validator(email)
    except ValidationError:
        return False
    return True


def error_envelope(code: str, message: str, fields=None, status_code=status.HTTP_400_BAD_REQUEST, trace_id: str | None = None):
    """Return standardized error envelope with optional trace_id."""
    payload = {
        "error": {
            "code": code,
            "message": message,
            "fields": fields or {}
        }
    }
    payload["trace_id"] = trace_id or str(uuid4())
    return Response(payload, status=status_code)

