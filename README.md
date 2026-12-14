# Пульс (PulseChat)

课程项目 **ПРИк-223** 的移动端即时通讯应用：Django REST 后端 + React Native 客户端。
本项目在原文档的 5 个基础页面（登录、联系人、聊天、添加联系人、设置）之上扩展为 **13 个页面**，
并补齐了消息回执、正在输入、未读角标、深色主题、历史分页等真实产品能力。

---

## 功能概览

| 模块 | 能力 |
| --- | --- |
| 认证 | 注册（用户名规则 + 密码强度校验）、登录、Token 认证、改密码后令牌轮换、退出登录 |
| 会话 | 聊天列表（未读角标、最后一条消息、时间、本地搜索）、下拉刷新、5 秒轮询 |
| 聊天 | 消息气泡、日期分隔、`✓/✓✓` 已读回执、对方正在输入、历史分页、长按删除、失败重发、滚动到底部 |
| 群聊 | 新建群（群名 + 勾选联系人）、群消息、发送者名字、`✓✓ 已读人数/总人数`、改群名、退群/解散 |
| 联系人 | 通讯录（按首字母分组、在线状态）、按用户名/昵称搜索、添加/删除联系人 |
| 个人 | 资料页、编辑资料（昵称、简介、头像色）、修改密码、关于页 |
| 体验 | 启动页、深色/浅色/跟随系统、**俄中双语界面**、空态/错误态/离线重试 |

> 实时性说明：后端只允许 5 个依赖，不能引入 Channels/Daphne，因此“实时”用**短轮询**实现
> （聊天页 2.5 秒、列表 5 秒），单次请求同时取回新消息、对方已读位置和输入状态。

---

## 界面预览

真机 / 模拟器实拍（**俄中双语**：短标签用 `Русский · 中文`，说明文字分两行）：

| 登录 | 聊天列表 | 聊天 |
| --- | --- | --- |
| ![](docs/screens/login.png) | ![](docs/screens/chats-light.png) | ![](docs/screens/chat-light.png) |

| 通讯录 | 设置（深色） | 聊天（深色） |
| --- | --- | --- |
| ![](docs/screens/contacts-light.png) | ![](docs/screens/settings-dark.png) | ![](docs/screens/chat-dark.png) |

| 群聊 | 群资料 |
| --- | --- |
| ![](docs/screens/group-chat.png) | ![](docs/screens/group-info.png) |

网页原型（Django 页面清单与登录页）：

| 页面清单 `/` | 原型页 `/login/` |
| --- | --- |
| ![](docs/screens/web-index.png) | ![](docs/screens/web-login.png) |

---

## 技术栈

| 层 | 技术 |
| --- | --- |
| 后端 | Django 5.2、Django REST Framework 3.16、SQLite、DRF Token 认证 |
| 序列化 | `djangorestframework-camel-case`（Python 端 snake_case ↔ 客户端 camelCase） |
| 前端 | React Native 0.89（新架构默认开启）、Hermes、TypeScript 6 |
| 状态 | Redux Toolkit + RTK Query（接口缓存、轮询、失效标签） |
| 导航 | React Navigation 7（native-stack + bottom-tabs） |
| 构建 | Gradle + Kotlin，Release 仅打包 `arm64-v8a` + `x86_64` |

后端依赖严格为 5 个（`backend/requirements.txt`）：Django、djangorestframework、
djangorestframework-camel-case、sqlparse、tzdata。

---

## 目录结构

```
PulseChat/
├── backend/
│   ├── config/            # settings / urls / wsgi / asgi
│   ├── api/
│   │   ├── models.py      # User, Contact, Chat, Message, Group*
│   │   ├── serializers.py
│   │   ├── views.py       # 全部接口（含轮询 sync）
│   │   ├── authentication.py  # Token + last_seen 心跳
│   │   ├── middleware.py  # 手写 CORS（不额外加依赖）
│   │   ├── tests.py       # 50 个 API 测试
│   │   └── management/commands/seed_demo.py
│   ├── pages/             # 16 个页面原型（路由 + 视图 + 模板）
│   │   ├── registry.py    # 页面清单：地址/视图/描述/API
│   │   ├── views.py
│   │   ├── urls.py
│   │   ├── templates/pages/
│   │   └── tests.py       # 6 个路由测试
│   ├── requirements.txt
│   └── manage.py
├── mobile/
│   ├── App.tsx            # Provider + 启动恢复会话
│   ├── src/
│   │   ├── api/api.ts     # RTK Query 全部端点
│   │   ├── store/         # auth / settings slice + 持久化
│   │   ├── screens/       # 13 个页面
│   │   ├── components/    # 设计系统组件
│   │   ├── navigation/
│   │   ├── theme/         # 浅色/深色色板
│   │   └── i18n/strings.ts
│   └── android/
└── docs/
    ├── api.md             # 接口说明
    ├── pages.md           # 页面清单与路由（作业用）
    ├── Страницы-приложения.docx  # 同一份清单的 Word 版
    ├── Модели-приложения.docx    # 模型章节报告（ER 图 + 字段表）
    ├── Шаблоны-страниц.docx      # 模板章节报告（模板 + 数据 + 截图）
    ├── Пользователи-приложения.docx  # 用户角色 + 用例图
    ├── Презентация-Пульс.pptx    # 答辩 PPT（15 页，双语）
    ├── Проектирование.docx       # 设计章节：用例图 + 部署图 + 数据库图
    ├── Пояснительная-записка-Пульс.docx  # 课程设计说明书（26 页）
    ├── Пояснительная-записка-Пульс.pdf   # 同一份说明书的 PDF
    ├── Задание-1-Интерфейс.docx  # 界面绘制作业：12 个线框图 + 导航图
    ├── Задание-1-Интерфейс.pdf   # 同一份作业的 PDF
    ├── Задание-2-Верстка.docx    # 排版作业：12 个界面对照 + 代码
    ├── Задание-2-Верстка.pdf     # 同一份作业的 PDF
    ├── Задание-3-Подключение-к-серверу.docx  # 连接服务器：API、请求与日志
    ├── Задание-3-Подключение-к-серверу.pdf   # 同一份作业的 PDF
    ├── Задание-4-Redux.docx      # Redux Toolkit 作业：стор, слайсы, RTK Query
    ├── Задание-4-Redux.pdf       # 同一份作业的 PDF
    ├── screens/wireframes/       # 线框图 PNG（12 张 + карта экранов）
    ├── APK-установка.md          # APK 安装说明
    ├── data-model.md      # 数据模型
    ├── screens.md         # 页面说明（俄语，可直接放进报告）
    ├── demo-script.md     # 答辩演示脚本
    ├── dev-hot-reload.md  # 真机热更新（Fast Refresh）步骤
    └── qa.md              # 验证记录
```

---

## 快速开始

### 1. 后端

```bash
cd backend
python -m venv .venv
.venv\Scripts\activate          # Windows
pip install -r requirements.txt
python manage.py migrate
python manage.py seed_demo      # 演示账号和聊天记录
python manage.py runserver 0.0.0.0:8000
```

`runserver 0.0.0.0` 是必须的：真机需要通过局域网访问后端。

### 2. 前端

```bash
cd mobile
npm install
npm start                       # Metro
npm run android                 # 另开终端
```

开发时（改代码保存即生效）请走 debug 包 + Metro，详细步骤见
[`docs/dev-hot-reload.md`](docs/dev-hot-reload.md)：`adb reverse tcp:8081` + `npm run android`，
App 内服务器地址填 `http://127.0.0.1:8000` 即可全部走 USB，不依赖 Wi-Fi。

- Android 模拟器：默认 API 地址 `http://10.0.2.2:8000` 指向宿主机，无需配置。
- 真机：登录页点「Настройки сервера」，填本机局域网地址（如 `http://192.168.1.10:8000`），
  保存后立即生效。手机与电脑需同一 Wi-Fi。

### 3. 演示账号

| 用户名 | 密码 |
| --- | --- |
| anna / ivan / mark / elena / polina | `demo12345` |
| admin（`seed_demo --admin`） | `admin12345` |

---

## 网页原型（课程作业：страницы приложения）

在 `backend/pages/` 里，按「一页 = 一个路由 + 一个视图原型」的形式给 16 个界面建了服务端原型：

- 入口：<http://127.0.0.1:8000/>（所有页面、地址、视图、对应 API 的表格）
- 例如 <http://127.0.0.1:8000/login/>、<http://127.0.0.1:8000/chats/>、<http://127.0.0.1:8000/chat/1/>
- 每个页面显示：标题、URL、视图名、说明、界面区块示意图、涉及的 API

页面清单同时导出为：

- [`docs/pages.md`](docs/pages.md) — Markdown 表格
- `docs/Страницы-приложения.docx` — 可直接提交的 Word 版

```bash
cd backend
python manage.py test pages      # 6 个路由测试
```

`api/` 的 JSON 接口保持不变，`/api/` 仍然给 React Native 客户端使用。

---

## 测试与检查

```bash
# 后端：56 个测试（50 API + 6 页面路由，MD5 哈希，0.6 秒跑完）
cd backend
python manage.py test api --settings=config.settings_test

# 前端：类型检查
cd mobile
npm run typecheck

# 前端：打包校验（验证所有 import 可解析）
npm run bundle:android
```

---

## 打包 Release APK（仅 arm64-v8a + x86_64）

```bash
cd mobile/android
./gradlew assembleRelease
# 产物：app/build/outputs/apk/release/app-release.apk
```

已在本机验证：`BUILD SUCCESSFUL`，APK 37.4 MB，`lib/` 下只有 `arm64-v8a` 与 `x86_64`
（26 个 `.so`）。构建产物同时复制到了 `dist/PulseChat-1.0.0-arm64-x86_64.apk`。
安装：`adb install -r dist/PulseChat-1.0.0-arm64-x86_64.apk`。

ABI 限定在两处，改其中一处不会漏：

1. `android/gradle.properties` → `reactNativeArchitectures=arm64-v8a,x86_64`
2. `android/app/build.gradle` → `defaultConfig.ndk.abiFilters "arm64-v8a", "x86_64"`

如果网络访问 Maven Central 很慢，`android/settings.gradle` 里已经把依赖仓库固定为
顺序：`google()` → 阿里云 Maven 镜像 → `mavenCentral()`，并把 HTTP 超时放宽到 15 分钟
（`react-android` 单个 AAR 约 160 MB）。网络正常时可以删掉镜像那一行。
`gradle.properties` 里的 `react.internal.reactNativeMavenMirrorEnabled=false` 也是同一原因：
RN 官方镜像 `repo.reactnative.dev` 在部分网络下连不上，改从 Maven Central 取包。

Release 目前复用 debug 签名（课程演示够用）。正式发布前请生成自己的 keystore 并替换
`signingConfigs.release`；同时把 `manifestPlaceholders` 里的 `usesCleartextTraffic` 改为
`false` 并给后端配置 HTTPS。

`minSdkVersion` 设为 26（Android 8.0），与文档中的非功能需求一致。

---

## 设计决定（可写进报告）

1. **没有 WebSocket**：依赖被限制为 5 个包，不能上 ASGI/Channels。改用单接口
   `GET /api/chats/{id}/sync/?afterId=N`，一次返回新消息 + 对方已读位置 + 输入状态，
   2.5 秒一轮。代价是延迟上限 2.5 秒，收益是实现简单、可水平扩展、断网恢复自然。
2. **聊天对唯一性**：`Chat` 用 `user_a`/`user_b` 两个外键并按 id 排序存储，
   配合唯一约束，保证一对用户只有一条会话，避免 M2M 去重逻辑。
3. **添加联系人即双向**：`Contact` 是单向记录，添加时同时写入两条；
   首次发消息或打开聊天也会自动补全双向联系人（符合“发过消息就是联系人”的直觉）。
4. **令牌轮换**：修改密码会删除旧 Token 并下发新 Token，其他设备立即失效。
5. **消息状态**：`read_at` 为空的对方消息计入未读数；`✓✓` 由 sync 返回的
   `peerReadUpTo` 推导，无需为每条消息单独请求。
6. **乐观发送**：本地先插入临时消息（负 id），失败标红并可重发；
   轮询比 POST 响应快时用「同文本 + 15 秒窗口」去重。
7. **camelCase 边界**：Python 代码全部 snake_case，渲染器统一转 camelCase；
   查询参数不吃这个转换，所以后端同时接受 `afterId` 和 `after_id`。

---

## 已知限制 / 可继续扩展

- 无附件、语音、群聊（文档中列为范围外）。
- 轮询在消息量大时不如长连接省电；可替换为 SSE（仍无需额外依赖）。
- 删除联系人是级联删除会话与消息；更稳妥的做法是软删除或“仅从列表隐藏”。
- 用户搜索为 Python 侧大小写折叠（SQLite 的 `LIKE` 只折叠 ASCII），
  用户量上万时应改为 `pg_trgm`/全文索引。
- Release 签名用的是 debug keystore。
- `@react-native-async-storage/async-storage` 固定在 2.x：3.x 的 KSP 与 AGP 9 + Kotlin 2.3
  不兼容，会在 `kspReleaseKotlin` 任务上报错。
- 未在真机/模拟器上跑过（本机没有连接设备），UI 通过 TypeScript 检查和 Metro 打包验证。
