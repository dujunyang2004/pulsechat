"""Builds the DOCX report "Страницы приложения «Пульс»" from pages.registry."""

import sys
from pathlib import Path

from docx import Document
from docx.enum.section import WD_ORIENT
from docx.enum.table import WD_TABLE_ALIGNMENT
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.shared import Cm, Pt, RGBColor

BACKEND = Path(
    r"C:\Users\Administrator\Documents\deepseek-harness\default-workspace\build\backend"
)
sys.path.insert(0, str(BACKEND))

from pages.registry import PAGES  # noqa: E402

OUT = Path(
    r"C:\Users\Administrator\Documents\deepseek-harness\default-workspace\build\docs"
    r"\Страницы-приложения.docx"
)

ACCENT = RGBColor(0x4C, 0x6F, 0xFF)
MUTED = RGBColor(0x5C, 0x66, 0x79)


def style_base(document: Document) -> None:
    style = document.styles["Normal"]
    style.font.name = "Times New Roman"
    style.font.size = Pt(11)
    for section in document.sections:
        section.orientation = WD_ORIENT.LANDSCAPE
        section.page_width, section.page_height = section.page_height, section.page_width
        section.left_margin = Cm(1.6)
        section.right_margin = Cm(1.6)
        section.top_margin = Cm(1.5)
        section.bottom_margin = Cm(1.5)


def add_heading(document: Document, text: str, level: int) -> None:
    paragraph = document.add_heading(text, level=level)
    for run in paragraph.runs:
        run.font.name = "Times New Roman"
        run.font.color.rgb = ACCENT if level == 1 else RGBColor(0x11, 0x15, 0x24)


def shade(cell, hex_color: str) -> None:
    from docx.oxml import OxmlElement
    from docx.oxml.ns import qn

    tc_pr = cell._tc.get_or_add_tcPr()
    shd = OxmlElement("w:shd")
    shd.set(qn("w:val"), "clear")
    shd.set(qn("w:color"), "auto")
    shd.set(qn("w:fill"), hex_color)
    tc_pr.append(shd)


def main() -> None:
    document = Document()
    style_base(document)

    title = document.add_paragraph()
    title.alignment = WD_ALIGN_PARAGRAPH.CENTER
    run = title.add_run("Страницы мобильного приложения «Пульс»")
    run.bold = True
    run.font.size = Pt(20)
    run.font.name = "Times New Roman"
    run.font.color.rgb = ACCENT

    subtitle = document.add_paragraph()
    subtitle.alignment = WD_ALIGN_PARAGRAPH.CENTER
    sub = subtitle.add_run("ПРИк-223 · список маршрутов и прототипы представлений")
    sub.font.size = Pt(12)
    sub.font.color.rgb = MUTED

    add_heading(document, "1. Общие сведения", 1)
    document.add_paragraph(
        "Серверная часть приложения «Пульс» — проект на Django 5.2 с Django REST "
        "Framework. Мобильный клиент (React Native) получает данные из JSON API по "
        "адресу /api/, а корень сайта отдаёт серверные прототипы экранов: каждый "
        "маршрут возвращает HTML-страницу с назначением экрана, схемой интерфейса "
        "и списком методов API."
    )
    document.add_paragraph(
        "Все маршруты описаны в одном реестре pages/registry.py, поэтому адрес, "
        "представление и описание страницы не могут разойтись. Ниже — полный "
        "список страниц."
    )

    add_heading(document, "2. Список страниц", 1)

    headers = ["№", "Страница", "Адрес", "Представление", "Описание", "API"]
    table = document.add_table(rows=1, cols=len(headers))
    table.style = "Table Grid"
    table.alignment = WD_TABLE_ALIGNMENT.CENTER
    table.autofit = False

    widths = [Cm(0.8), Cm(3.6), Cm(4.6), Cm(4.8), Cm(8.4), Cm(4.0)]
    for index, width in enumerate(widths):
        table.columns[index].width = width
    header_cells = table.rows[0].cells
    for index, text in enumerate(headers):
        header_cells[index].text = ""
        paragraph = header_cells[index].paragraphs[0]
        run = paragraph.add_run(text)
        run.bold = True
        run.font.size = Pt(9.5)
        run.font.name = "Times New Roman"
        shade(header_cells[index], "E7EDFF")
        header_cells[index].width = widths[index]

    for number, page in enumerate(PAGES, start=1):
        cells = table.add_row().cells
        values = [
            str(number),
            page.title_ru,
            page.path,
            page.view,
            page.description,
            page.api,
        ]
        for index, value in enumerate(values):
            cells[index].text = ""
            paragraph = cells[index].paragraphs[0]
            run = paragraph.add_run(value)
            run.font.size = Pt(9)
            run.font.name = "Times New Roman"
            if index == 1:
                run.bold = True
            if index in (2, 3, 5):
                run.font.name = "Consolas"
                run.font.size = Pt(8.5)
                run.font.color.rgb = MUTED
            cells[index].width = widths[index]

    add_heading(document, "3. Как устроены прототипы", 1)
    document.add_paragraph(
        "Каждое представление в pages/views.py — тонкая обёртка над общим "
        "шаблоном pages/page.html. Шаблон показывает заголовок, адрес, имя "
        "представления, описание, схему экрана (набор блоков) и методы API, "
        "которые этот экран использует. Навигация по всем страницам строится "
        "из того же реестра через context processor."
    )
    document.add_paragraph(
        "Страница «Список страниц» (/) — таблица всех маршрутов, а страницы с "
        "параметрами (например, /chat/<int:chat_id>/) принимают идентификатор и "
        "показывают его в карточке прототипа."
    )

    add_heading(document, "4. Запуск и проверка", 1)
    for line in [
        "python manage.py migrate",
        "python manage.py seed_demo",
        "python manage.py runserver 0.0.0.0:8000",
        "python manage.py test pages  — 6 тестов маршрутов",
        "python manage.py test — 56 тестов проекта",
    ]:
        paragraph = document.add_paragraph(style="List Bullet")
        run = paragraph.add_run(line)
        run.font.name = "Consolas"
        run.font.size = Pt(9.5)

    add_heading(document, "5. Структура проекта", 1)
    for line in [
        "backend/config/ — настройки, корневые маршруты",
        "backend/api/ — модели, DRF-сериализаторы, API, тесты",
        "backend/pages/ — реестр страниц, прототипы и шаблоны",
        "mobile/ — клиент React Native",
        "docs/pages.md — эта таблица в Markdown",
    ]:
        paragraph = document.add_paragraph(style="List Bullet")
        run = paragraph.add_run(line)
        run.font.size = Pt(10)

    OUT.parent.mkdir(parents=True, exist_ok=True)
    document.save(OUT)
    print("saved", OUT, OUT.stat().st_size, "bytes")


if __name__ == "__main__":
    main()
