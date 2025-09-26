from django.core.validators import EmailValidator
from django.core.exceptions import ValidationError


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


