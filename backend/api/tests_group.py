from django.urls import reverse
from django.utils import timezone
from rest_framework.test import APITestCase

from api.models import Group, GroupMember, User

PASSWORD = "StrongPass!42"


def make_user(username: str, **extra) -> User:
    return User.objects.create_user(username=username, password=PASSWORD, **extra)


class GroupApiTests(APITestCase):
    def setUp(self):
        self.alice = make_user("alice", nickname="Алиса")
        self.bob = make_user("bob", nickname="Боб")
        self.carol = make_user("carol", nickname="Кэрол")
        self.dave = make_user("dave", nickname="Дэйв")
        self.client.force_authenticate(self.alice)

    def create_group(self, title="Проект", members=None):
        response = self.client.post(
            reverse("groups"),
            {"title": title, "memberIds": members or [self.bob.pk, self.carol.pk]},
            format="json",
        )
        self.assertEqual(response.status_code, 201, response.json())
        return response.json()

    def test_create_group_returns_members_and_camel_case(self):
        payload = self.create_group(members=[self.bob.pk, self.carol.pk])
        self.assertEqual(payload["title"], "Проект")
        self.assertEqual(payload["memberCount"], 3)
        self.assertEqual(payload["ownerId"], self.alice.pk)
        self.assertEqual(payload["unreadCount"], 0)
        usernames = [member["username"] for member in payload["members"]]
        self.assertEqual(usernames, ["alice", "bob", "carol"])
        self.assertIn("avatarColor", payload)
        self.assertIn("initials", payload)

    def test_group_requires_at_least_one_member(self):
        response = self.client.post(
            reverse("groups"), {"title": "Один", "memberIds": []}, format="json"
        )
        self.assertEqual(response.status_code, 400)

    def test_group_requires_title(self):
        response = self.client.post(
            reverse("groups"), {"title": "  ", "memberIds": [self.bob.pk]}, format="json"
        )
        self.assertEqual(response.status_code, 400)

    def test_unknown_member_is_rejected(self):
        response = self.client.post(
            reverse("groups"), {"title": "X", "memberIds": [999]}, format="json"
        )
        self.assertEqual(response.status_code, 404)

    def test_non_member_gets_404(self):
        group = self.create_group()
        self.client.force_authenticate(self.dave)
        self.assertEqual(
            self.client.get(reverse("group-detail", kwargs={"group_id": group["id"]})).status_code,
            404,
        )
        self.assertEqual(
            self.client.get(
                reverse("group-messages", kwargs={"group_id": group["id"]})
            ).status_code,
            404,
        )
        self.assertEqual(
            self.client.post(
                reverse("group-messages", kwargs={"group_id": group["id"]}),
                {"text": "взлом"},
                format="json",
            ).status_code,
            404,
        )

    def test_send_message_and_sync_for_members(self):
        group = self.create_group()
        sent = self.client.post(
            reverse("group-messages", kwargs={"group_id": group["id"]}),
            {"text": "Привет, команда"},
            format="json",
        )
        self.assertEqual(sent.status_code, 201, sent.json())
        message = sent.json()
        self.assertEqual(message["senderName"], "Алиса")
        self.assertEqual(message["readCount"], 1)
        self.assertTrue(message["mine"])

        self.client.force_authenticate(self.bob)
        sync = self.client.get(
            reverse("group-sync", kwargs={"group_id": group["id"]}),
            {"afterId": 0},
        ).json()
        self.assertEqual(len(sync["messages"]), 1)
        self.assertFalse(sync["messages"][0]["mine"])
        self.assertEqual(sync["memberCount"], 3)

        listed = self.client.get(reverse("groups")).json()["results"][0]
        self.assertEqual(listed["unreadCount"], 1)
        self.assertEqual(listed["lastMessage"]["text"], "Привет, команда")

    def test_read_clears_unread_and_increases_read_count(self):
        group = self.create_group()
        self.client.post(
            reverse("group-messages", kwargs={"group_id": group["id"]}),
            {"text": "раз"},
            format="json",
        )
        message_id = self.client.get(
            reverse("group-messages", kwargs={"group_id": group["id"]})
        ).json()["messages"][0]["id"]

        self.client.force_authenticate(self.bob)
        read = self.client.post(
            reverse("group-read", kwargs={"group_id": group["id"]})
        )
        self.assertEqual(read.json()["marked"], 1)
        self.assertEqual(
            self.client.get(reverse("groups")).json()["results"][0]["unreadCount"], 0
        )

        self.client.force_authenticate(self.alice)
        sync = self.client.get(
            reverse("group-sync", kwargs={"group_id": group["id"]}),
            {"afterId": 0},
        ).json()
        self.assertEqual(sync["messages"][0]["id"], message_id)
        self.assertEqual(sync["messages"][0]["readCount"], 2)

    def test_only_owner_can_rename(self):
        group = self.create_group()
        url = reverse("group-detail", kwargs={"group_id": group["id"]})

        self.client.force_authenticate(self.bob)
        self.assertEqual(
            self.client.patch(url, {"title": "Новое"}, format="json").status_code, 403
        )

        self.client.force_authenticate(self.alice)
        renamed = self.client.patch(url, {"title": "Новое имя"}, format="json")
        self.assertEqual(renamed.status_code, 200, renamed.json())
        self.assertEqual(renamed.json()["title"], "Новое имя")

    def test_member_can_leave(self):
        group = self.create_group()
        self.client.force_authenticate(self.bob)
        self.assertEqual(
            self.client.post(
                reverse("group-leave", kwargs={"group_id": group["id"]})
            ).status_code,
            204,
        )
        self.assertEqual(
            self.client.get(reverse("group-detail", kwargs={"group_id": group["id"]})).status_code,
            404,
        )
        self.assertEqual(
            self.client.get(reverse("groups")).json()["results"], []
        )

    def test_owner_cannot_leave(self):
        group = self.create_group()
        response = self.client.post(
            reverse("group-leave", kwargs={"group_id": group["id"]})
        )
        self.assertEqual(response.status_code, 400)

    def test_owner_can_dissolve_group(self):
        group = self.create_group()
        self.assertEqual(
            self.client.delete(
                reverse("group-detail", kwargs={"group_id": group["id"]})
            ).status_code,
            204,
        )
        self.client.force_authenticate(self.bob)
        self.assertEqual(
            self.client.get(reverse("group-detail", kwargs={"group_id": group["id"]})).status_code,
            404,
        )

    def test_non_owner_cannot_dissolve(self):
        group = self.create_group()
        self.client.force_authenticate(self.bob)
        self.assertEqual(
            self.client.delete(
                reverse("group-detail", kwargs={"group_id": group["id"]})
            ).status_code,
            403,
        )

    def test_empty_group_message_is_rejected(self):
        group = self.create_group()
        response = self.client.post(
            reverse("group-messages", kwargs={"group_id": group["id"]}),
            {"text": "   "},
            format="json",
        )
        self.assertEqual(response.status_code, 400)

    def test_group_list_is_ordered_by_last_activity(self):
        first = self.create_group(title="Первая")
        second = self.create_group(title="Вторая", members=[self.bob.pk])
        self.client.post(
            reverse("group-messages", kwargs={"group_id": first["id"]}),
            {"text": "новое сообщение"},
            format="json",
        )
        titles = [item["title"] for item in self.client.get(reverse("groups")).json()["results"]]
        self.assertEqual(titles[0], "Первая")
        self.assertIn("Вторая", titles)

    def test_owner_membership_is_created(self):
        group = self.create_group()
        self.assertTrue(
            GroupMember.objects.filter(
                group_id=group["id"], user=self.alice
            ).exists()
        )
        self.assertEqual(Group.objects.count(), 1)
