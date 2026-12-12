from hashlib import sha256

from rest_framework.throttling import SimpleRateThrottle


class LoginAccountThrottle(SimpleRateThrottle):
    """Additional shared account limit, independent of the Next proxy's IP."""

    scope = "login_account"

    def get_cache_key(self, request, view):
        username = request.data.get("username", "") if isinstance(request.data, dict) else ""
        if not isinstance(username, str):
            username = ""
        digest = sha256(username.strip().encode("utf-8")).hexdigest()
        return self.cache_format % {"scope": self.scope, "ident": digest}
