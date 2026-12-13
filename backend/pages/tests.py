"""Every page prototype must render and be reachable from the index."""

from html import unescape

from django.test import TestCase
from django.urls import reverse

from .registry import PAGES


class PagePrototypeTests(TestCase):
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

    def test_every_page_renders(self):
        for page in PAGES:
            if page.key == "index":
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

    def test_navigation_contains_all_routes(self):
        response = self.client.get(reverse("page-about"))
        html = unescape(response.content.decode())
        for page in PAGES:
            self.assertIn(page.title_ru, html)

    def test_dynamic_page_accepts_identifier(self):
        response = self.client.get(reverse("page-chat", args=[42]))
        self.assertEqual(response.status_code, 200)
        self.assertIn("42", response.content.decode())

    def test_unknown_page_returns_404(self):
        self.assertEqual(self.client.get("/no-such-page/").status_code, 404)

    def test_api_is_still_available(self):
        self.assertEqual(self.client.get("/api/health/").status_code, 200)
