"""Makes the page navigation available to every template."""

from django.urls import reverse

from .registry import PAGES


def navigation(request):
    links = []
    for page in PAGES:
        try:
            url = (
                reverse(page.url_name, args=page.sample)
                if page.sample
                else reverse(page.url_name)
            )
        except Exception:  # pragma: no cover - defensive, routes are static
            url = "/"
        links.append({"page": page, "url": url})
    return {"nav_links": links, "page_count": len(PAGES)}
