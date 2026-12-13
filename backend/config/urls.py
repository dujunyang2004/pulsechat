"""Root URL configuration.

``/api/`` - JSON API for the React Native client.
``/``     - server-rendered prototypes of the app's screens (course assignment).
"""

from django.contrib import admin
from django.urls import include, path

urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/", include("api.urls")),
    path("", include("pages.urls")),
]
