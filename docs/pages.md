# Страницы приложения и маршруты · 页面与路由

Прототипы экранов мобильного приложения «Пульс» на Django. JSON API для клиента
остаётся по адресу `/api/`, а корень сайта отдаёт серверные прототипы страниц
(для документации и защиты проекта).

Django 版移动应用「Пульс」的页面原型。客户端使用的 JSON API 仍在 `/api/`，
网站根地址提供页面原型（用于文档和答辩）。

- Запуск / 启动: `python manage.py runserver 0.0.0.0:8000`
- Список страниц / 页面清单: <http://127.0.0.1:8000/>
- API: <http://127.0.0.1:8000/api/health/>

## Маршруты · 路由

| № | Страница · 页面 | Адрес | Представление | Описание · 说明 | API |
| --- | --- | --- | --- | --- | --- |
| 1 | Список страниц · 页面清单 | `/` | `pages.views.index` | Служебная страница со всеми маршрутами · 包含全部路由的辅助页面 | — |
| 2 | Вход · 登录 | `/login/` | `pages.views.login_view` | Вход по имени и паролю · 用户名密码登录 | `POST /api/auth/login/` |
| 3 | Регистрация · 注册 | `/register/` | `pages.views.register_view` | Создание аккаунта · 创建账号 | `POST /api/auth/register/` |
| 4 | Чаты · 聊天 | `/chats/` | `pages.views.chats_view` | Личные чаты и группы, поиск, непрочитанные · 单聊与群聊、搜索、未读 | `GET /api/chats/`, `GET /api/groups/` |
| 5 | Переписка · 对话 | `/chat/<int:chat_id>/` | `pages.views.chat_view` | История личного чата, статусы сообщений · 单聊历史与消息状态 | `GET/POST /api/chats/{id}/messages/` |
| 6 | Контакты · 联系人 | `/contacts/` | `pages.views.contacts_view` | Адресная книга с группировкой по буквам · 按字母分组的通讯录 | `GET /api/contacts/` |
| 7 | Поиск людей · 找人 | `/search/` | `pages.views.search_view` | Поиск по имени или `@username` · 按姓名或用户名搜索 | `GET /api/users/search/?q=` |
| 8 | Мой профиль · 我的资料 | `/profile/` | `pages.views.profile_view` | Свой профиль и статистика · 自己的资料与统计 | `GET /api/me/` |
| 9 | Профиль контакта · 联系人资料 | `/user/<str:username>/` | `pages.views.user_view` | Профиль другого пользователя · 其他用户的资料 | `DELETE /api/contacts/{id}/` |
| 10 | Редактирование профиля · 编辑资料 | `/profile/edit/` | `pages.views.profile_edit_view` | Никнейм, описание, цвет аватара · 昵称、简介、头像色 | `PATCH /api/me/` |
| 11 | Смена пароля · 修改密码 | `/password/` | `pages.views.password_view` | Текущий и новый пароль · 当前密码与新密码 | `POST /api/me/password/` |
| 12 | Настройки · 设置 | `/settings/` | `pages.views.settings_view` | Тема, профиль, выход · 主题、资料、退出 | `GET /api/me/` |
| 13 | Новая группа · 新建群聊 | `/group/new/` | `pages.views.new_group_view` | Название и выбор участников · 群名与成员选择 | `POST /api/groups/` |
| 14 | Групповой чат · 群聊 | `/group/<int:group_id>/` | `pages.views.group_chat_view` | Групповая переписка · 群消息 | `GET/POST /api/groups/{id}/messages/` |
| 15 | О группе · 群信息 | `/group/<int:group_id>/info/` | `pages.views.group_info_view` | Участники, переименование, выход · 成员、改名、退群 | `GET/PATCH/DELETE /api/groups/{id}/` |
| 16 | О приложении · 关于 | `/about/` | `pages.views.about_view` | Версия и стек проекта · 版本与技术栈 | — |

## Как устроено · 实现方式

- `pages/registry.py` — единственный источник правды: заголовок, адрес, представление,
  описание, блоки схемы и связанные методы API.
  唯一数据源：标题、地址、视图、说明、示意区块和相关 API。
- `pages/views.py` — прототипы представлений; каждый возвращает общий шаблон с описанием
  экрана и схемой.
  视图原型：每个返回带界面说明和示意图的通用模板。
- `pages/urls.py` — маршруты с именами (`page-login`, `page-chat`, …).
  带名称的路由。
- `pages/templates/pages/` — `base.html` (навигация и стили), `index.html`
  (таблица маршрутов), `page.html` (карточка прототипа).
  模板：`base.html`（导航与样式）、`index.html`（路由表）、`page.html`（原型卡片）。
- `pages/context_processors.py` — навигация по всем страницам в каждом шаблоне.
  在每个模板中提供全站导航。

## Проверка · 检查

```bash
python manage.py test pages      # 9 тестов: индексы, все маршруты, 404, API
```

Прототипы возвращают HTML-схему экрана, а не рабочий интерфейс: реальный клиент —
мобильное приложение на React Native, которое работает с `/api/`.

原型返回的是界面 HTML 示意图，不是可用界面；真正的客户端是 React Native 应用，
它使用 `/api/` 接口。
