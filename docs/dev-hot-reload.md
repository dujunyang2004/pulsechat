# 真机热更新（Fast Refresh）运行步骤

热更新 = **debug 包 + Metro**。release 包（`dist/*.apk`）里的 JS 是打包死的，改了代码必须重新构建；
debug 包每次启动从 Metro 拉 JS，保存文件就自动刷新。

---

## 一次性准备

1. 手机：设置 → 关于手机 → 连点「版本号」7 次 → 开发者选项 → 打开 **USB 调试**。
2. 数据线连接电脑，手机下拉通知选 **文件传输（MTP）**，弹窗点「允许 USB 调试」。
3. 电脑上确认能看到设备：

```powershell
adb devices
# List of devices attached
# R58M1234567     device      <- 必须是 device，unauthorized 说明还没点允许
```

> `adb` 不在 PATH 就用全路径：
> `C:\Users\Administrator\AppData\Local\Android\Sdk\platform-tools\adb.exe`
> 想省事可以把 `platform-tools` 加进系统环境变量 PATH。

---

## 每次开发：开 3 个窗口

### 终端 1 — 后端

```powershell
cd D:\PulseChat\backend
.venv\Scripts\python.exe manage.py runserver 0.0.0.0:8000
```

保持运行，关掉手机就连不上。

### 终端 2 — Metro（热更新的核心）

```powershell
cd D:\PulseChat\mobile
npm start
```

看到 `Dev server ready` / `http://localhost:8081` 即可。这个窗口要保持；保存代码后它负责推送到手机。

### 终端 3 — 端口转发 + 装调试包

```powershell
adb reverse tcp:8081 tcp:8081    # 手机的 8081 -> 电脑 Metro
adb reverse tcp:8000 tcp:8000    # 手机的 8000 -> 电脑 Django
cd D:\PulseChat\mobile
npm run android
```

首次会编译 debug 包（依赖已缓存，约 1–3 分钟），装好自动启动。
之后改代码**不用**再执行这条命令，Metro 会直接热替换。

> 已经编好的调试包在
> `D:\PulseChat\mobile\android\app\build\outputs\apk\debug\app-debug.apk`（82.6 MB，arm64-v8a + x86_64，
> 不含 JS，必须配合 Metro）。想跳过首次编译可以：
> `adb install -r "D:\PulseChat\mobile\android\app\build\outputs\apk\debug\app-debug.apk"`，
> 然后 `adb reverse tcp:8081 tcp:8081` 并保持 Metro 运行。

---

## App 内设置一次服务器地址

因为做了 `adb reverse tcp:8000`，手机通过 USB 就能访问后端，**不依赖 Wi-Fi**：

1. 登录页 → 点 **+ Настройки сервера**
2. 填 `http://127.0.0.1:8000` → 保存
3. 用 `anna / demo12345` 登录

（想走 Wi-Fi 就填 `http://<电脑IP>:8000`，并确保手机和电脑同一网段。）

---

## 验证热更新

1. 打开 `D:\PulseChat\mobile\src\i18n\strings.ts`，把 `tagline: 'Сообщения рядом'` 改一个字，保存。
2. 手机 1 秒内自动变化，无需重启 App。

Metro 终端里的快捷键：

| 按键 | 作用 |
| --- | --- |
| `r` | 手动 reload |
| `d` | 打开 Dev Menu（等同摇一摇手机） |
| `j` | 打开调试器 |

手机摇一摇 → Dev Menu 里也有 Reload / Toggle Inspector。

**什么时候热更新失效、必须重新 `npm run android`：**

- 改了 `android/` 下的 Gradle / 原生代码 / Manifest
- 新装了带原生模块的 npm 依赖（如新加一个原生库）
- 改了 `app.json` 里的应用名、包名

只改 `src/` 下的 TS/TSX、样式、文案 → 永远热更新。

---

## 常见问题

| 现象 | 处理 |
| --- | --- |
| `adb devices` 是空的 | 换一根**能传数据**的线；重插；手机上「撤销 USB 调试授权」再允许；Windows 可能要在设备管理器装厂商驱动 |
| 红屏 `Unable to load script` | Metro 没启动或 8081 没转发：`adb reverse --list` 检查，重新 `adb reverse tcp:8081 tcp:8081` |
| 红屏 `Unable to resolve module` | 新装了依赖，重启 Metro：Ctrl+C 后 `npm start -- --reset-cache`，再 `npm run android` |
| 8081 被占用 | 关掉占用的 node 进程，或 `npm start -- --port 8082`，同时 `adb reverse tcp:8082 tcp:8082` |
| 装 APK 报签名冲突 | `adb uninstall com.pulsechat` 再装（debug 与 release 用的是同一个 debug keystore，一般可以直接覆盖） |
| 页面白屏但 Metro 正常 | 摇一摇 → Reload；仍不行就 `npm start -- --reset-cache` |
| 改了代码手机没反应 | 确认手机连的是正在跑的那台电脑（`adb devices`），Metro 窗口中没有报错 |

---

## 与 release 包的区别

| | debug（热更新） | release（`dist/PulseChat-1.0.0-arm64-x86_64.apk`） |
| --- | --- | --- |
| JS 来源 | Metro 实时 | 打包进 APK |
| 改代码 | 保存即生效 | 必须 `gradlew assembleRelease` 重新打包 |
| 用途 | 开发调试 | 交作业、演示、安装给别人 |
