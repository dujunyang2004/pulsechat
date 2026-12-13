"""REST API for PulseChat.

Design notes
------------
* Every response is rendered through the camel-case renderer, so view code
  keeps using snake_case keys and the mobile client receives camelCase.
* "Real-time" is polling: ``GET /chats/<id>/sync/?afterId=N`` returns new
  messages, the peer's typing flag, their last-seen timestamp and the highest
  message id they have read. One request per tick keeps the client simple.
* Authorisation is enforced per chat; a non participant always gets 404 so
  chat ids cannot be probed.
"""

from django.db import transaction
from django.db.models import Count, Max, Q
from django.utils import timezone
from rest_framework import status
from rest_framework.authtoken.models import Token
from rest_framework.exceptions import NotFound, PermissionDenied, ValidationError
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.throttling import AnonRateThrottle
from rest_framework.views import APIView

from .models import AVATAR_PALETTE, Chat, Contact, Group, GroupMember, GroupMessage, Message, User
from .serializers import (
    ChatSerializer,
    GroupCreateSerializer,
    GroupDetailSerializer,
    GroupMessageSerializer,
    GroupRenameSerializer,
    GroupSerializer,
    LoginSerializer,
    MessageSerializer,
    PasswordChangeSerializer,
    ProfileUpdateSerializer,
    PublicUserSerializer,
    RegisterSerializer,
)

MAX_MESSAGE_LENGTH = 4000
DEFAULT_PAGE_SIZE = 30
MAX_PAGE_SIZE = 100
SYNC_PAGE_SIZE = 100


class AuthThrottle(AnonRateThrottle):
    """Slows down credential stuffing on register/login."""

    scope = "auth"


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------
def parse_int_param(value, name: str, default=None, minimum: int | None = None):
    if value is None or value == "":
        return default
    try:
        number = int(value)
    except (TypeError, ValueError):
        raise ValidationError({name: "Ожидается целое число"})
    if minimum is not None and number < minimum:
        raise ValidationError({name: f"Значение должно быть не меньше {minimum}"})
    return number


def query_int(request, camel_name: str, snake_name: str, **kwargs):
    """Query strings are not touched by the camel-case parser, accept both."""
    raw = request.query_params.get(camel_name)
    if raw is None:
        raw = request.query_params.get(snake_name)
    return parse_int_param(raw, camel_name, **kwargs)


def get_chat_for(user: User, chat_id: int) -> Chat:
    chat = (
        Chat.objects.select_related("user_a", "user_b").filter(pk=chat_id).first()
    )
    if chat is None or not chat.has_participant(user):
        raise NotFound("Чат не найден")
    return chat


def ensure_mutual_contact(first: User, second: User) -> None:
    """Chatting with somebody adds them to both address books."""
    if first.pk == second.pk:
        return
    Contact.objects.get_or_create(owner=first, person=second)
    Contact.objects.get_or_create(owner=second, person=first)


def serialize_users(users, request) -> list[dict]:
    return [PublicUserSerializer(user, context={"request": request}).data for user in users]


def annotate_chat(chat: Chat, user: User) -> Chat:
    chat.last_message_obj = chat.messages.order_by("-id").first()
    chat.unread_count_value = (
        chat.messages.filter(read_at__isnull=True).exclude(sender=user).count()
    )
    return chat


# ---------------------------------------------------------------------------
# Authentication
# ---------------------------------------------------------------------------
class RegisterView(APIView):
    permission_classes = [AllowAny]
    throttle_classes = [AuthThrottle]

    def post(self, request):
        serializer = RegisterSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        try:
            with transaction.atomic():
                user = serializer.save()
        except Exception as exc:  # noqa: BLE001 - unique race on username
            if "UNIQUE" in str(exc).upper():
                raise ValidationError({"username": "Такое имя уже занято"}) from exc
            raise
        token, _ = Token.objects.get_or_create(user=user)
        return Response(
            {"token": token.key, "user": PublicUserSerializer(user).data},
            status=status.HTTP_201_CREATED,
        )


class LoginView(APIView):
    permission_classes = [AllowAny]
    throttle_classes = [AuthThrottle]

    def post(self, request):
        serializer = LoginSerializer(data=request.data, context={"request": request})
        serializer.is_valid(raise_exception=True)
        user = serializer.validated_data["user"]
        user.touch_last_seen()
        token, _ = Token.objects.get_or_create(user=user)
        return Response(
            {"token": token.key, "user": PublicUserSerializer(user).data},
            status=status.HTTP_200_OK,
        )


class LogoutView(APIView):
    def post(self, request):
        Token.objects.filter(user=request.user).delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


class MeView(APIView):
    def get(self, request):
        user = request.user
        chats = Chat.objects.filter(Q(user_a=user) | Q(user_b=user))
        unread = (
            Message.objects.filter(chat__in=chats, read_at__isnull=True)
            .exclude(sender=user)
            .count()
        )
        return Response(
            {
                "user": PublicUserSerializer(user, context={"request": request}).data,
                "stats": {
                    "contacts": Contact.objects.filter(owner=user).count(),
                    "chats": chats.count(),
                    "unread": unread,
                },
            }
        )

    def patch(self, request):
        serializer = ProfileUpdateSerializer(
            instance=request.user, data=request.data, partial=True
        )
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(
            {"user": PublicUserSerializer(request.user, context={"request": request}).data}
        )


class PasswordChangeView(APIView):
    """Rotates the auth token so other devices are signed out."""

    def post(self, request):
        serializer = PasswordChangeSerializer(
            data=request.data, context={"request": request}
        )
        serializer.is_valid(raise_exception=True)
        user = request.user
        user.set_password(serializer.validated_data["new_password"])
        user.save(update_fields=["password"])
        Token.objects.filter(user=user).delete()
        token = Token.objects.create(user=user)
        return Response({"token": token.key})


# ---------------------------------------------------------------------------
# People
# ---------------------------------------------------------------------------
class UserSearchView(APIView):
    def get(self, request):
        query = (request.query_params.get("q") or "").strip()
        if len(query) < 2:
            return Response({"results": [], "query": query})

        # SQLite's LIKE/LOWER only fold ASCII, so matching is done in Python.
        # The table is tiny for a course project; a trigram index would be the
        # production answer.
        needle = query.casefold()
        matched = []
        for user in User.objects.exclude(pk=request.user.pk).order_by("username"):
            if needle in f"{user.username} {user.nickname}".casefold():
                matched.append(user)
                if len(matched) == 20:
                    break

        contact_ids = set(
            Contact.objects.filter(owner=request.user).values_list("person_id", flat=True)
        )
        results = []
        for user in matched:
            item = PublicUserSerializer(user, context={"request": request}).data
            item["is_contact"] = user.pk in contact_ids
            results.append(item)
        return Response({"results": results, "query": query})


class ContactListView(APIView):
    def get(self, request):
        links = (
            Contact.objects.filter(owner=request.user)
            .select_related("person")
        )
        people = sorted(
            (link.person for link in links), key=lambda user: user.display_name.lower()
        )
        return Response({"results": serialize_users(people, request)})

    def post(self, request):
        person_id = parse_int_param(request.data.get("user_id"), "userId", minimum=1)
        if person_id is None:
            raise ValidationError({"userId": "Укажите пользователя"})
        if person_id == request.user.pk:
            raise ValidationError({"userId": "Нельзя добавить себя в контакты"})
        person = User.objects.filter(pk=person_id).first()
        if person is None:
            raise NotFound("Пользователь не найден")
        with transaction.atomic():
            ensure_mutual_contact(request.user, person)
        return Response(
            PublicUserSerializer(person, context={"request": request}).data,
            status=status.HTTP_201_CREATED,
        )


class ContactDetailView(APIView):
    """Removing a contact also drops the conversation, per the course rules."""

    def delete(self, request, user_id: int):
        if user_id == request.user.pk:
            raise ValidationError({"detail": "Нельзя удалить себя из контактов"})
        person = User.objects.filter(pk=user_id).first()
        if person is None:
            raise NotFound("Пользователь не найден")

        with transaction.atomic():
            Contact.objects.filter(
                Q(owner=request.user, person=person) | Q(owner=person, person=request.user)
            ).delete()
            chat = (
                Chat.objects.filter(
                    Q(user_a=request.user, user_b=person)
                    | Q(user_a=person, user_b=request.user)
                ).first()
            )
            if chat is not None:
                chat.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


# ---------------------------------------------------------------------------
# Chats
# ---------------------------------------------------------------------------
class ChatListCreateView(APIView):
    def get(self, request):
        user = request.user
        chats = list(
            Chat.objects.filter(Q(user_a=user) | Q(user_b=user))
            .select_related("user_a", "user_b")
            .order_by("-id")
        )

        last_by_chat: dict[int, Message] = {}
        unread_by_chat: dict[int, int] = {}
        if chats:
            last_ids = (
                Message.objects.filter(chat__in=chats)
                .values("chat_id")
                .annotate(last_id=Max("id"))
                .values_list("last_id", flat=True)
            )
            last_by_chat = {
                message.chat_id: message
                for message in Message.objects.filter(pk__in=list(last_ids))
            }
            unread_by_chat = dict(
                Message.objects.filter(chat__in=chats, read_at__isnull=True)
                .exclude(sender=user)
                .values("chat_id")
                .annotate(total=Count("id"))
                .values_list("chat_id", "total")
            )

        for chat in chats:
            chat.last_message_obj = last_by_chat.get(chat.pk)
            chat.unread_count_value = unread_by_chat.get(chat.pk, 0)

        chats.sort(
            key=lambda chat: chat.last_message_obj.created_at
            if chat.last_message_obj
            else chat.created_at,
            reverse=True,
        )
        return Response(
            {"results": ChatSerializer(chats, many=True, context={"request": request}).data}
        )

    def post(self, request):
        peer_id = parse_int_param(request.data.get("user_id"), "userId", minimum=1)
        if peer_id is None:
            raise ValidationError({"userId": "Укажите пользователя"})
        if peer_id == request.user.pk:
            raise ValidationError({"userId": "Нельзя открыть чат с самим собой"})
        peer = User.objects.filter(pk=peer_id).first()
        if peer is None:
            raise NotFound("Пользователь не найден")

        with transaction.atomic():
            chat, created = Chat.between(request.user, peer)
            ensure_mutual_contact(request.user, peer)

        annotate_chat(chat, request.user)
        return Response(
            ChatSerializer(chat, context={"request": request}).data,
            status=status.HTTP_201_CREATED if created else status.HTTP_200_OK,
        )


class ChatDetailView(APIView):
    def get(self, request, chat_id: int):
        chat = annotate_chat(get_chat_for(request.user, chat_id), request.user)
        return Response(ChatSerializer(chat, context={"request": request}).data)


class MessageListCreateView(APIView):
    def get(self, request, chat_id: int):
        chat = get_chat_for(request.user, chat_id)
        limit = query_int(request, "limit", "limit", default=DEFAULT_PAGE_SIZE, minimum=1)
        limit = min(limit, MAX_PAGE_SIZE)
        before_id = query_int(request, "beforeId", "before_id")
        after_id = query_int(request, "afterId", "after_id")

        queryset = Message.objects.filter(chat=chat)

        if after_id is not None:
            fresh = list(queryset.filter(id__gt=after_id).order_by("id")[:SYNC_PAGE_SIZE])
            return Response(
                {
                    "messages": MessageSerializer(
                        fresh, many=True, context={"request": request}
                    ).data,
                    "has_more": False,
                }
            )

        if before_id is not None:
            queryset = queryset.filter(id__lt=before_id)

        page = list(queryset.order_by("-id")[: limit + 1])
        has_more = len(page) > limit
        page = page[:limit]
        page.reverse()
        return Response(
            {
                "messages": MessageSerializer(
                    page, many=True, context={"request": request}
                ).data,
                "has_more": has_more,
            }
        )

    def post(self, request, chat_id: int):
        chat = get_chat_for(request.user, chat_id)
        text = (request.data.get("text") or "").strip()
        if not text:
            raise ValidationError({"text": "Сообщение не может быть пустым"})
        if len(text) > MAX_MESSAGE_LENGTH:
            raise ValidationError(
                {"text": f"Сообщение длиннее {MAX_MESSAGE_LENGTH} символов"}
            )

        message = Message.objects.create(chat=chat, sender=request.user, text=text)
        ensure_mutual_contact(request.user, chat.other_user(request.user))
        return Response(
            MessageSerializer(message, context={"request": request}).data,
            status=status.HTTP_201_CREATED,
        )


class MessageDetailView(APIView):
    """Long-press "delete": only the author may remove a message."""

    def delete(self, request, message_id: int):
        message = Message.objects.filter(pk=message_id).select_related("chat").first()
        if message is None or not message.chat.has_participant(request.user):
            raise NotFound("Сообщение не найдено")
        if message.sender_id != request.user.pk:
            raise PermissionDenied("Можно удалять только свои сообщения")
        message.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


class ReadView(APIView):
    """Marks everything the peer sent as read; used for ✓✓ receipts."""

    def post(self, request, chat_id: int):
        chat = get_chat_for(request.user, chat_id)
        marked = (
            Message.objects.filter(chat=chat, read_at__isnull=True)
            .exclude(sender=request.user)
            .update(read_at=timezone.now())
        )
        return Response({"marked": marked})


class TypingView(APIView):
    def post(self, request, chat_id: int):
        chat = get_chat_for(request.user, chat_id)
        chat.mark_typing(request.user)
        return Response(status=status.HTTP_204_NO_CONTENT)


class ChatSyncView(APIView):
    """Single polling endpoint for the open chat screen."""

    def get(self, request, chat_id: int):
        chat = get_chat_for(request.user, chat_id)
        user = request.user
        after_id = query_int(request, "afterId", "after_id", default=0, minimum=0)

        fresh = list(
            Message.objects.filter(chat=chat, id__gt=after_id).order_by("id")[:SYNC_PAGE_SIZE]
        )
        peer_read_up_to = (
            Message.objects.filter(chat=chat, sender=user, read_at__isnull=False)
            .order_by("-id")
            .values_list("id", flat=True)
            .first()
            or 0
        )
        peer = chat.other_user(user)
        return Response(
            {
                "messages": MessageSerializer(
                    fresh, many=True, context={"request": request}
                ).data,
                "has_more": len(fresh) >= SYNC_PAGE_SIZE,
                "peer_typing": chat.peer_typing(user),
                "peer_last_seen": peer.last_seen,
                "peer_read_up_to": peer_read_up_to,
                "server_time": timezone.now(),
            }
        )


# ---------------------------------------------------------------------------
# Simple group chats
# ---------------------------------------------------------------------------
MAX_GROUP_MEMBERS = 50


def get_group_for(user: User, group_id: int) -> Group:
    group = Group.objects.select_related("owner").filter(pk=group_id).first()
    if group is None or not GroupMember.objects.filter(group=group, user=user).exists():
        raise NotFound("Группа не найдена")
    return group


def annotate_group(group: Group, user: User) -> Group:
    group.member_count_value = group.members.count()
    group.last_message_obj = group.messages.select_related("sender").order_by("-id").first()
    membership = group.members.filter(user=user).only("last_read_message_id").first()
    group.unread_count_value = (
        group.messages.filter(id__gt=membership.last_read_message_id)
        .exclude(sender=user)
        .count()
        if membership
        else 0
    )
    return group


def group_read_values(group: Group) -> list[int]:
    return list(group.members.values_list("last_read_message_id", flat=True))


def group_messages_payload(messages, request, read_values) -> list[dict]:
    payload = GroupMessageSerializer(
        messages, many=True, context={"request": request}
    ).data
    for item, message in zip(payload, messages):
        item["read_count"] = sum(1 for value in read_values if value >= message.id)
    return payload


def group_detail_payload(group: Group, request) -> dict:
    group.members_list = [
        row.user
        for row in group.members.select_related("user").order_by("joined_at", "id")
    ]
    return GroupDetailSerializer(group, context={"request": request}).data


class GroupListCreateView(APIView):
    def get(self, request):
        groups = list(
            Group.objects.filter(members__user=request.user)
            .select_related("owner")
            .distinct()
        )
        for group in groups:
            annotate_group(group, request.user)
        groups.sort(
            key=lambda item: item.last_message_obj.created_at
            if item.last_message_obj
            else item.created_at,
            reverse=True,
        )
        return Response(
            {
                "results": GroupSerializer(
                    groups, many=True, context={"request": request}
                ).data
            }
        )

    def post(self, request):
        serializer = GroupCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        title = serializer.validated_data["title"]
        member_ids = [
            user_id
            for user_id in serializer.validated_data["member_ids"]
            if user_id != request.user.pk
        ]
        if not member_ids:
            raise ValidationError({"memberIds": "Выберите хотя бы одного участника"})
        if len(member_ids) + 1 > MAX_GROUP_MEMBERS:
            raise ValidationError(
                {"memberIds": f"Не больше {MAX_GROUP_MEMBERS} участников"}
            )

        members = list(User.objects.filter(pk__in=member_ids))
        if len(members) != len(member_ids):
            raise NotFound("Некоторые пользователи не найдены")

        color = AVATAR_PALETTE[sum(title.lower().encode()) % len(AVATAR_PALETTE)]
        with transaction.atomic():
            group = Group.objects.create(
                title=title, owner=request.user, avatar_color=color
            )
            GroupMember.objects.bulk_create(
                [GroupMember(group=group, user=request.user)]
                + [GroupMember(group=group, user=member) for member in members]
            )

        annotate_group(group, request.user)
        return Response(
            group_detail_payload(group, request), status=status.HTTP_201_CREATED
        )


class GroupDetailView(APIView):
    def get(self, request, group_id: int):
        group = annotate_group(get_group_for(request.user, group_id), request.user)
        return Response(group_detail_payload(group, request))

    def patch(self, request, group_id: int):
        group = get_group_for(request.user, group_id)
        if group.owner_id != request.user.pk:
            raise PermissionDenied("Менять название может только создатель")
        serializer = GroupRenameSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        group.title = serializer.validated_data["title"]
        group.save(update_fields=["title"])
        annotate_group(group, request.user)
        return Response(group_detail_payload(group, request))

    def delete(self, request, group_id: int):
        group = get_group_for(request.user, group_id)
        if group.owner_id != request.user.pk:
            raise PermissionDenied("Удалить группу может только создатель")
        group.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


class GroupMessageListCreateView(APIView):
    def get(self, request, group_id: int):
        group = get_group_for(request.user, group_id)
        limit = query_int(request, "limit", "limit", default=DEFAULT_PAGE_SIZE, minimum=1)
        limit = min(limit, MAX_PAGE_SIZE)
        before_id = query_int(request, "beforeId", "before_id")
        after_id = query_int(request, "afterId", "after_id")

        queryset = GroupMessage.objects.filter(group=group).select_related("sender")

        if after_id is not None:
            fresh = list(queryset.filter(id__gt=after_id).order_by("id")[:SYNC_PAGE_SIZE])
            read_values = group_read_values(group)
            return Response(
                {
                    "messages": group_messages_payload(fresh, request, read_values),
                    "has_more": False,
                }
            )

        if before_id is not None:
            queryset = queryset.filter(id__lt=before_id)

        page = list(queryset.order_by("-id")[: limit + 1])
        has_more = len(page) > limit
        page = page[:limit]
        page.reverse()
        read_values = group_read_values(group)
        return Response(
            {
                "messages": group_messages_payload(page, request, read_values),
                "has_more": has_more,
            }
        )

    def post(self, request, group_id: int):
        group = get_group_for(request.user, group_id)
        text = (request.data.get("text") or "").strip()
        if not text:
            raise ValidationError({"text": "Сообщение не может быть пустым"})
        if len(text) > MAX_MESSAGE_LENGTH:
            raise ValidationError(
                {"text": f"Сообщение длиннее {MAX_MESSAGE_LENGTH} символов"}
            )

        message = GroupMessage.objects.create(
            group=group, sender=request.user, text=text
        )
        # Author is considered to have read their own message.
        GroupMember.objects.filter(group=group, user=request.user).update(
            last_read_message_id=message.id
        )
        read_values = group_read_values(group)
        payload = group_messages_payload([message], request, read_values)
        return Response(payload[0], status=status.HTTP_201_CREATED)


class GroupSyncView(APIView):
    def get(self, request, group_id: int):
        group = get_group_for(request.user, group_id)
        after_id = query_int(request, "afterId", "after_id", default=0, minimum=0)
        fresh = list(
            GroupMessage.objects.filter(group=group, id__gt=after_id)
            .select_related("sender")
            .order_by("id")[:SYNC_PAGE_SIZE]
        )
        read_values = group_read_values(group)
        return Response(
            {
                "messages": group_messages_payload(fresh, request, read_values),
                "has_more": len(fresh) >= SYNC_PAGE_SIZE,
                "member_count": group.members.count(),
                "server_time": timezone.now(),
            }
        )


class GroupReadView(APIView):
    def post(self, request, group_id: int):
        group = get_group_for(request.user, group_id)
        membership = GroupMember.objects.get(group=group, user=request.user)
        latest = (
            group.messages.order_by("-id").values_list("id", flat=True).first() or 0
        )
        previous = membership.last_read_message_id
        if latest > previous:
            membership.last_read_message_id = latest
            membership.save(update_fields=["last_read_message_id"])
        marked = (
            group.messages.filter(id__gt=previous, id__lte=latest)
            .exclude(sender=request.user)
            .count()
        )
        return Response({"marked": marked})


class GroupLeaveView(APIView):
    def post(self, request, group_id: int):
        group = get_group_for(request.user, group_id)
        if group.owner_id == request.user.pk:
            raise ValidationError(
                {"detail": "Создатель не может выйти из группы, удалите её"}
            )
        GroupMember.objects.filter(group=group, user=request.user).delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


class HealthView(APIView):
    permission_classes = [AllowAny]

    def get(self, request):
        return Response(
            {
                "status": "ok",
                "service": "pulsechat",
                "users": User.objects.count(),
                "messages": Message.objects.count(),
                "server_time": timezone.now(),
            }
        )
