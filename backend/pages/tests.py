"""Page prototypes and data-driven templates must render correctly."""

from html import unescape

from django.test import TestCase
from django.urls import reverse
from django.utils import timezone

from api.models import (
    Chat,
    Contact,
    Group,
    GroupMember,
    GroupMessage,
    Message,
    User,
)

from .registry import PAGES

DATA_KEYS = {"chats", "chat", "contacts", "group_chat", "group_info"}


class PageTests(TestCase):
    def setUp(self):
        self.anna = User.objects.create_user("anna", password="x")
        self.ivan = User.objects.create_user("ivan", password="x")
        self.ivan.nickname = "Иван"
        self.ivan.save(update_fields=["nickname"])
        self.polina = User.objects.create_user("polina", password="x")

        Contact.objects.create(owner=self.anna, person=self.ivan)
        Contact.objects.create(owner=self.ivan, person=self.anna)

        self.chat, _ = Chat.between(self.anna, self.ivan)
        Message.objects.create(chat=self.chat, sender=self.ivan, text="Привет")
        Message.objects.create(
            chat=self.chat,
            sender=self.anna,
            text="Привет!",
            read_at=timezone.now(),
        )

        self.group = Group.objects.create(title="Проект", owner=self.ivan)
        GroupMember.objects.create(group=self.group, user=self.ivan)
        GroupMember.objects.create(group=self.group, user=self.anna)
        GroupMessage.objects.create(group=self.group, sender=self.ivan, text="Готово")

    # -- index / static prototypes -----------------------------------------
    def test_index_lists_every_page(self):
        response = self.client.get(reverse("page-index"))
        self.assertEqual(response.status_code, 200)
        html = unescape(response.content.decode())
        self.assertIn("Страницы приложения", html)
        for page in PAGES:
            if page.key == "index":
                continue
            self.assertIn(page.title_ru, html)
            self.assertIn(page.path, html)
            self.assertIn(page.view, html)

    def test_static_pages_render(self):
        for page in PAGES:
            if page.key == "index" or page.key in DATA_KEYS:
                continue
            if page.sample:
                url = reverse(page.url_name, args=page.sample)
            elif "<" in page.path:
                self.fail(f"dynamic page without sample: {page.key}")
            else:
                url = reverse(page.url_name)

            response = self.client.get(url)
            self.assertEqual(response.status_code, 200, page.key)
            html = unescape(response.content.decode())
            self.assertIn(page.title_ru, html)
            self.assertIn(page.path, html)
            self.assertIn(page.view, html)

    # -- data-driven pages --------------------------------------------------
    def test_chats_page_uses_models(self):
        response = self.client.get(reverse("page-chats"))
        self.assertEqual(response.status_code, 200)
        html = response.content.decode()
        self.assertIn("Привет", html)
        self.assertIn("Иван", html)

    def test_chat_page_shows_messages(self):
        response = self.client.get(reverse("page-chat", args=[self.chat.pk]))
        self.assertEqual(response.status_code, 200)
        html = response.content.decode()
        self.assertIn("Привет", html)
        self.assertIn("прочитано", html)

    def test_contacts_page_lists_people(self):
        response = self.client.get(reverse("page-contacts"))
        self.assertEqual(response.status_code, 200)
        self.assertIn("@ivan", response.content.decode())

    def test_group_pages_render(self):
        chat = self.client.get(reverse("page-group-chat", args=[self.group.pk]))
        self.assertEqual(chat.status_code, 200)
        self.assertIn("Готово", chat.content.decode())

        info = self.client.get(reverse("page-group-info", args=[self.group.pk]))
        self.assertEqual(info.status_code, 200)
        self.assertIn("Проект", info.content.decode())

    def test_chat_is_private(self):
        response = self.client.get(
            reverse("page-chat", args=[self.chat.pk]) + "?as=polina"
        )
        self.assertEqual(response.status_code, 404)

    def test_unknown_page_returns_404(self):
        self.assertEqual(self.client.get("/no-such-page/").status_code, 404)

    def test_api_is_still_available(self):
        self.assertEqual(self.client.get("/api/health/").status_code, 200)
