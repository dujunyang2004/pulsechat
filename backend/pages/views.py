"""Prototype views for every screen of the mobile app.

These are intentional stubs: the real product is the React Native client, so
the Django side exposes one HTML page per screen with its route, description
and a schematic layout. The JSON API lives in ``api`` and is documented next
to each prototype (see ``registry.Page.api``).
"""

from django.shortcuts import render
from django.urls import reverse

from .registry import PAGE_BY_KEY, PAGES


def _render(request, key: str, **extra):
    page = PAGE_BY_KEY[key]
    return render(
        request,
        "pages/page.html",
        {"page": page, "active": key, **extra},
    )


def index(request):
    items = []
    for page in PAGES:
        if page.key == "index":
            continue
        if page.sample:
            url = reverse(page.url_name, args=page.sample)
        else:
            url = reverse(page.url_name)
        items.append({"page": page, "url": url})
    return render(
        request,
        "pages/index.html",
        {"items": items, "active": "index"},
    )


# -- prototypes -------------------------------------------------------------
def login_view(request):
    return _render(request, "login")


def register_view(request):
    return _render(request, "register")


def chats_view(request):
    return _render(request, "chats")


def chat_view(request, chat_id: int):
    return _render(request, "chat", object_id=chat_id)


def contacts_view(request):
    return _render(request, "contacts")


def search_view(request):
    return _render(request, "search")


def profile_view(request):
    return _render(request, "profile")


def user_view(request, username: str):
    return _render(request, "user", object_id=username)


def profile_edit_view(request):
    return _render(request, "profile_edit")


def password_view(request):
    return _render(request, "password")


def settings_view(request):
    return _render(request, "settings")


def new_group_view(request):
    return _render(request, "new_group")


def group_chat_view(request, group_id: int):
    return _render(request, "group_chat", object_id=group_id)


def group_info_view(request, group_id: int):
    return _render(request, "group_info", object_id=group_id)


def about_view(request):
    return _render(request, "about")
