# Справочник API · API 参考

Базовый адрес: `http://<host>:8000/api`
Аутентификация: `Authorization: Token <token>` (кроме регистрации, входа и health).
Запросы и ответы — JSON в camelCase.

基础地址：`http://<host>:8000/api`
认证：`Authorization: Token <token>`（注册/登录/健康检查除外）
请求与响应均为 camelCase JSON。

## Аутентификация · 认证

| Метод · 方法 | Путь · 路径 | Описание · 说明 |
| --- | --- | --- |
| POST | `/auth/register/` | Регистрация и сразу Token · 注册并直接返回 Token |
| POST | `/auth/login/` | Вход · 登录 |
| POST | `/auth/logout/` | Удалить текущий Token · 删除当前 Token |

```json
// POST /auth/register/
{ "username": "ivan_petrov", "password": "StrongPass!42", "nickname": "Иван Петров" }

// 201
{
  "token": "1a2b...",
  "user": {
    "id": 2, "username": "ivan_petrov", "nickname": "Иван Петров",
    "name": "Иван Петров", "bio": "", "avatarColor": "#4C6FFF",
    "initials": "ИП", "isOnline": true, "lastSeen": "2026-12-12T18:00:00Z"
  }
}
```

## Профиль · 个人资料

| Метод · 方法 | Путь · 路径 | Описание · 说明 |
| --- | --- | --- |
| GET | `/me/` | Текущий пользователь + статистика (contacts / chats / unread) · 当前用户 + 统计 |
| PATCH | `/me/` | Изменить никнейм, описание, цвет аватара · 修改昵称、简介、头像色 |
| POST | `/me/password/` | Сменить пароль, вернуть **новый** Token (старый перестаёт работать) · 改密码，返回新 Token（旧 Token 失效） |

```json
// PATCH /me/
{ "nickname": "Анна С.", "bio": "Дизайнер", "avatarColor": "#E45C9A" }

// POST /me/password/
{ "oldPassword": "demo12345", "newPassword": "AnotherPass!77" }
// 200 -> { "token": "new-token" }
```

## Контакты · 联系人

| Метод · 方法 | Путь · 路径 | Описание · 说明 |
| --- | --- | --- |
| GET | `/users/search/?q=` | Поиск по username/имени (≥2 символа), возвращает `isContact` · 按用户名/姓名搜索，返回 `isContact` |
| GET | `/contacts/` | Мои контакты, сортировка по отображаемому имени · 我的联系人，按显示名排序 |
| POST | `/contacts/` | Добавить контакт (автоматически двусторонний) `{ "userId": 3 }` · 添加联系人（自动双向） |
| DELETE | `/contacts/{userId}/` | Удалить контакт вместе с чатом и сообщениями · 删除联系人，同时删除会话与消息 |

## Чаты · 聊天

| Метод · 方法 | Путь · 路径 | Описание · 说明 |
| --- | --- | --- |
| GET | `/chats/` | Список чатов (`otherUser`, `lastMessage`, `unreadCount`, `peerTyping`) · 会话列表 |
| POST | `/chats/` | Открыть/создать чат `{ "userId": 3 }`, 201 — новый, 200 — уже есть · 打开/创建会话 |
| GET | `/chats/{id}/` | Один чат · 单个会话 |
| GET | `/chats/{id}/messages/?limit=30&beforeId=` | История (пагинация назад, `hasMore`) · 历史消息（向前分页） |
| POST | `/chats/{id}/messages/` | Отправить сообщение `{ "text": "..." }` · 发送消息 |
| DELETE | `/messages/{messageId}/` | Удалить своё сообщение (чужое — 403) · 删除自己的消息（对方删除返回 403） |
| POST | `/chats/{id}/read/` | Отметить чужие сообщения прочитанными, ответ `{ "marked": 2 }` · 标记已读 |
| POST | `/chats/{id}/typing/` | Отправить «печатает» (действует 6 секунд) · 上报“正在输入”（6 秒有效） |
| GET | `/chats/{id}/sync/?afterId=N` | **Основной эндпоинт опроса** (см. ниже) · **轮询主接口**（见下） |

### Ответ sync · sync 响应

```json
{
  "messages": [ { "id": 21, "chatId": 1, "senderId": 2, "text": "Привет",
                  "createdAt": "...", "readAt": null, "status": "sent", "mine": false } ],
  "hasMore": false,
  "peerTyping": true,
  "peerLastSeen": "2026-12-12T18:00:03Z",
  "peerReadUpTo": 20,
  "serverTime": "2026-12-12T18:00:05Z"
}
```

- `messages` — новые сообщения с `id > afterId` (не более 100 за запрос) · `id > afterId` 的新消息（单次最多 100 条）。
- `peerTyping` — собеседник отправлял «печатает» за последние 6 секунд · 对方最近 6 秒内是否上报过输入。
- `peerReadUpTo` — максимальный id моих сообщений, прочитанных собеседником; клиент по нему меняет `✓` на `✓✓` · 对方已读的我的消息最大 id，用于把 `✓` 升级为 `✓✓`。
- `peerLastSeen` — статус присутствия (онлайн, если запрос был за последние 70 секунд) · 在线状态（70 秒内有请求即在线）。

## Группы · 群聊

| Метод · 方法 | Путь · 路径 | Описание · 说明 |
| --- | --- | --- |
| GET | `/groups/` | Мои группы (`lastMessage`, `unreadCount`, `memberCount`) · 我的群列表 |
| POST | `/groups/` | Создать группу `{ "title": "Проект", "memberIds": [2,3] }`, от 1 до 50 человек · 新建群，至少 1 人、最多 50 人 |
| GET | `/groups/{id}/` | Детали группы (включая `members`) · 群详情（含 `members`） |
| PATCH | `/groups/{id}/` | Переименовать (только создатель) · 改群名（仅创建者） |
| DELETE | `/groups/{id}/` | Удалить группу (только создатель) · 解散群（仅创建者） |
| POST | `/groups/{id}/leave/` | Выйти (создатель не может, только удалить) · 退群（创建者不可退，只能解散） |
| GET | `/groups/{id}/messages/?limit=30&beforeId=` | Пагинация сообщений группы · 群消息分页 |
| POST | `/groups/{id}/messages/` | Отправить сообщение `{ "text": "..." }` · 发群消息 |
| POST | `/groups/{id}/read/` | Отметить прочитанным, ответ `{ "marked": n }` · 标记已读 |
| GET | `/groups/{id}/sync/?afterId=` | Инкрементальная синхронизация (`messages` + `memberCount`) · 增量同步 |

Поля сообщения группы шире, чем в личном чате: `senderName`, `senderInitials`,
`senderColor`, `readCount` (число прочитавших, включая автора). Прочтение хранится
в `last_read_message_id` у каждого участника; `readCount` — число участников с
указателем ≥ id сообщения.

群消息字段比私聊多：`senderName`、`senderInitials`、`senderColor`、`readCount`
（已读人数，含发送者）。已读状态用每个成员的 `last_read_message_id` 表示，
`readCount` = 已读指针 ≥ 该消息 id 的成员数。

```json
{
  "id": 1, "group_id": 1, "sender_id": 2,
  "sender_name": "Иван Петров", "sender_initials": "ИП", "sender_color": "#4C6FFF",
  "text": "Привет, команда", "created_at": "...", "read_count": 2, "mine": true
}
```

## Прочее · 其他

| Метод · 方法 | Путь · 路径 | Описание · 说明 |
| --- | --- | --- |
| GET | `/health/` | Проверка доступности, число пользователей и сообщений · 健康检查，返回用户/消息数量 |

## Формат ошибок · 错误格式

Ошибки валидации DRF преобразуются camel-case-рендерером:

DRF 校验错误会被 camel-case 渲染器转换：

```json
{ "username": ["Такое имя уже занято"] }
{ "detail": ["Неверное имя пользователя или пароль"] }
```

Клиент берёт первую читаемую строку через `apiErrorMessage()`.

客户端统一用 `apiErrorMessage()` 取第一条可读文案。
