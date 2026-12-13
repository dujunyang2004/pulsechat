# Пульс — мобильный клиент

React Native 0.89 + TypeScript + Redux Toolkit (RTK Query). Hermes и новая
архитектура включены по умолчанию.

## Запуск

```bash
npm install
npm start          # Metro
npm run android    # отдельный терминал, нужен эмулятор или телефон
```

Адрес API по умолчанию — `http://10.0.2.2:8000` (loopback эмулятора).
На реальном телефоне откройте на экране входа «Настройки сервера» и укажите
`http://<IP компьютера>:8000`.

## Структура

```
src/
  api/api.ts        RTK Query: все эндпоинты, токен и baseUrl из стора
  store/            auth + settings, сохранение в AsyncStorage
  screens/          13 экранов
  components/       дизайн-система (Avatar, Button, TextField, bubble…)
  theme/            светлая/тёмная палитра
  utils/            форматирование дат, разбор ошибок API
  i18n/strings.ts   все тексты на русском
```

## Полезные команды

```bash
npm run typecheck    # tsc --noEmit
npm run bundle:android
cd android && ./gradlew assembleRelease   # arm64-v8a + x86_64
```
