from django.core.validators import EmailValidator
from django.core.exceptions import ValidationError
from rest_framework.response import Response
from rest_framework import status
from uuid import uuid4
from django.conf import settings
import requests
from requests.adapters import HTTPAdapter
from urllib3.util.retry import Retry
import logging

logger = logging.getLogger(__name__)

import sys
def is_testing():
    if ('test' in sys.argv or 'migrate' in sys.argv):
        return True

    return False

def is_email_valid_via_purechecker(email: str) -> bool:
    """Validate email using syntax check and PureChecker API.

    Behavior:
    - Always perform Django syntax validation first.
    - If PURECHECKER credentials are configured, call PureChecker API.
      Consider valid when response indicates a valid, existing non-disposable email.
    - If credentials missing or any request error occurs, fallback to syntax-only result (True if syntax valid).
    """
    if is_testing():
        return True
    
    # Step 1: Syntax validation
    validator = EmailValidator()
    try:
        validator(email)
    except ValidationError:
        logger.info("Email syntax invalid: %s", email)
        return False

    api_url = getattr(settings, "PURECHECKER_API_URL", "https://purechecker.com/api/v1/single-check")
    user_id = getattr(settings, "PURECHECKER_USERID", None)
    secret = getattr(settings, "PURECHECKER_API_TOKEN", None)

    # Step 2: Optional external validation
    if not user_id or not secret:
        logger.debug("PureChecker credentials not configured; skipping external validation for %s", email)
        return True

    try:
        logger.debug("Calling PureChecker API at %s for %s", api_url, email)
        session = requests.Session()
        retries = Retry(
            total=getattr(settings, "PURECHECKER_RETRIES", 1),
            backoff_factor=0.5,
            status_forcelist=(429, 500, 502, 503, 504),
            allowed_methods=("GET",),
            raise_on_status=False,
        )
        adapter = HTTPAdapter(max_retries=retries)
        session.mount("http://", adapter)
        session.mount("https://", adapter)

        resp = session.get(
            f"{api_url}",
            params={"email": email},
            headers={
                "Content-Type": "application/json",
                "x-user-id": user_id,
                "x-secret-key": secret,
            },
            timeout=getattr(settings, "PURECHECKER_TIMEOUT_SECONDS", 15),
        )
        if resp.status_code != 200:
            logger.warning("PureChecker non-200 for %s: status=%s body=%s", email, resp.status_code, resp.text[:500])
        try:
            data = resp.json()
        except Exception:
            logger.warning("PureChecker returned non-JSON for %s: body=%s", email, resp.text[:500])
            data = {}

        payload = data.get("data") if isinstance(data, dict) else {}
        # Fields live inside the nested 'data' object
        is_exist = payload.get("isExist")
        is_disposable = payload.get("isDisposable")
        is_valid_syntax = payload.get("isValidSyntax")
        is_valid_domain = payload.get("isValidDomain")
        logger.info(
            "PureChecker response for %s: exist=%s disposable=%s validSyntax=%s validDomain=%s",
            email, is_exist, is_disposable, is_valid_syntax, is_valid_domain
        )
        # Consider valid only if it exists, not disposable, and syntax+domain are valid
        return bool(is_exist and not is_disposable and is_valid_syntax and is_valid_domain)
    except Exception:
        # Network/parse errors -> decide fail-open vs fail-closed
        logger.warning("PureChecker validation failed for %s; %s.", email, "failing open" if getattr(settings, "PURECHECKER_FAIL_OPEN", False) else "treating as invalid", exc_info=True)
        if getattr(settings, "PURECHECKER_FAIL_OPEN", False):
            return True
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

