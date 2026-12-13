"""Minimal CORS handling without the ``django-cors-headers`` dependency.

React Native itself is not a browser, but the app is often debugged in a
browser (react-native-web / Metro debugger) and Swagger-like manual tests run
from other origins. This middleware answers preflights and stamps the headers
needed by those clients; it is not meant for a public production deployment.
"""

from django.http import HttpResponse

ALLOW_HEADERS = "Authorization, Content-Type, Accept, X-Requested-With"
ALLOW_METHODS = "GET, POST, PUT, PATCH, DELETE, OPTIONS"
MAX_AGE = "86400"


class CorsMiddleware:
    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        preflight = (
            request.method == "OPTIONS"
            and "Access-Control-Request-Method" in request.headers
        )
        response = HttpResponse(status=204) if preflight else self.get_response(request)

        response["Access-Control-Allow-Origin"] = "*"
        response["Access-Control-Allow-Methods"] = ALLOW_METHODS
        response["Access-Control-Allow-Headers"] = ALLOW_HEADERS
        response["Access-Control-Max-Age"] = MAX_AGE
        return response
