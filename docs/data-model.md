# Модель данных

SQLite, четыре таблицы. Схема рассчитана на курс-проект: одна пара пользователей —
ровно один чат, история хранится в `Message`.

## User (`api_user`)

Наследует `AbstractUser` (логин = username), добавлены публичные поля профиля.

| Поле | Тип | Примечание |
| --- | --- | --- |
| username | char(150) | уникальный, 3–32 символа `[A-Za-z0-9_.]` (валидация при регистрации) |
| password | char(128) | PBKDF2-хеш Django |
| nickname | char(40) | отображаемое имя, может быть пустым |
| bio | char(160) | «о себе» |
| avatar_color | char(7) | `#RRGGBB`, назначается при регистрации |
| last_seen | datetime | обновляется при каждом API-запросе (не чаще раза в 20 с) |

Производные (не хранятся): `display_name` (= nickname или username), `initials`, `is_online`
(`now - last_seen < 70 с`).

## Contact

| Поле | Тип | Примечание |
| --- | --- | --- |
| owner | FK User | владелец записи |
| person | FK User | контакт |
| created_at | datetime | |

Ограничения: `unique(owner, person)`, `owner <> person`.
Добавление создаёт **две** записи (A→B и B→A), поэтому адресная книга симметрична.
При первом сообщении/открытии чата контакты создаются автоматически.

## Chat

| Поле | Тип | Примечание |
| --- | --- | --- |
| user_a | FK User | всегда меньший id |
| user_b | FK User | всегда больший id |
| created_at | datetime | |
| typing_a_at / typing_b_at | datetime null | отметка «печатает» для соответствующего участника |

Ограничения: `unique(user_a, user_b)`, `user_a < user_b`.
Канонический порядок гарантирует единственность пары: `Chat.between(a, b)` сортирует
участников и делает `get_or_create`.

## Message

| Поле | Тип | Примечание |
| --- | --- | --- |
| chat | FK Chat | `related_name="messages"` |
| sender | FK User | автор |
| text | text | 1–4000 символов после `strip()` |
| created_at | datetime | индекс, авто |
| read_at | datetime null | `NULL` = не прочитано получателем |

Индексы: `(chat, id)` для пагинации и `(chat, read_at)` для подсчёта непрочитанных.

## Group / GroupMember / GroupMessage

Простые групповые чаты: отдельные таблицы, личные чаты (`Chat`) не затрагиваются.

### Group

| Поле | Тип | Примечание |
| --- | --- | --- |
| title | char(60) | название |
| avatar_color | char(7) | цвет аватара, детерминирован по названию |
| owner | FK User | создатель; только он меняет название и удаляет группу |
| created_at | datetime | |

### GroupMember

| Поле | Тип | Примечание |
| --- | --- | --- |
| group | FK Group | |
| user | FK User | |
| joined_at | datetime | |
| last_read_message_id | bigint | указатель прочтения; 0 = ничего не прочитано |

Ограничение `unique(group, user)`. Непрочитанные = сообщения с `id > last_read_message_id`
и `sender != user`. `readCount` сообщения = число участников с
`last_read_message_id >= message.id` (создатель при отправке сам двигает указатель).

### GroupMessage

| Поле | Тип | Примечание |
| --- | --- | --- |
| group | FK Group | |
| sender | FK User | |
| text | text | 1–4000 символов |
| created_at | datetime | индекс `(group, id)` |

Роли: создатель (`owner`) может переименовать и удалить группу; участник может выйти.
Создатель выйти не может — только удалить группу.

## Связи

```
User 1 ──< Contact >── 1 User
User 1 ──< Chat    >── 1 User      (user_a < user_b, уникально)
Chat 1 ──< Message >── 1 User      (sender)

User 1 ──< Group          >── 1 User   (owner)
Group 1 ──< GroupMember   >── 1 User
Group 1 ──< GroupMessage  >── 1 User   (sender)
```

## Производные значения

- **Непрочитанные** в чате: `Message.objects.filter(chat=..., read_at__isnull=True).exclude(sender=me).count()`
- **Последнее сообщение**: `Message.objects.filter(chat=...).order_by("-id").first()`
- **`peerReadUpTo`**: максимальный id моих сообщений с `read_at != NULL` — клиент по нему рисует `✓✓`.

## Удаление

- `DELETE /api/contacts/{id}/` удаляет обе записи Contact и сам Chat (каскадно — сообщения).
- `DELETE /api/messages/{id}/` — только автор, только своё сообщение.
- Удаление пользователя каскадно удаляет контакты, чаты и сообщения (FK `on_delete=CASCADE`).
