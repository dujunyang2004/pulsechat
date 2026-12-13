"""Demo data so the app is not empty on first launch.

Usage::

    python manage.py seed_demo          # create / refresh the demo accounts
    python manage.py seed_demo --reset  # delete demo accounts first
    python manage.py seed_demo --admin  # also create admin / admin12345

Every demo account uses the password ``demo12345``.
"""

from datetime import timedelta

from django.core.management.base import BaseCommand
from django.db import transaction
from django.utils import timezone

from api.models import Chat, Contact, Message, User

DEMO_PASSWORD = "demo12345"

DEMO_USERS = [
    {
        "username": "anna",
        "nickname": "Анна Смирнова",
        "bio": "Дизайнер интерфейсов. Люблю кофе и длинные прогулки.",
        "color": "#E45C9A",
    },
    {
        "username": "ivan",
        "nickname": "Иван Петров",
        "bio": "Студент ПРИк-223. Пишу код и собираю винил.",
        "color": "#4C6FFF",
    },
    {
        "username": "mark",
        "nickname": "Марк Волков",
        "bio": "Играю в баскетбол по вторникам.",
        "color": "#2FA98C",
    },
    {
        "username": "elena",
        "nickname": "Елена Ким",
        "bio": "Фотограф. Всегда где-то с камерой.",
        "color": "#F2994A",
    },
    {
        "username": "polina",
        "nickname": "Полина Гусева",
        "bio": "Координатор учебных проектов.",
        "color": "#7C5CFF",
    },
]

#: (sender, recipient, text) - ``minutes_ago`` is assigned by position so the
#: newest message is always last.
DIALOGUES = {
    ("anna", "ivan"): [
        ("ivan", "Привет! Ты уже посмотрела макеты для курсовой?"),
        ("anna", "Привет) Да, вчера вечером всё просмотрела."),
        ("anna", "Экран чата выглядит хорошо, но пузыри слишком широкие."),
        ("ivan", "Понял. Уменьшу до 78% ширины и добавлю отступы."),
        ("anna", "И даты между сообщениями очень помогают читать историю."),
        ("ivan", "Окей, сегодня всё поправлю и пришлю новую версию."),
        ("anna", "Договорились! Удачи на защите ✨"),
    ],
    ("anna", "mark"): [
        ("mark", "Анна, привет! Ты идёшь на баскетбол в четверг?"),
        ("anna", "Привет! Пока не знаю, много учёбы."),
        ("mark", "Давай, будет весело. Начало в 19:00."),
    ],
    ("ivan", "elena"): [
        ("elena", "Иван, привет! Скинь, пожалуйста, фото с прошлой встречи."),
        ("ivan", "Привет! Сейчас найду в галерее."),
        ("ivan", "Вот, отправил бы, но тут только текст)"),
        ("elena", "Ха-ха, ладно, тогда покажу свои."),
    ],
    ("polina", "ivan"): [
        ("polina", "Иван, добрый день. Напоминаю про отчёт по практике."),
        ("ivan", "Добрый! Уже почти готов, осталась пара разделов."),
        ("polina", "Отлично, принесите до пятницы, пожалуйста."),
    ],
    ("polina", "anna"): [
        ("polina", "Анна, вы получили доступ к новому расписанию?"),
        ("anna", "Да, спасибо, всё открылось."),
    ],
}


class Command(BaseCommand):
    help = "Создаёт демонстрационных пользователей, чаты и сообщения."

    def add_arguments(self, parser):
        parser.add_argument(
            "--reset", action="store_true", help="Удалить демо-пользователей перед созданием"
        )
        parser.add_argument(
            "--admin", action="store_true", help="Создать суперпользователя admin/admin12345"
        )

    @transaction.atomic
    def handle(self, *args, **options):
        usernames = [item["username"] for item in DEMO_USERS]

        if options["reset"]:
            User.objects.filter(username__in=usernames).delete()
            self.stdout.write(self.style.WARNING("Демо-данные удалены."))

        users: dict[str, User] = {}
        for item in DEMO_USERS:
            user, created = User.objects.get_or_create(
                username=item["username"],
                defaults={
                    "nickname": item["nickname"],
                    "bio": item["bio"],
                    "avatar_color": item["color"],
                },
            )
            if created:
                user.set_password(DEMO_PASSWORD)
            user.nickname = item["nickname"]
            user.bio = item["bio"]
            user.avatar_color = item["color"]
            user.last_seen = timezone.now() - timedelta(minutes=len(users) * 7)
            user.save()
            users[item["username"]] = user

        # Everybody knows everybody so the contacts tab is populated.
        for owner in users.values():
            for person in users.values():
                if owner.pk != person.pk:
                    Contact.objects.get_or_create(owner=owner, person=person)

        message_count = 0
        for (sender_name, recipient_name), lines in DIALOGUES.items():
            sender = users[sender_name]
            recipient = users[recipient_name]
            chat, _ = Chat.between(sender, recipient)
            minutes_ago = len(lines) * 45 + 30
            for index, (author_name, text) in enumerate(lines):
                author = users[author_name]
                message = Message.objects.create(chat=chat, sender=author, text=text)
                message.created_at = timezone.now() - timedelta(
                    minutes=minutes_ago - index * 45
                )
                # Older messages are read, the last two per chat stay unread.
                if index < len(lines) - 2:
                    message.read_at = message.created_at + timedelta(minutes=3)
                message.save(update_fields=["created_at", "read_at"])
                message_count += 1

        self.stdout.write(self.style.SUCCESS(f"Готово: {len(users)} пользователей, {message_count} сообщений."))
        self.stdout.write("Логины: " + ", ".join(usernames))
        self.stdout.write(f"Пароль для всех: {DEMO_PASSWORD}")

        if options["admin"]:
            admin, created = User.objects.get_or_create(
                username="admin", defaults={"is_staff": True, "is_superuser": True}
            )
            admin.is_staff = True
            admin.is_superuser = True
            if created:
                admin.set_password("admin12345")
            admin.save()
            self.stdout.write(self.style.SUCCESS("Админ: admin / admin12345"))
