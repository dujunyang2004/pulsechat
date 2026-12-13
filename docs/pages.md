# Страницы приложения и маршруты

Прототипы экранов мобильного приложения «Пульс» на Django. JSON API для
клиента остаётся по адресу `/api/`, а корень сайта отдаёт серверные
прототипы страниц (для документации и защиты проекта).

- Запуск: `python manage.py runserver 0.0.0.0:8000`
- Список страниц: <http://127.0.0.1:8000/>
- API: <http://127.0.0.1:8000/api/health/>

## Маршруты

| № | Страница | Адрес | Представление | Описание | API |
| --- | --- | --- | --- | --- | --- |
| 1 | Список страниц | `/` | `pages.views.index` | Служебная страница со всеми маршрутами | — |
| 2 | Вход | `/login/` | `pages.views.login_view` | Вход по имени и паролю | `POST /api/auth/login/` |
| 3 | Регистрация | `/register/` | `pages.views.register_view` | Создание аккаунта | `POST /api/auth/register/` |
| 4 | Чаты | `/chats/` | `pages.views.chats_view` | Личные чаты и группы, поиск, непрочитанные | `GET /api/chats/`, `GET /api/groups/` |
| 5 | Переписка | `/chat/<int:chat_id>/` | `pages.views.chat_view` | История личного чата, статусы сообщений | `GET/POST /api/chats/{id}/messages/` |
| 6 | Контакты | `/contacts/` | `pages.views.contacts_view` | Адресная книга с группировкой по буквам | `GET /api/contacts/` |
| 7 | Поиск людей | `/search/` | `pages.views.search_view` | Поиск по имени или `@username` | `GET /api/users/search/?q=` |
| 8 | Мой профиль | `/profile/` | `pages.views.profile_view` | Свой профиль и статистика | `GET /api/me/` |
| 9 | Профиль контакта | `/user/<str:username>/` | `pages.views.user_view` | Профиль другого пользователя | `DELETE /api/contacts/{id}/` |
| 10 | Редактирование профиля | `/profile/edit/` | `pages.views.profile_edit_view` | Никнейм, описание, цвет аватара | `PATCH /api/me/` |
| 11 | Смена пароля | `/password/` | `pages.views.password_view` | Текущий и новый пароль | `POST /api/me/password/` |
| 12 | Настройки | `/settings/` | `pages.views.settings_view` | Тема, профиль, выход | `GET /api/me/` |
| 13 | Новая группа | `/group/new/` | `pages.views.new_group_view` | Название и выбор участников | `POST /api/groups/` |
| 14 | Групповой чат | `/group/<int:group_id>/` | `pages.views.group_chat_view` | Групповая переписка | `GET/POST /api/groups/{id}/messages/` |
| 15 | О группе | `/group/<int:group_id>/info/` | `pages.views.group_info_view` | Участники, переименование, выход | `GET/PATCH/DELETE /api/groups/{id}/` |
| 16 | О приложении | `/about/` | `pages.views.about_view` | Версия и стек проекта | — |

## Как устроено

- `pages/registry.py` — единственный источник правды: заголовок, адрес,
  представление, описание, блоки схемы и связанные методы API.
- `pages/views.py` — прототипы представлений; каждый возвращает общий шаблон с
  описанием экрана и схемой.
- `pages/urls.py` — маршруты с именами (`page-login`, `page-chat`, …).
- `pages/templates/pages/` — `base.html` (навигация и стили), `index.html`
  (таблица маршрутов), `page.html` (карточка прототипа).
- `pages/context_processors.py` — навигация по всем страницам в каждом шаблоне.

## Проверка

```bash
python manage.py test pages      # 6 тестов: индексы, все маршруты, 404, API
```

Прототипы возвращают HTML-схему экрана, а не рабочий интерфейс: реальный клиент —
мобильное приложение React Native, которое работает с `/api/`.
