"""Read helpers for the data-driven page templates (course assignment)."""

from django.db.models import Q

from api.models import Chat, Contact, Group, GroupMessage, Message, User

DEMO_USERNAME = "anna"
DEMO_NAMES = ["anna", "ivan", "polina", "mark"]


def demo_user(username: str | None = None) -> User | None:
    username = username or DEMO_USERNAME
    return User.objects.filter(username=username).first() or User.objects.order_by("id").first()


def chat_list(user: User) -> list[dict]:
    chats = (
        Chat.objects.filter(Q(user_a=user) | Q(user_b=user))
        .select_related("user_a", "user_b")
    )
    items = []
    for chat in chats:
        last = chat.messages.order_by("-id").first()
        unread = (
            chat.messages.filter(read_at__isnull=True).exclude(sender=user).count()
        )
        items.append(
            {
                "chat": chat,
                "peer": chat.other_user(user),
                "last": last,
                "unread": unread,
            }
        )
    items.sort(
        key=lambda item: (
            item["last"].created_at if item["last"] else item["chat"].created_at
        ),
        reverse=True,
    )
    return items


def contact_list(user: User) -> list[User]:
    links = (
        Contact.objects.filter(owner=user)
        .select_related("person")
        .order_by("person__username")
    )
    return [link.person for link in links]


def chat_detail(user: User, chat_id: int) -> dict | None:
    chat = (
        Chat.objects.select_related("user_a", "user_b").filter(pk=chat_id).first()
    )
    if chat is None or not chat.has_participant(user):
        return None
    messages = list(
        chat.messages.select_related("sender").order_by("id")[:300]
    )
    return {
        "chat": chat,
        "peer": chat.other_user(user),
        "messages": messages,
        "unread": chat.messages.filter(read_at__isnull=True)
        .exclude(sender=user)
        .count(),
    }


def group_list(user: User) -> list[dict]:
    memberships = (
        Group.objects.filter(members__user=user)
        .select_related("owner")
        .distinct()
    )
    items = []
    for group in memberships:
        last = group.messages.order_by("-id").first()
        items.append(
            {
                "group": group,
                "last": last,
                "members": group.members.count(),
            }
        )
    items.sort(
        key=lambda item: (
            item["last"].created_at if item["last"] else item["group"].created_at
        ),
        reverse=True,
    )
    return items


def group_detail(user: User, group_id: int) -> dict | None:
    group = Group.objects.select_related("owner").filter(pk=group_id).first()
    if group is None or not group.members.filter(user=user).exists():
        return None
    messages = list(
        GroupMessage.objects.filter(group=group)
        .select_related("sender")
        .order_by("id")[:300]
    )
    members = list(group.members.select_related("user").order_by("joined_at", "id"))
    return {
        "group": group,
        "messages": messages,
        "members": members,
        "is_owner": group.owner_id == user.pk,
    }


def peer_initial(name: str) -> str:
    return (name or "?").strip()[:1].upper()
