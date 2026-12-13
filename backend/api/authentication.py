"""Token authentication that also maintains ``User.last_seen``.

DRF authentication runs inside the view, so a middleware cannot see the
authenticated user. Doing the presence update here keeps it in one place and
makes every API call count as an activity heartbeat (the app polls every few
seconds, which is exactly what "online" should mean).
"""

from datetime import timedelta

from django.utils import timezone
from rest_framework.authentication import TokenAuthentication

from .models import User

#: Presence is written at most once per interval to keep polling cheap.
TOUCH_INTERVAL = timedelta(seconds=20)


class LastSeenTokenAuthentication(TokenAuthentication):
    def authenticate(self, request):
        result = super().authenticate(request)
        if result is not None:
            user, token = result
            now = timezone.now()
            if user.last_seen is None or now - user.last_seen > TOUCH_INTERVAL:
                User.objects.filter(pk=user.pk).update(last_seen=now)
                user.last_seen = now
        return result
