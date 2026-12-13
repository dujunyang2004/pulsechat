from django.contrib import admin
from django.contrib.auth.admin import UserAdmin as DjangoUserAdmin

from .models import Chat, Contact, Message, User


@admin.register(User)
class UserAdmin(DjangoUserAdmin):
    list_display = ("username", "nickname", "is_online", "last_seen", "is_staff")
    list_filter = ("is_staff", "is_superuser", "is_active")
    search_fields = ("username", "nickname")
    fieldsets = DjangoUserAdmin.fieldsets + (
        ("Профиль PulseChat", {"fields": ("nickname", "bio", "avatar_color", "last_seen")}),
    )
    add_fieldsets = DjangoUserAdmin.add_fieldsets + (
        ("Профиль PulseChat", {"fields": ("nickname",)}),
    )

    @admin.display(boolean=True, description="В сети")
    def is_online(self, obj: User) -> bool:  # pragma: no cover - admin cosmetics
        return obj.is_online


@admin.register(Contact)
class ContactAdmin(admin.ModelAdmin):
    list_display = ("owner", "person", "created_at")
    search_fields = ("owner__username", "person__username")
    autocomplete_fields = ("owner", "person")


@admin.register(Chat)
class ChatAdmin(admin.ModelAdmin):
    list_display = ("id", "user_a", "user_b", "created_at")
    search_fields = ("user_a__username", "user_b__username")
    autocomplete_fields = ("user_a", "user_b")


@admin.register(Message)
class MessageAdmin(admin.ModelAdmin):
    list_display = ("id", "chat", "sender", "short_text", "created_at", "read_at")
    list_filter = ("created_at", "read_at")
    search_fields = ("text", "sender__username")
    autocomplete_fields = ("chat", "sender")

    @admin.display(description="Текст")
    def short_text(self, obj: Message) -> str:
        return obj.text[:60]
