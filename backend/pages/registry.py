"""Registry of the app's screens used by the web prototypes.

One entry per screen of the mobile app. The same data feeds the page index,
the navigation bar and the placeholder views, so a route cannot drift away
from its description.
"""

from dataclasses import dataclass


@dataclass(frozen=True)
class Page:
    key: str
    title_ru: str
    title_zh: str
    url_name: str
    path: str
    view: str
    description: str
    blocks: tuple[str, ...]
    api: str
    sample: tuple = ()


PAGES: tuple[Page, ...] = (
    Page(
        key="index",
        title_ru="Список страниц",
        title_zh="页面清单",
        url_name="page-index",
        path="/",
        view="pages.views.index",
        description=(
            "Служебная страница: все маршруты приложения, их адреса, "
            "представления и соответствующие методы API."
        ),
        blocks=("Заголовок", "Таблица маршрутов", "Ссылки на прототипы"),
        api="—",
    ),
    Page(
        key="login",
        title_ru="Вход",
        title_zh="登录",
        url_name="page-login",
        path="/login/",
        view="pages.views.login_view",
        description=(
            "Экран входа: имя пользователя и пароль, кнопка «Войти», "
            "ссылка на регистрацию и настройки сервера."
        ),
        blocks=("Логотип", "Поле «Имя пользователя»", "Поле «Пароль»", "Кнопка «Войти»", "Ссылка «Создать аккаунт»"),
        api="POST /api/auth/login/",
    ),
    Page(
        key="register",
        title_ru="Регистрация",
        title_zh="注册",
        url_name="page-register",
        path="/register/",
        view="pages.views.register_view",
        description=(
            "Создание аккаунта: имя пользователя, никнейм, пароль и его "
            "подтверждение, проверка правил и автоматический вход."
        ),
        blocks=("Поле «Имя пользователя»", "Поле «Никнейм»", "Пароль", "Повтор пароля", "Кнопка «Зарегистрироваться»"),
        api="POST /api/auth/register/",
    ),
    Page(
        key="chats",
        title_ru="Чаты",
        title_zh="聊天",
        url_name="page-chats",
        path="/chats/",
        view="pages.views.chats_view",
        description=(
            "Главный экран: личные чаты и группы, поиск, последнее сообщение, "
            "время, счётчик непрочитанных."
        ),
        blocks=("Заголовок «Чаты»", "Поиск", "Список чатов и групп", "Нижняя навигация"),
        api="GET /api/chats/ · GET /api/groups/",
    ),
    Page(
        key="chat",
        title_ru="Переписка",
        title_zh="私聊",
        url_name="page-chat",
        path="/chat/<int:chat_id>/",
        view="pages.views.chat_view",
        description=(
            "Личный чат: шапка с собеседником, история сообщений, дата-разделители, "
            "статусы ✓/✓✓, поле ввода."
        ),
        blocks=("Шапка: имя и статус", "Лента сообщений", "Дата-разделитель", "Поле ввода и отправка"),
        api="GET/POST /api/chats/{id}/messages/ · GET /api/chats/{id}/sync/",
        sample=(1,),
    ),
    Page(
        key="contacts",
        title_ru="Контакты",
        title_zh="通讯录",
        url_name="page-contacts",
        path="/contacts/",
        view="pages.views.contacts_view",
        description=(
            "Адресная книга: поиск, группировка по первой букве имени, "
            "индикатор присутствия, переход в профиль."
        ),
        blocks=("Поиск", "Заголовки групп «А», «И», «М»", "Строка контакта"),
        api="GET /api/contacts/",
    ),
    Page(
        key="search",
        title_ru="Поиск людей",
        title_zh="找人",
        url_name="page-search",
        path="/search/",
        view="pages.views.search_view",
        description=(
            "Поиск пользователей по имени или @username, добавление в контакты "
            "или сразу переход к переписке."
        ),
        blocks=("Поле поиска", "Результаты", "Кнопки «Добавить» / «Написать»"),
        api="GET /api/users/search/?q=",
    ),
    Page(
        key="profile",
        title_ru="Мой профиль",
        title_zh="我的资料",
        url_name="page-profile",
        path="/profile/",
        view="pages.views.profile_view",
        description="Свой профиль: аватар, никнейм, описание, статистика, переход к редактированию.",
        blocks=("Аватар", "Имя и @username", "Статистика", "Кнопка «Редактировать»"),
        api="GET /api/me/",
    ),
    Page(
        key="user",
        title_ru="Профиль контакта",
        title_zh="联系人资料",
        url_name="page-user",
        path="/user/<str:username>/",
        view="pages.views.user_view",
        description=(
            "Профиль другого пользователя: аватар, статус присутствия, "
            "описание, кнопки «Написать» и «Удалить контакт»."
        ),
        blocks=("Аватар", "Имя и статус", "Блок «О себе»", "Кнопки действий"),
        api="DELETE /api/contacts/{id}/",
        sample=("anna",),
    ),
    Page(
        key="profile_edit",
        title_ru="Редактирование профиля",
        title_zh="编辑资料",
        url_name="page-profile-edit",
        path="/profile/edit/",
        view="pages.views.profile_edit_view",
        description="Изменение никнейма, описания и цвета аватара.",
        blocks=("Превью аватара", "Палитра цветов", "Поля формы", "Кнопка «Сохранить»"),
        api="PATCH /api/me/",
    ),
    Page(
        key="password",
        title_ru="Смена пароля",
        title_zh="修改密码",
        url_name="page-password",
        path="/password/",
        view="pages.views.password_view",
        description=(
            "Смена пароля: текущий пароль, новый и повтор. После успеха сервер "
            "выдаёт новый токен, остальные устройства выходят."
        ),
        blocks=("Текущий пароль", "Новый пароль", "Повтор", "Кнопка «Обновить»"),
        api="POST /api/me/password/",
    ),
    Page(
        key="settings",
        title_ru="Настройки",
        title_zh="设置",
        url_name="page-settings",
        path="/settings/",
        view="pages.views.settings_view",
        description=(
            "Настройки: карточка профиля, статистика, тема оформления, "
            "о приложении, выход из аккаунта."
        ),
        blocks=("Карточка профиля", "Статистика", "Тема: система/светлая/тёмная", "Кнопка «Выйти»"),
        api="GET /api/me/ · POST /api/auth/logout/",
    ),
    Page(
        key="new_group",
        title_ru="Новая группа",
        title_zh="新建群聊",
        url_name="page-new-group",
        path="/group/new/",
        view="pages.views.new_group_view",
        description="Создание группы: название и выбор участников из контактов.",
        blocks=("Поле «Название»", "Список контактов с чекбоксами", "Счётчик участников", "Кнопка «Создать»"),
        api="POST /api/groups/",
    ),
    Page(
        key="group_chat",
        title_ru="Групповой чат",
        title_zh="群聊",
        url_name="page-group-chat",
        path="/group/<int:group_id>/",
        view="pages.views.group_chat_view",
        description=(
            "Групповая переписка: имя автора над сообщением, счётчик "
            "прочитавших «✓✓ 2/3», участники в шапке."
        ),
        blocks=("Шапка группы", "Лента с именами авторов", "Счётчик прочтений", "Поле ввода"),
        api="GET/POST /api/groups/{id}/messages/",
        sample=(1,),
    ),
    Page(
        key="group_info",
        title_ru="О группе",
        title_zh="群信息",
        url_name="page-group-info",
        path="/group/<int:group_id>/info/",
        view="pages.views.group_info_view",
        description=(
            "Информация о группе: участники, метка создателя, переименование, "
            "выход или удаление группы."
        ),
        blocks=("Аватар группы", "Список участников", "«Переименовать»", "«Выйти» / «Удалить»"),
        api="GET/PATCH/DELETE /api/groups/{id}/",
        sample=(1,),
    ),
    Page(
        key="about",
        title_ru="О приложении",
        title_zh="关于",
        url_name="page-about",
        path="/about/",
        view="pages.views.about_view",
        description="Сведения о приложении: версия, стек, адрес сервера, автор проекта.",
        blocks=("Логотип", "Версия", "Технологии", "Подпись проекта"),
        api="—",
    ),
)

PAGE_BY_KEY: dict[str, Page] = {page.key: page for page in PAGES}
