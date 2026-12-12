from datetime import timedelta

from django.conf import settings
from django.utils import timezone
from drf_spectacular.authentication import TokenScheme
from rest_framework.authentication import TokenAuthentication
from rest_framework.exceptions import AuthenticationFailed


class ExpiringTokenAuthentication(TokenAuthentication):
    def authenticate_credentials(self, key):
        user, token = super().authenticate_credentials(key)
        if token.created + timedelta(seconds=settings.KAVIN_TOKEN_TTL_SECONDS) <= timezone.now():
            raise AuthenticationFailed("نشست شما منقضی شده است. دوباره وارد شوید.", code="token_expired")
        return user, token


class ExpiringTokenScheme(TokenScheme):
    target_class = ExpiringTokenAuthentication
