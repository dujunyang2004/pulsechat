"""Prototype views for every screen of the mobile app.

Most pages are static prototypes; the chat/contacts/groups pages are rendered
from the database models to show how data is passed into templates.
"""

from django.http import Http404
from django.shortcuts import render
from django.urls import reverse

from . import services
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


def _user(request):
    return services.demo_user(request.GET.get("as"))


# -- static prototypes ------------------------------------------------------
def login_view(request):
    return _render(request, "login")


def register_view(request):
    return _render(request, "register")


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


def about_view(request):
    return _render(request, "about")


# -- data-driven pages ------------------------------------------------------
def chats_view(request):
    user = _user(request)
    return render(
        request,
        "pages/chats.html",
        {
            "active": "chats",
            "page": PAGE_BY_KEY["chats"],
            "user": user,
            "items": services.chat_list(user) if user else [],
            "demo_users": services.DEMO_NAMES,
        },
    )


def chat_view(request, chat_id: int):
    user = _user(request)
    data = services.chat_detail(user, chat_id) if user else None
    if data is None:
        raise Http404("Чат не найден")
    return render(
        request,
        "pages/chat.html",
        {
            "active": "chat",
            "page": PAGE_BY_KEY["chat"],
            "user": user,
            "demo_users": services.DEMO_NAMES,
            **data,
        },
    )


def contacts_view(request):
    user = _user(request)
    return render(
        request,
        "pages/contacts.html",
        {
            "active": "contacts",
            "page": PAGE_BY_KEY["contacts"],
            "user": user,
            "people": services.contact_list(user) if user else [],
            "demo_users": services.DEMO_NAMES,
        },
    )


def group_chat_view(request, group_id: int):
    user = _user(request)
    data = services.group_detail(user, group_id) if user else None
    if data is None:
        raise Http404("Группа не найдена")
    return render(
        request,
        "pages/group_chat.html",
        {
            "active": "group_chat",
            "page": PAGE_BY_KEY["group_chat"],
            "user": user,
            "demo_users": services.DEMO_NAMES,
            **data,
        },
    )


def group_info_view(request, group_id: int):
    user = _user(request)
    data = services.group_detail(user, group_id) if user else None
    if data is None:
        raise Http404("Группа не найдена")
    return render(
        request,
        "pages/group_info.html",
        {
            "active": "group_info",
            "page": PAGE_BY_KEY["group_info"],
            "user": user,
            "demo_users": services.DEMO_NAMES,
            **data,
        },
    )

