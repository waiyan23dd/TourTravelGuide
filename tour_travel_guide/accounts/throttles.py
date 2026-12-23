# accounts/throttles.py

import hashlib

from rest_framework.throttling import SimpleRateThrottle


class PasswordResetIPThrottle(SimpleRateThrottle):
    scope = "password_reset_ip"

    def get_cache_key(self, request, view):
        if request.method != "POST":
            return None

        return self.cache_format % {
            "scope": self.scope,
            "ident": self.get_ident(request),
        }


class PasswordResetEmailThrottle(SimpleRateThrottle):
    scope = "password_reset_email"

    def get_cache_key(self, request, view):
        if request.method != "POST":
            return None

        email = request.data.get("email", "")

        if not email:
            return None

        # Hash the email so the raw address is not stored in the cache key.
        email_hash = hashlib.sha256(
            email.strip().lower().encode("utf-8")
        ).hexdigest()

        return self.cache_format % {
            "scope": self.scope,
            "ident": email_hash,
        }


class PasswordChangeUserThrottle(SimpleRateThrottle):
    scope = "password_change_user"

    def get_cache_key(self, request, view):
        if not request.user or not request.user.is_authenticated:
            return None

        return self.cache_format % {
            "scope": self.scope,
            "ident": str(request.user.pk),
        }