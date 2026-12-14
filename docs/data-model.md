# Модель данных · 数据模型

SQLite, семь таблиц. Схема рассчитана на курсовой проект: одна пара пользователей —
ровно один чат, история хранится в `Message`; для групп добавлены три отдельные таблицы.

SQLite，共 7 张表。课程项目采用如下设计：每对用户只有一个聊天，历史消息存在
`Message`；群聊另用三张表。

## User (`api_user`) · 用户

Наследует `AbstractUser` (логин = username), добавлены публичные поля профиля.

继承 `AbstractUser`（登录名 = username），新增公开资料字段。

| Поле · 字段 | Тип · 类型 | Примечание · 说明 |
| --- | --- | --- |
| username | char(150) | Уникальный, 3–32 символа `[A-Za-z0-9_.]` (проверка при регистрации) · 唯一，3–32 位 `[A-Za-z0-9_.]` |
| password | char(128) | PBKDF2-хеш Django · Django PBKDF2 哈希 |
| nickname | char(40) | Отображаемое имя, может быть пустым · 显示名，可为空 |
| bio | char(160) | «О себе» · 个人简介 |
| avatar_color | char(7) | `#RRGGBB`, назначается при регистрации · 注册时分配 |
| last_seen | datetime | Обновляется при каждом API-запросе (не чаще раза в 20 с) · 每次 API 请求更新（最多 20 秒一次） |

Производные (не хранятся): `display_name` (= nickname или username), `initials`,
`is_online` (`now - last_seen < 70 с`).

派生字段（不存储）：`display_name`（昵称或用户名）、`initials`、`is_online`
（`now - last_seen < 70 秒`）。

## Contact · 联系人

| Поле · 字段 | Тип · 类型 | Примечание · 说明 |
| --- | --- | --- |
| owner | FK User | Владелец записи · 记录所有者 |
| person | FK User | Контакт · 联系人 |
| created_at | datetime | |

Ограничения: `unique(owner, person)`, `owner <> person`.
Добавление создаёт **две** записи (A→B и B→A), поэтому адресная книга симметрична.
При первом сообщении или открытии чата контакты создаются автоматически.

约束：`unique(owner, person)`、`owner <> person`。
添加联系人会写入**两条**记录（A→B 和 B→A），通讯录因此双向对称。
第一次发消息或打开聊天时会自动补全联系人。

## Chat · 单聊

| Поле · 字段 | Тип · 类型 | Примечание · 说明 |
| --- | --- | --- |
| user_a | FK User | Всегда меньший id · 总是较小的 id |
| user_b | FK User | Всегда больший id · 总是较大的 id |
| created_at | datetime | |
| typing_a_at / typing_b_at | datetime null | Отметка «печатает» для участника · 该成员的“正在输入”时间 |

Ограничения: `unique(user_a, user_b)`, `user_a < user_b`.
Канонический порядок гарантирует единственность пары: `Chat.between(a, b)` сортирует
участников и делает `get_or_create`.

约束：`unique(user_a, user_b)`、`user_a < user_b`。
规范顺序保证每对用户只有一个聊天：`Chat.between(a, b)` 先排序再 `get_or_create`。

## Message · 消息

| Поле · 字段 | Тип · 类型 | Примечание · 说明 |
| --- | --- | --- |
| chat | FK Chat | `related_name="messages"` |
| sender | FK User | Автор · 发送者 |
| text | text | 1–4000 символов после `strip()` · `strip()` 后 1–4000 字符 |
| created_at | datetime | Индекс, авто · 自动生成，带索引 |
| read_at | datetime null | `NULL` = не прочитано получателем · `NULL` = 接收方未读 |

Индексы: `(chat, id)` для пагинации и `(chat, read_at)` для подсчёта непрочитанных.

索引：`(chat, id)` 用于分页，`(chat, read_at)` 用于未读计数。

## Group / GroupMember / GroupMessage · 群聊

Простые групповые чаты: отдельные таблицы, личные чаты (`Chat`) не затрагиваются.

简单的群聊：使用独立表，不影响单聊（`Chat`）。

### Group · 群

| Поле · 字段 | Тип · 类型 | Примечание · 说明 |
| --- | --- | --- |
| title | char(60) | Название · 群名 |
| avatar_color | char(7) | Цвет аватара, детерминирован по названию · 由群名决定的头像色 |
| owner | FK User | Создатель; только он меняет название и удаляет группу · 群主；仅他可改名和解散 |
| created_at | datetime | |

### GroupMember · 群成员

| Поле · 字段 | Тип · 类型 | Примечание · 说明 |
| --- | --- | --- |
| group | FK Group | |
| user | FK User | |
| joined_at | datetime | |
| last_read_message_id | bigint | Указатель прочтения; 0 = ничего не прочитано · 已读指针；0 表示没有已读 |

Ограничение `unique(group, user)`. Непрочитанные = сообщения с
`id > last_read_message_id` и `sender != user`. `readCount` сообщения = число
участников с `last_read_message_id >= message.id` (создатель при отправке сам
двигает указатель).

约束 `unique(group, user)`。未读 = `id > last_read_message_id` 且 `sender != user`
的消息。某条消息的 `readCount` = `last_read_message_id >= message.id` 的成员数
（群主发送时会自己移动指针）。

### GroupMessage · 群消息

| Поле · 字段 | Тип · 类型 | Примечание · 说明 |
| --- | --- | --- |
| group | FK Group | |
| sender | FK User | |
| text | text | 1–4000 символов · 1–4000 字符 |
| created_at | datetime | Индекс `(group, id)` · 索引 |

Роли: создатель (`owner`) может переименовать и удалить группу; участник может выйти.
Создатель выйти не может — только удалить группу.

角色：群主（`owner`）可以改名和解散；成员可以退群。群主不能退群，只能解散。

## Связи · 关系

```
User 1 ──< Contact >── 1 User
User 1 ──< Chat    >── 1 User      (user_a < user_b, уникально)
Chat 1 ──< Message >── 1 User      (sender)

User 1 ──< Group          >── 1 User   (owner)
Group 1 ──< GroupMember   >── 1 User
Group 1 ──< GroupMessage  >── 1 User   (sender)
```

## Производные значения · 派生值

- **Непрочитанные** в чате: `Message.objects.filter(chat=..., read_at__isnull=True).exclude(sender=me).count()`
  · 单聊未读数。
- **Последнее сообщение**: `Message.objects.filter(chat=...).order_by("-id").first()`
  · 最后一条消息。
- **`peerReadUpTo`**: максимальный id моих сообщений с `read_at != NULL` — клиент по нему рисует `✓✓`
  · 我已读消息的最大 id，客户端据此画 `✓✓`。

## Удаление · 删除

- `DELETE /api/contacts/{id}/` удаляет обе записи Contact и сам Chat (каскадно — сообщения).
  删除两条 Contact 记录和对应 Chat（消息级联删除）。
- `DELETE /api/messages/{id}/` — только автор, только своё сообщение.
  仅作者可删除自己的消息。
- Удаление пользователя каскадно удаляет контакты, чаты и сообщения (FK `on_delete=CASCADE`).
  删除用户会级联删除联系人、聊天和消息。
