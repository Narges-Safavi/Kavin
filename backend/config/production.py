"""Production entry point: DJANGO_SETTINGS_MODULE=config.production."""
import os
from urllib.parse import urlsplit

from django.core.exceptions import ImproperlyConfigured

os.environ.setdefault("KAVIN_DEBUG", "0")

from .settings import *  # noqa: E402,F403

if DEBUG:
    raise ImproperlyConfigured("KAVIN_DEBUG must be 0 in production.")
if len(SECRET_KEY) < 50 or SECRET_KEY.startswith("django-insecure-"):
    raise ImproperlyConfigured("Set a random KAVIN_SECRET_KEY of at least 50 characters.")
if not ALLOWED_HOSTS or "*" in ALLOWED_HOSTS:
    raise ImproperlyConfigured("Set explicit KAVIN_ALLOWED_HOSTS.")
if DATABASES["default"]["ENGINE"] != "django.db.backends.postgresql":
    raise ImproperlyConfigured("Production requires PostgreSQL.")

if KAVIN_PASSWORD_RESET_URL:
    reset_url = urlsplit(KAVIN_PASSWORD_RESET_URL)
    if reset_url.scheme != "https" or not reset_url.hostname or reset_url.fragment or reset_url.query:
        raise ImproperlyConfigured("Set a trusted HTTPS KAVIN_PASSWORD_RESET_URL without query or fragment.")
    if not EMAIL_HOST:
        raise ImproperlyConfigured("Set KAVIN_EMAIL_HOST to enable password reset.")

DATABASES["default"]["CONN_MAX_AGE"] = 60
DATABASES["default"]["CONN_HEALTH_CHECKS"] = True
DATABASES["default"]["OPTIONS"] = {
    "connect_timeout": 5,
    "options": "-c statement_timeout=15000 -c lock_timeout=5000",
    "sslmode": os.getenv("KAVIN_DB_SSLMODE", "prefer"),
}
CACHES = {"default": {
    "BACKEND": "django.core.cache.backends.db.DatabaseCache",
    "LOCATION": "kavin_cache",
    "OPTIONS": {"MAX_ENTRIES": 100000},
}}
SECURE_HSTS_SECONDS = 31536000
SECURE_HSTS_INCLUDE_SUBDOMAINS = os.getenv("KAVIN_HSTS_SUBDOMAINS") == "1"
SECURE_HSTS_PRELOAD = SECURE_HSTS_INCLUDE_SUBDOMAINS and os.getenv("KAVIN_HSTS_PRELOAD") == "1"
SESSION_COOKIE_SECURE = True
CSRF_COOKIE_SECURE = True
SECURE_SSL_REDIRECT = True
CSRF_TRUSTED_ORIGINS = env_list("KAVIN_CSRF_TRUSTED_ORIGINS")
# Enable only when a controlled proxy strips the incoming header and sets its own.
if os.getenv("KAVIN_TRUST_PROXY_HTTPS") == "1":
    SECURE_PROXY_SSL_HEADER = ("HTTP_X_FORWARDED_PROTO", "https")
DATA_UPLOAD_MAX_MEMORY_SIZE = 65536
LOGGING = {
    "version": 1, "disable_existing_loggers": False,
    "handlers": {"console": {"class": "logging.StreamHandler"}},
    "root": {"handlers": ["console"], "level": "INFO"},
    "loggers": {"django.security": {"handlers": ["console"], "level": "WARNING", "propagate": False}},
}
