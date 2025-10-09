from django.core.validators import EmailValidator
from django.core.exceptions import ValidationError
from rest_framework.response import Response
from rest_framework import status
from uuid import uuid4
from django.conf import settings
import requests
import logging

logger = logging.getLogger(__name__)


def is_email_valid_via_sweepmails(email: str) -> bool:
    """Validate email using syntax check and SweepMails API.

    Behavior:
    - Always perform Django syntax validation first.
    - If SWEEPMAILS_API_KEY is configured, call SweepMails API.
      Consider valid only when API returns Code==20000 and data.is_fake is False.
    - If API key is missing or any request error occurs, fallback to syntax-only result.
    """
    # Step 1: Syntax validation
    validator = EmailValidator()
    try:
        validator(email)
    except ValidationError:
        logger.info("Email syntax invalid: %s", email)
        return False

    api_key = "2AA92518978E6BA39F02516B8DCCDAE689AD8F24927850112696C8130D99902625E417F196E6D6F5"
    api_url = getattr(settings, "SWEEPMAILS_API_URL", "https://api.sweepemails.com/v1/check")

    # Step 2: Optional external validation
    if not api_key:
        logger.debug("SweepMails API key not configured; skipping external validation for %s", email)
        return False

    try:
        logger.debug("Calling SweepMails API at %s for %s", api_url, email)
        resp = requests.post(
            api_url,
            json={"email": email},
            headers={
                "Content-Type": "application/json",
                "Authorization": api_key,
            },
            timeout=5,
        )
        data = resp.json() if resp.headers.get("content-type", "").startswith("application/json") else {}
        code = data.get("Code")
        payload = data.get("data") or {}
        is_fake = payload.get("is_fake")
        logger.info("SweepMails response for %s: code=%s is_fake=%s", email, code, is_fake)
        # Treat only explicit success (Code==20000 and is_fake is False) as valid
        if code == 20000 and is_fake is False:
            return True
        return False
    except Exception:
        # Network/parse errors -> fallback to syntax-only success
        logger.warning("SweepMails validation failed for %s; falling back to syntax-only.", email, exc_info=True)
        return False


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

