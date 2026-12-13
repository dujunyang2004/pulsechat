"""Page routes of the web prototype (the mobile client talks to /api/)."""

from django.urls import path

from . import views

urlpatterns = [
    path("", views.index, name="page-index"),
    path("login/", views.login_view, name="page-login"),
    path("register/", views.register_view, name="page-register"),
    path("chats/", views.chats_view, name="page-chats"),
    path("chat/<int:chat_id>/", views.chat_view, name="page-chat"),
    path("contacts/", views.contacts_view, name="page-contacts"),
    path("search/", views.search_view, name="page-search"),
    path("profile/", views.profile_view, name="page-profile"),
    path("profile/edit/", views.profile_edit_view, name="page-profile-edit"),
    path("user/<str:username>/", views.user_view, name="page-user"),
    path("password/", views.password_view, name="page-password"),
    path("settings/", views.settings_view, name="page-settings"),
    path("group/new/", views.new_group_view, name="page-new-group"),
    path("group/<int:group_id>/", views.group_chat_view, name="page-group-chat"),
    path("group/<int:group_id>/info/", views.group_info_view, name="page-group-info"),
    path("about/", views.about_view, name="page-about"),
]
