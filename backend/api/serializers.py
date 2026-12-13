"""Serializers. All field names stay snake_case here; the camel-case renderer
converts them to camelCase for the React Native client."""

from django.contrib.auth import authenticate
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError as DjangoValidationError
from rest_framework import serializers

from .models import AVATAR_PALETTE, Chat, Group, GroupMessage, Message, User

USERNAME_PATTERN = r"^[A-Za-z0-9_.]{3,32}$"


class PublicUserSerializer(serializers.ModelSerializer):
    """What other users are allowed to see."""

    name = serializers.CharField(source="display_name", read_only=True)
    initials = serializers.CharField(read_only=True)
    is_online = serializers.BooleanField(read_only=True)

    class Meta:
        model = User
        fields = [
            "id",
            "username",
            "nickname",
            "name",
            "bio",
            "avatar_color",
            "initials",
            "is_online",
            "last_seen",
        ]


class MessageSerializer(serializers.ModelSerializer):
    mine = serializers.SerializerMethodField()
    status = serializers.SerializerMethodField()

    class Meta:
        model = Message
        fields = [
            "id",
            "chat_id",
            "sender_id",
            "text",
            "created_at",
            "read_at",
            "status",
            "mine",
        ]
        read_only_fields = fields

    def get_mine(self, obj: Message) -> bool:
        request = self.context.get("request")
        return bool(request and obj.sender_id == request.user.pk)

    def get_status(self, obj: Message) -> str:
        return "read" if obj.read_at else "sent"


class ChatSerializer(serializers.ModelSerializer):
    other_user = serializers.SerializerMethodField()
    last_message = serializers.SerializerMethodField()
    unread_count = serializers.SerializerMethodField()
    peer_typing = serializers.SerializerMethodField()

    class Meta:
        model = Chat
        fields = [
            "id",
            "other_user",
            "last_message",
            "unread_count",
            "peer_typing",
            "created_at",
        ]

    def _me(self) -> User:
        return self.context["request"].user

    def get_other_user(self, obj: Chat):
        return PublicUserSerializer(obj.other_user(self._me()), context=self.context).data

    def get_last_message(self, obj: Chat):
        message = getattr(obj, "last_message_obj", None)
        if message is None:
            message = obj.messages.order_by("-id").first()
        if message is None:
            return None
        return MessageSerializer(message, context=self.context).data

    def get_unread_count(self, obj: Chat) -> int:
        return getattr(obj, "unread_count_value", 0)

    def get_peer_typing(self, obj: Chat) -> bool:
        return obj.peer_typing(self._me())


class RegisterSerializer(serializers.Serializer):
    username = serializers.RegexField(
        USERNAME_PATTERN,
        error_messages={
            "invalid": "Имя пользователя: 3–32 символа, латиница, цифры, «_» и «.»",
            "required": "Укажите имя пользователя",
        },
    )
    password = serializers.CharField(write_only=True, trim_whitespace=False)
    nickname = serializers.CharField(
        max_length=40, required=False, allow_blank=True, default=""
    )

    def validate_username(self, value: str) -> str:
        if User.objects.filter(username__iexact=value).exists():
            raise serializers.ValidationError("Такое имя уже занято")
        return value

    def validate_password(self, value: str) -> str:
        try:
            validate_password(value)
        except DjangoValidationError as exc:
            raise serializers.ValidationError(list(exc.messages)) from exc
        return value

    def create(self, validated_data) -> User:
        username = validated_data["username"]
        color = AVATAR_PALETTE[sum(username.lower().encode()) % len(AVATAR_PALETTE)]
        return User.objects.create_user(
            username=username,
            password=validated_data["password"],
            nickname=validated_data.get("nickname", ""),
            avatar_color=color,
        )


class LoginSerializer(serializers.Serializer):
    username = serializers.CharField()
    password = serializers.CharField(write_only=True, trim_whitespace=False)

    def validate(self, attrs):
        user = authenticate(
            request=self.context.get("request"),
            username=attrs["username"],
            password=attrs["password"],
        )
        if user is None:
            raise serializers.ValidationError(
                {"detail": "Неверное имя пользователя или пароль"}
            )
        if not user.is_active:
            raise serializers.ValidationError({"detail": "Аккаунт отключён"})
        attrs["user"] = user
        return attrs


class ProfileUpdateSerializer(serializers.ModelSerializer):
    nickname = serializers.CharField(max_length=40, required=False, allow_blank=True)
    bio = serializers.CharField(max_length=160, required=False, allow_blank=True)
    avatar_color = serializers.RegexField(
        r"^#[0-9a-fA-F]{6}$",
        required=False,
        error_messages={"invalid": "Цвет должен быть в формате #RRGGBB"},
    )

    class Meta:
        model = User
        fields = ["nickname", "bio", "avatar_color"]

    def validate_nickname(self, value: str) -> str:
        return value.strip()


class PasswordChangeSerializer(serializers.Serializer):
    old_password = serializers.CharField(write_only=True, trim_whitespace=False)
    new_password = serializers.CharField(write_only=True, trim_whitespace=False)

    def validate_old_password(self, value: str) -> str:
        user = self.context["request"].user
        if not user.check_password(value):
            raise serializers.ValidationError("Текущий пароль неверен")
        return value

    def validate_new_password(self, value: str) -> str:
        user = self.context["request"].user
        try:
            validate_password(value, user=user)
        except DjangoValidationError as exc:
            raise serializers.ValidationError(list(exc.messages)) from exc
        return value

    def validate(self, attrs):
        if attrs["old_password"] == attrs["new_password"]:
            raise serializers.ValidationError(
                {"new_password": "Новый пароль совпадает с текущим"}
            )
        return attrs


# ---------------------------------------------------------------------------
# Group chats
# ---------------------------------------------------------------------------
class GroupMessageSerializer(serializers.ModelSerializer):
    mine = serializers.SerializerMethodField()
    sender_name = serializers.CharField(source="sender.display_name", read_only=True)
    sender_initials = serializers.CharField(source="sender.initials", read_only=True)
    sender_color = serializers.CharField(source="sender.avatar_color", read_only=True)
    read_count = serializers.SerializerMethodField()

    class Meta:
        model = GroupMessage
        fields = [
            "id",
            "group_id",
            "sender_id",
            "sender_name",
            "sender_initials",
            "sender_color",
            "text",
            "created_at",
            "read_count",
            "mine",
        ]
        read_only_fields = fields

    def get_mine(self, obj: GroupMessage) -> bool:
        request = self.context.get("request")
        return bool(request and obj.sender_id == request.user.pk)

    def get_read_count(self, obj: GroupMessage) -> int:
        return getattr(obj, "read_count_value", 0)


class GroupSerializer(serializers.ModelSerializer):
    initials = serializers.CharField(read_only=True)
    member_count = serializers.SerializerMethodField()
    unread_count = serializers.SerializerMethodField()
    last_message = serializers.SerializerMethodField()

    class Meta:
        model = Group
        fields = [
            "id",
            "title",
            "avatar_color",
            "initials",
            "owner_id",
            "member_count",
            "unread_count",
            "last_message",
            "created_at",
        ]

    def get_last_message(self, obj: Group):
        message = getattr(obj, "last_message_obj", None)
        if message is None:
            return None
        return GroupMessageSerializer(message, context=self.context).data

    def get_member_count(self, obj: Group) -> int:
        return getattr(obj, "member_count_value", obj.members.count())

    def get_unread_count(self, obj: Group) -> int:
        return getattr(obj, "unread_count_value", 0)


class GroupDetailSerializer(GroupSerializer):
    members = serializers.SerializerMethodField()

    class Meta(GroupSerializer.Meta):
        fields = GroupSerializer.Meta.fields + ["members"]

    def get_members(self, obj: Group):
        members = getattr(obj, "members_list", None)
        if members is None:
            members = [row.user for row in obj.members.select_related("user")]
        return PublicUserSerializer(
            members, many=True, context=self.context
        ).data


class GroupCreateSerializer(serializers.Serializer):
    title = serializers.CharField(max_length=60)
    member_ids = serializers.ListField(
        child=serializers.IntegerField(),
        allow_empty=False,
        error_messages={"empty": "Выберите хотя бы одного участника"},
    )

    def validate_title(self, value: str) -> str:
        value = value.strip()
        if not value:
            raise serializers.ValidationError("Введите название группы")
        return value

    def validate_member_ids(self, value):
        unique = sorted({int(item) for item in value})
        return unique


class GroupRenameSerializer(serializers.Serializer):
    title = serializers.CharField(max_length=60)

    def validate_title(self, value: str) -> str:
        value = value.strip()
        if not value:
            raise serializers.ValidationError("Введите название группы")
        return value
