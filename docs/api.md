# API 参考

基础地址：`http://<host>:8000/api`
认证：`Authorization: Token <token>`（注册/登录/健康检查除外）
请求与响应均为 camelCase JSON。

## 认证

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| POST | `/auth/register/` | 注册并直接返回 Token |
| POST | `/auth/login/` | 登录 |
| POST | `/auth/logout/` | 删除当前 Token |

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

## 个人资料

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| GET | `/me/` | 当前用户 + 统计（contacts / chats / unread） |
| PATCH | `/me/` | 修改昵称、简介、头像色 |
| POST | `/me/password/` | 修改密码，返回**新** Token（旧 Token 失效） |

```json
// PATCH /me/
{ "nickname": "Анна С.", "bio": "Дизайнер", "avatarColor": "#E45C9A" }

// POST /me/password/
{ "oldPassword": "demo12345", "newPassword": "AnotherPass!77" }
// 200 -> { "token": "new-token" }
```

## 联系人

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| GET | `/users/search/?q=` | 按用户名/昵称搜索（≥2 字符），返回 `isContact` |
| GET | `/contacts/` | 我的联系人，按显示名排序 |
| POST | `/contacts/` | 添加联系人（自动双向）`{ "userId": 3 }` |
| DELETE | `/contacts/{userId}/` | 删除联系人，同时删除会话与消息 |

## 聊天

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| GET | `/chats/` | 会话列表（`otherUser`、`lastMessage`、`unreadCount`、`peerTyping`） |
| POST | `/chats/` | 打开/创建会话 `{ "userId": 3 }`，201 新建 / 200 已存在 |
| GET | `/chats/{id}/` | 单个会话 |
| GET | `/chats/{id}/messages/?limit=30&beforeId=` | 历史消息（向前分页，`hasMore`） |
| POST | `/chats/{id}/messages/` | 发送消息 `{ "text": "..." }` |
| DELETE | `/messages/{messageId}/` | 删除自己的消息（对方删除返回 403） |
| POST | `/chats/{id}/read/` | 把对方消息标为已读，返回 `{ "marked": 2 }` |
| POST | `/chats/{id}/typing/` | 上报“正在输入”（6 秒有效） |
| GET | `/chats/{id}/sync/?afterId=N` | **轮询主接口**（见下） |

### sync 响应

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

- `messages`：`id > afterId` 的新消息（单次最多 100 条）。
- `peerTyping`：对方最近 6 秒内是否上报过输入。
- `peerReadUpTo`：对方已读的**我的**消息最大 id，用于把 `✓` 升级为 `✓✓`。
- `peerLastSeen`：在线状态（70 秒内有请求即在线）。

## 群聊

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| GET | `/groups/` | 我的群列表（`lastMessage`、`unreadCount`、`memberCount`） |
| POST | `/groups/` | 新建群 `{ "title": "Проект", "memberIds": [2,3] }`，至少 1 人、最多 50 人 |
| GET | `/groups/{id}/` | 群详情（含 `members`） |
| PATCH | `/groups/{id}/` | 改群名（仅创建者） |
| DELETE | `/groups/{id}/` | 解散群（仅创建者） |
| POST | `/groups/{id}/leave/` | 退群（创建者不可退，只能解散） |
| GET | `/groups/{id}/messages/?limit=30&beforeId=` | 群消息分页 |
| POST | `/groups/{id}/messages/` | 发群消息 `{ "text": "..." }` |
| POST | `/groups/{id}/read/` | 标记已读，返回 `{ "marked": n }` |
| GET | `/groups/{id}/sync/?afterId=` | 增量同步（`messages` + `memberCount`） |

群消息字段比私聊多：`senderName`、`senderInitials`、`senderColor`、`readCount`（已读人数，含发送者）。
已读状态用每个成员的 `last_read_message_id` 表示，`readCount` = 已读指针 ≥ 该消息 id 的成员数。

```json
{
  "id": 1, "group_id": 1, "sender_id": 2,
  "sender_name": "Иван Петров", "sender_initials": "ИП", "sender_color": "#4C6FFF",
  "text": "Привет, команда", "created_at": "...", "read_count": 2, "mine": true
}
```

## 其他

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| GET | `/health/` | 健康检查，返回用户/消息数量 |

## 错误格式

DRF 校验错误会被 camel-case 渲染器转换：

```json
{ "username": ["Такое имя уже занято"] }
{ "detail": ["Неверное имя пользователя или пароль"] }
```

客户端统一用 `apiErrorMessage()` 取第一条可读文案。
