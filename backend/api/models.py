"""Domain models for PulseChat.

Only four entities are needed for the course scope:

* ``User``    - account + public profile fields (nickname, bio, avatar colour).
* ``Contact`` - a directed link; adding somebody writes both directions so the
  address book stays symmetric.
* ``Chat``    - one-to-one conversation; the pair is stored in a canonical
  order (lower user id first) so a pair can only ever have a single row.
* ``Message`` - text message with a read receipt timestamp.

Real-time delivery is implemented with short polling (see ``views.ChatSyncView``)
because the project is limited to five backend dependencies and therefore has
no ASGI/Channels stack.
"""

from django.contrib.auth.models import AbstractUser
from django.db import models
from django.utils import timezone

#: How long after the last request a user is still considered online.
ONLINE_WINDOW_SECONDS = 70

#: Avatar colours used for generated profile pictures.
AVATAR_PALETTE = [
    "#4C6FFF",
    "#7C5CFF",
    "#E45C9A",
    "#F2994A",
    "#2FA98C",
    "#3B9AE1",
    "#C25BD1",
    "#D96C5F",
]


class User(AbstractUser):
    """Custom user so the project can grow beyond ``django.contrib.auth``."""

    nickname = models.CharField("отображаемое имя", max_length=40, blank=True)
    bio = models.CharField("о себе", max_length=160, blank=True)
    avatar_color = models.CharField("цвет аватара", max_length=7, default="#4C6FFF")
    last_seen = models.DateTimeField("был(а) в сети", default=timezone.now)

    class Meta:
        verbose_name = "пользователь"
        verbose_name_plural = "пользователи"
        ordering = ["username"]

    def __str__(self) -> str:
        return f"@{self.username}"

    # -- presentation helpers ------------------------------------------------
    @property
    def display_name(self) -> str:
        return (self.nickname or "").strip() or self.username

    @property
    def initials(self) -> str:
        parts = [part for part in self.display_name.replace("_", " ").split() if part]
        if len(parts) >= 2:
            return (parts[0][0] + parts[1][0]).upper()
        return self.display_name[:2].upper()

    @property
    def is_online(self) -> bool:
        if not self.last_seen:
            return False
        return (timezone.now() - self.last_seen).total_seconds() < ONLINE_WINDOW_SECONDS

    def touch_last_seen(self) -> None:
        now = timezone.now()
        type(self).objects.filter(pk=self.pk).update(last_seen=now)
        self.last_seen = now


class Contact(models.Model):
    """Directed contact link; a mutual link is created on add."""

    owner = models.ForeignKey(
        User, on_delete=models.CASCADE, related_name="contact_links", verbose_name="владелец"
    )
    person = models.ForeignKey(
        User, on_delete=models.CASCADE, related_name="contact_of", verbose_name="контакт"
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        verbose_name = "контакт"
        verbose_name_plural = "контакты"
        constraints = [
            models.UniqueConstraint(fields=["owner", "person"], name="unique_contact_link"),
            models.CheckConstraint(
                condition=~models.Q(owner=models.F("person")),
                name="contact_no_self_link",
            ),
        ]

    def __str__(self) -> str:
        return f"{self.owner} -> {self.person}"


class Chat(models.Model):
    """One-to-one conversation between two users."""

    user_a = models.ForeignKey(
        User, on_delete=models.CASCADE, related_name="chats_as_first", verbose_name="участник A"
    )
    user_b = models.ForeignKey(
        User, on_delete=models.CASCADE, related_name="chats_as_second", verbose_name="участник B"
    )
    created_at = models.DateTimeField(auto_now_add=True)
    typing_a_at = models.DateTimeField(null=True, blank=True)
    typing_b_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        verbose_name = "чат"
        verbose_name_plural = "чаты"
        constraints = [
            models.UniqueConstraint(fields=["user_a", "user_b"], name="unique_chat_pair"),
            models.CheckConstraint(
                condition=models.Q(user_a__lt=models.F("user_b")),
                name="chat_pair_ordered",
            ),
        ]

    def __str__(self) -> str:
        return f"chat #{self.pk}"

    # -- helpers -------------------------------------------------------------
    @classmethod
    def between(cls, first: User, second: User) -> tuple["Chat", bool]:
        """Return the conversation for a pair, creating it if needed."""
        if first.pk == second.pk:
            raise ValueError("Нельзя создать чат с самим собой")
        user_a, user_b = (
            (first, second) if first.pk < second.pk else (second, first)
        )
        return cls.objects.get_or_create(user_a=user_a, user_b=user_b)

    def has_participant(self, user: User) -> bool:
        return user.pk in (self.user_a_id, self.user_b_id)

    def other_user(self, user: User) -> User:
        if user.pk == self.user_a_id:
            return self.user_b
        if user.pk == self.user_b_id:
            return self.user_a
        raise ValueError("Пользователь не участвует в чате")

    def peer_typing(self, user: User, window_seconds: int = 6) -> bool:
        stamp = self.typing_b_at if user.pk == self.user_a_id else self.typing_a_at
        if not stamp:
            return False
        return (timezone.now() - stamp).total_seconds() < window_seconds

    def mark_typing(self, user: User) -> None:
        field = "typing_a_at" if user.pk == self.user_a_id else "typing_b_at"
        setattr(self, field, timezone.now())
        self.save(update_fields=[field])


class Message(models.Model):
    """A single text message inside a chat."""

    chat = models.ForeignKey(
        Chat, on_delete=models.CASCADE, related_name="messages", verbose_name="чат"
    )
    sender = models.ForeignKey(
        User, on_delete=models.CASCADE, related_name="sent_messages", verbose_name="отправитель"
    )
    text = models.TextField("текст")
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)
    read_at = models.DateTimeField("прочитано", null=True, blank=True)

    class Meta:
        verbose_name = "сообщение"
        verbose_name_plural = "сообщения"
        ordering = ["id"]
        indexes = [
            models.Index(fields=["chat", "id"], name="message_chat_id_idx"),
            models.Index(fields=["chat", "read_at"], name="message_chat_read_idx"),
        ]

    def __str__(self) -> str:
        return f"#{self.pk} {self.sender} -> {self.chat}"

    @property
    def is_read(self) -> bool:
        return self.read_at is not None


# ---------------------------------------------------------------------------
# Simple group chats
# ---------------------------------------------------------------------------
class Group(models.Model):
    """Named conversation with an arbitrary set of members."""

    title = models.CharField("название", max_length=60)
    avatar_color = models.CharField("цвет", max_length=7, default="#4C6FFF")
    owner = models.ForeignKey(
        User, on_delete=models.CASCADE, related_name="owned_groups", verbose_name="создатель"
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        verbose_name = "группа"
        verbose_name_plural = "группы"
        ordering = ["-id"]

    def __str__(self) -> str:
        return f"group #{self.pk} {self.title}"

    @property
    def initials(self) -> str:
        parts = [part for part in self.title.split() if part]
        if len(parts) >= 2:
            return (parts[0][0] + parts[1][0]).upper()
        return self.title[:2].upper()


class GroupMember(models.Model):
    """Membership + per-user read pointer (more compact than per-message rows)."""

    group = models.ForeignKey(
        Group, on_delete=models.CASCADE, related_name="members", verbose_name="группа"
    )
    user = models.ForeignKey(
        User, on_delete=models.CASCADE, related_name="group_memberships", verbose_name="участник"
    )
    joined_at = models.DateTimeField(auto_now_add=True)
    last_read_message_id = models.BigIntegerField(default=0)

    class Meta:
        verbose_name = "участник группы"
        verbose_name_plural = "участники групп"
        constraints = [
            models.UniqueConstraint(fields=["group", "user"], name="unique_group_member"),
        ]

    def __str__(self) -> str:
        return f"{self.group_id}:{self.user_id}"


class GroupMessage(models.Model):
    group = models.ForeignKey(
        Group, on_delete=models.CASCADE, related_name="messages", verbose_name="группа"
    )
    sender = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name="group_messages",
        verbose_name="отправитель",
    )
    text = models.TextField("текст")
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)

    class Meta:
        verbose_name = "сообщение группы"
        verbose_name_plural = "сообщения групп"
        ordering = ["id"]
        indexes = [models.Index(fields=["group", "id"], name="group_message_idx")]

    def __str__(self) -> str:
        return f"g#{self.pk} {self.sender} -> {self.group_id}"
