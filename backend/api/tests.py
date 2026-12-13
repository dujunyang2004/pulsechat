"""End-to-end API tests (Django test runner, no extra test dependency).

Note: ``response.json()`` is used (not ``response.data``) because the camel
case renderer runs at render time - exactly what the mobile client sees.
"""

from datetime import timedelta

from django.urls import reverse
from django.utils import timezone
from rest_framework.authtoken.models import Token
from rest_framework.test import APITestCase

from api.models import Chat, Contact, Message, User

PASSWORD = "StrongPass!42"


def make_user(username: str, **extra) -> User:
    return User.objects.create_user(username=username, password=PASSWORD, **extra)


class AuthApiTests(APITestCase):
    def test_register_returns_token_and_camel_case_user(self):
        response = self.client.post(
            reverse("auth-register"),
            {"username": "newbie", "password": PASSWORD, "nickname": "Новичок"},
            format="json",
        )
        self.assertEqual(response.status_code, 201, response.json())
        payload = response.json()
        self.assertIn("token", payload)
        user_payload = payload["user"]
        self.assertIn("avatarColor", user_payload)
        self.assertNotIn("avatar_color", user_payload)
        self.assertEqual(user_payload["name"], "Новичок")
        self.assertEqual(user_payload["initials"], "НО")
        user = User.objects.get(username="newbie")
        self.assertTrue(user.check_password(PASSWORD))
        self.assertIsNotNone(user.last_seen)

    def test_register_rejects_duplicate_username_case_insensitively(self):
        make_user("anna")
        response = self.client.post(
            reverse("auth-register"),
            {"username": "Anna", "password": PASSWORD},
            format="json",
        )
        self.assertEqual(response.status_code, 400)
        self.assertIn("username", response.json())

    def test_register_rejects_weak_password(self):
        response = self.client.post(
            reverse("auth-register"),
            {"username": "weakling", "password": "12345678"},
            format="json",
        )
        self.assertEqual(response.status_code, 400)
        self.assertIn("password", response.json())

    def test_register_rejects_bad_username(self):
        response = self.client.post(
            reverse("auth-register"),
            {"username": "a b", "password": PASSWORD},
            format="json",
        )
        self.assertEqual(response.status_code, 400)
        self.assertIn("username", response.json())

    def test_login_and_me(self):
        make_user("anna", nickname="Анна")
        response = self.client.post(
            reverse("auth-login"),
            {"username": "anna", "password": PASSWORD},
            format="json",
        )
        self.assertEqual(response.status_code, 200, response.json())
        token = response.json()["token"]
        self.client.credentials(HTTP_AUTHORIZATION=f"Token {token}")
        me = self.client.get(reverse("me")).json()
        self.assertEqual(me["user"]["username"], "anna")
        self.assertIn("stats", me)
        self.assertEqual(me["stats"]["contacts"], 0)

    def test_login_with_wrong_password(self):
        make_user("anna")
        response = self.client.post(
            reverse("auth-login"),
            {"username": "anna", "password": "wrong-password"},
            format="json",
        )
        self.assertEqual(response.status_code, 400)
        self.assertIn("detail", response.json())

    def test_me_requires_authentication(self):
        self.assertEqual(self.client.get(reverse("me")).status_code, 401)

    def test_logout_invalidates_token(self):
        make_user("anna")
        token = Token.objects.create(user=User.objects.get(username="anna"))
        self.client.credentials(HTTP_AUTHORIZATION=f"Token {token.key}")
        self.assertEqual(self.client.post(reverse("auth-logout")).status_code, 204)
        self.assertEqual(self.client.get(reverse("me")).status_code, 401)

    def test_password_change_rotates_token(self):
        user = make_user("anna")
        old_token = Token.objects.create(user=user)
        self.client.credentials(HTTP_AUTHORIZATION=f"Token {old_token.key}")
        response = self.client.post(
            reverse("me-password"),
            {"oldPassword": PASSWORD, "newPassword": "AnotherPass!77"},
            format="json",
        )
        self.assertEqual(response.status_code, 200, response.json())
        new_token = response.json()["token"]
        self.assertNotEqual(new_token, old_token.key)
        user.refresh_from_db()
        self.assertTrue(user.check_password("AnotherPass!77"))

        self.client.credentials(HTTP_AUTHORIZATION=f"Token {old_token.key}")
        self.assertEqual(self.client.get(reverse("me")).status_code, 401)
        self.client.credentials(HTTP_AUTHORIZATION=f"Token {new_token}")
        self.assertEqual(self.client.get(reverse("me")).status_code, 200)

    def test_password_change_rejects_wrong_current_password(self):
        user = make_user("anna")
        self.client.force_authenticate(user)
        response = self.client.post(
            reverse("me-password"),
            {"oldPassword": "nope", "newPassword": "AnotherPass!77"},
            format="json",
        )
        self.assertEqual(response.status_code, 400)
        self.assertIn("oldPassword", response.json())

    def test_profile_patch(self):
        user = make_user("anna")
        self.client.force_authenticate(user)
        response = self.client.patch(
            reverse("me"),
            {"nickname": "Анна С.", "bio": "Новое описание", "avatarColor": "#2FA98C"},
            format="json",
        )
        self.assertEqual(response.status_code, 200, response.json())
        user.refresh_from_db()
        self.assertEqual(user.nickname, "Анна С.")
        self.assertEqual(user.bio, "Новое описание")
        self.assertEqual(user.avatar_color, "#2FA98C")

    def test_profile_patch_rejects_bad_colour(self):
        user = make_user("anna")
        self.client.force_authenticate(user)
        response = self.client.patch(
            reverse("me"), {"avatarColor": "green"}, format="json"
        )
        self.assertEqual(response.status_code, 400)
        self.assertIn("avatarColor", response.json())


class PeopleApiTests(APITestCase):
    def setUp(self):
        self.anna = make_user("anna", nickname="Анна Смирнова")
        self.ivan = make_user("ivan", nickname="Иван Петров")
        self.client.force_authenticate(self.ivan)

    def test_search_marks_contacts(self):
        response = self.client.get(reverse("users-search"), {"q": "анна"})
        self.assertEqual(response.status_code, 200)
        self.assertEqual(len(response.json()["results"]), 1)
        self.assertFalse(response.json()["results"][0]["isContact"])

        self.assertEqual(
            self.client.post(
                reverse("contacts"), {"userId": self.anna.pk}, format="json"
            ).status_code,
            201,
        )
        response = self.client.get(reverse("users-search"), {"q": "анна"})
        self.assertTrue(response.json()["results"][0]["isContact"])

    def test_search_ignores_too_short_query(self):
        response = self.client.get(reverse("users-search"), {"q": "a"})
        self.assertEqual(response.json()["results"], [])

    def test_search_does_not_return_self(self):
        response = self.client.get(reverse("users-search"), {"q": "ivan"})
        self.assertEqual(response.json()["results"], [])

    def test_add_contact_is_symmetric(self):
        self.client.post(reverse("contacts"), {"userId": self.anna.pk}, format="json")
        self.assertTrue(
            Contact.objects.filter(owner=self.ivan, person=self.anna).exists()
        )
        self.assertTrue(
            Contact.objects.filter(owner=self.anna, person=self.ivan).exists()
        )
        contacts = self.client.get(reverse("contacts")).json()
        self.assertEqual(
            [item["username"] for item in contacts["results"]], ["anna"]
        )

    def test_cannot_add_self(self):
        response = self.client.post(
            reverse("contacts"), {"userId": self.ivan.pk}, format="json"
        )
        self.assertEqual(response.status_code, 400)

    def test_add_unknown_user_returns_404(self):
        response = self.client.post(reverse("contacts"), {"userId": 999}, format="json")
        self.assertEqual(response.status_code, 404)

    def test_delete_contact_drops_chat_and_messages(self):
        chat, _ = Chat.between(self.ivan, self.anna)
        Message.objects.create(chat=chat, sender=self.ivan, text="привет")
        response = self.client.delete(
            reverse("contact-detail", kwargs={"user_id": self.anna.pk})
        )
        self.assertEqual(response.status_code, 204)
        self.assertFalse(Contact.objects.filter(owner=self.ivan).exists())
        self.assertFalse(Contact.objects.filter(owner=self.anna).exists())
        self.assertFalse(Chat.objects.exists())
        self.assertFalse(Message.objects.exists())


class ChatApiTests(APITestCase):
    def setUp(self):
        self.alice = make_user("alice", nickname="Алиса")
        self.bob = make_user("bob", nickname="Боб")
        self.carol = make_user("carol", nickname="Кэрол")
        self.dave = make_user("dave", nickname="Дэйв")
        self.chat, _ = Chat.between(self.alice, self.bob)
        self.client.force_authenticate(self.alice)

    def test_create_chat_is_idempotent_and_adds_contacts(self):
        first = self.client.post(
            reverse("chats"), {"userId": self.dave.pk}, format="json"
        )
        second = self.client.post(
            reverse("chats"), {"userId": self.dave.pk}, format="json"
        )
        self.assertEqual(first.status_code, 201, first.json())
        self.assertEqual(second.status_code, 200)
        self.assertEqual(first.json()["id"], second.json()["id"])
        self.assertEqual(first.json()["otherUser"]["username"], "dave")
        self.assertEqual(Contact.objects.filter(owner=self.alice).count(), 1)
        self.assertEqual(
            Contact.objects.filter(owner=self.dave, person=self.alice).count(), 1
        )

    def test_chat_list_keys_are_camel_case(self):
        self.client.post(
            reverse("chat-messages", kwargs={"chat_id": self.chat.pk}),
            {"text": "Привет, Боб!"},
            format="json",
        )
        payload = self.client.get(reverse("chats")).json()
        item = payload["results"][0]
        for key in ("otherUser", "lastMessage", "unreadCount", "peerTyping"):
            self.assertIn(key, item)
        self.assertEqual(item["lastMessage"]["text"], "Привет, Боб!")
        self.assertEqual(item["otherUser"]["username"], "bob")
        self.assertTrue(item["lastMessage"]["mine"])

    def test_unread_count_is_per_recipient(self):
        url = reverse("chat-messages", kwargs={"chat_id": self.chat.pk})
        self.client.post(url, {"text": "раз"}, format="json")
        self.client.post(url, {"text": "два"}, format="json")
        mine = self.client.get(reverse("chats")).json()["results"][0]
        self.assertEqual(mine["unreadCount"], 0)

        self.client.force_authenticate(self.bob)
        theirs = self.client.get(reverse("chats")).json()["results"][0]
        self.assertEqual(theirs["unreadCount"], 2)

    def test_empty_and_oversized_messages_are_rejected(self):
        url = reverse("chat-messages", kwargs={"chat_id": self.chat.pk})
        self.assertEqual(
            self.client.post(url, {"text": "   "}, format="json").status_code, 400
        )
        self.assertEqual(
            self.client.post(url, {"text": "x" * 4001}, format="json").status_code, 400
        )

    def test_messages_are_paginated_backwards(self):
        url = reverse("chat-messages", kwargs={"chat_id": self.chat.pk})
        for index in range(45):
            Message.objects.create(chat=self.chat, sender=self.alice, text=f"msg {index}")

        first_page = self.client.get(url, {"limit": 20}).json()
        self.assertEqual(len(first_page["messages"]), 20)
        self.assertTrue(first_page["hasMore"])
        self.assertEqual(first_page["messages"][-1]["text"], "msg 44")

        oldest_id = first_page["messages"][0]["id"]
        second_page = self.client.get(url, {"limit": 20, "beforeId": oldest_id}).json()
        self.assertEqual(len(second_page["messages"]), 20)
        self.assertLess(second_page["messages"][-1]["id"], oldest_id)

        last_page = self.client.get(
            url, {"limit": 20, "beforeId": second_page["messages"][0]["id"]}
        ).json()
        self.assertEqual(len(last_page["messages"]), 5)
        self.assertFalse(last_page["hasMore"])

    def test_read_receipts_and_sync(self):
        url = reverse("chat-messages", kwargs={"chat_id": self.chat.pk})
        sent = []
        for index in range(2):
            sent.append(
                self.client.post(url, {"text": f"сообщение {index}"}, format="json").json()["id"]
            )

        self.client.force_authenticate(self.bob)
        read = self.client.post(reverse("chat-read", kwargs={"chat_id": self.chat.pk}))
        self.assertEqual(read.json()["marked"], 2)

        self.client.force_authenticate(self.alice)
        sync = self.client.get(
            reverse("chat-sync", kwargs={"chat_id": self.chat.pk}), {"afterId": 0}
        ).json()
        self.assertEqual(sync["peerReadUpTo"], max(sent))
        self.assertFalse(sync["peerTyping"])
        self.assertEqual(
            [item["status"] for item in sync["messages"]], ["read", "read"]
        )

    def test_sync_returns_only_new_messages(self):
        url = reverse("chat-messages", kwargs={"chat_id": self.chat.pk})
        first = self.client.post(url, {"text": "первое"}, format="json").json()["id"]

        self.client.force_authenticate(self.bob)
        self.client.post(url, {"text": "ответ"}, format="json")

        self.client.force_authenticate(self.alice)
        sync = self.client.get(
            reverse("chat-sync", kwargs={"chat_id": self.chat.pk}),
            {"afterId": first},
        ).json()
        self.assertEqual(len(sync["messages"]), 1)
        self.assertEqual(sync["messages"][0]["text"], "ответ")
        self.assertFalse(sync["messages"][0]["mine"])

    def test_typing_flag_is_exposed_to_the_peer(self):
        self.client.force_authenticate(self.bob)
        typing_url = reverse("chat-typing", kwargs={"chat_id": self.chat.pk})
        self.assertEqual(
            self.client.post(typing_url, {}, format="json").status_code, 204
        )
        self.client.force_authenticate(self.alice)
        sync = self.client.get(
            reverse("chat-sync", kwargs={"chat_id": self.chat.pk})
        ).json()
        self.assertTrue(sync["peerTyping"])

    def test_stranger_cannot_read_chat(self):
        self.client.force_authenticate(self.carol)
        self.assertEqual(
            self.client.get(
                reverse("chat-detail", kwargs={"chat_id": self.chat.pk})
            ).status_code,
            404,
        )
        self.assertEqual(
            self.client.get(
                reverse("chat-messages", kwargs={"chat_id": self.chat.pk})
            ).status_code,
            404,
        )
        self.assertEqual(
            self.client.post(
                reverse("chat-messages", kwargs={"chat_id": self.chat.pk}),
                {"text": "взлом"},
                format="json",
            ).status_code,
            404,
        )

    def test_chat_with_self_is_rejected(self):
        response = self.client.post(
            reverse("chats"), {"userId": self.alice.pk}, format="json"
        )
        self.assertEqual(response.status_code, 400)

    def test_invalid_pagination_param(self):
        url = reverse("chat-messages", kwargs={"chat_id": self.chat.pk})
        self.assertEqual(self.client.get(url, {"limit": "abc"}).status_code, 400)

    def test_author_can_delete_own_message(self):
        message = Message.objects.create(
            chat=self.chat, sender=self.alice, text="удали меня"
        )
        response = self.client.delete(
            reverse("message-detail", kwargs={"message_id": message.pk})
        )
        self.assertEqual(response.status_code, 204)
        self.assertFalse(Message.objects.filter(pk=message.pk).exists())

    def test_cannot_delete_peer_message(self):
        message = Message.objects.create(chat=self.chat, sender=self.bob, text="чужое")
        response = self.client.delete(
            reverse("message-detail", kwargs={"message_id": message.pk})
        )
        self.assertEqual(response.status_code, 403)
        self.assertTrue(Message.objects.filter(pk=message.pk).exists())

    def test_stranger_cannot_delete_message(self):
        message = Message.objects.create(chat=self.chat, sender=self.alice, text="секрет")
        self.client.force_authenticate(self.carol)
        response = self.client.delete(
            reverse("message-detail", kwargs={"message_id": message.pk})
        )
        self.assertEqual(response.status_code, 404)


class PresenceApiTests(APITestCase):
    def test_request_updates_last_seen(self):
        user = make_user("anna")
        user.last_seen = timezone.now() - timedelta(minutes=30)
        user.save(update_fields=["last_seen"])
        token = Token.objects.create(user=user)
        self.client.credentials(HTTP_AUTHORIZATION=f"Token {token.key}")
        self.client.get(reverse("me"))
        user.refresh_from_db()
        self.assertLess((timezone.now() - user.last_seen).total_seconds(), 5)
        self.assertTrue(user.is_online)

    def test_online_flag_in_public_payload(self):
        anna = make_user("anna")
        make_user("bob")
        bob = User.objects.get(username="bob")
        self.client.force_authenticate(bob)
        response = self.client.post(
            reverse("contacts"), {"userId": anna.pk}, format="json"
        )
        self.assertTrue(response.json()["isOnline"])
