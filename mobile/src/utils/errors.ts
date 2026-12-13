import { strings } from '../i18n/strings';

type ApiErrorData = {
  detail?: string | string[];
  [key: string]: unknown;
};

const firstString = (value: unknown): string | null => {
  if (typeof value === 'string') {
    return value;
  }
  if (Array.isArray(value) && value.length > 0 && typeof value[0] === 'string') {
    return value[0];
  }
  return null;
};

/**
 * The serializer/validators emit Russian (our own errors) or English (Django's
 * password validators). Both get a Chinese half so every banner stays
 * bilingual.
 */
const KNOWN_MESSAGES: Record<string, string> = {
  'Неверное имя пользователя или пароль':
    'Неверное имя пользователя или пароль · 用户名或密码错误',
  'Такое имя уже занято': 'Такое имя уже занято · 用户名已被占用',
  'Укажите имя пользователя': 'Укажите имя пользователя · 请输入用户名',
  'Аккаунт отключён': 'Аккаунт отключён · 账号已被停用',
  'Текущий пароль неверен': 'Текущий пароль неверен · 当前密码错误',
  'Новый пароль совпадает с текущим':
    'Новый пароль совпадает с текущим · 新密码与当前密码相同',
  'Сообщение не может быть пустым': 'Сообщение не может быть пустым · 消息不能为空',
  'Пользователь не найден': 'Пользователь не найден · 用户不存在',
  'Чат не найден': 'Чат не найден · 聊天不存在',
  'Нельзя добавить себя в контакты':
    'Нельзя добавить себя в контакты · 不能添加自己为联系人',
  'Можно удалять только свои сообщения':
    'Можно удалять только свои сообщения · 只能删除自己的消息',
  'This password is too short. It must contain at least 8 characters.':
    'Пароль слишком короткий · 密码太短（至少 8 位）',
  'This password is too common.': 'Пароль слишком простой · 密码过于常见',
  'This password is entirely numeric.': 'Пароль из одних цифр · 密码不能全是数字',
  'The password is too similar to the username.':
    'Пароль слишком похож на имя · 密码与用户名过于相似',
};

const localize = (message: string): string => {
  if (KNOWN_MESSAGES[message]) {
    return KNOWN_MESSAGES[message];
  }
  // Django can append extra detail to the validator message.
  if (message.startsWith('This password is too short')) {
    return 'Пароль слишком короткий · 密码太短（至少 8 位）';
  }
  if (message.startsWith('This password is too similar')) {
    return 'Пароль слишком похож на имя · 密码与用户名过于相似';
  }
  return message;
};

/**
 * Turns a FetchBaseQueryError (DRF validation errors included) into a short
 * bilingual message suitable for a banner.
 */
export const apiErrorMessage = (
  error: unknown,
  fallback: string = strings.errors.unknown,
): string => {
  if (!error) {
    return fallback;
  }

  const candidate = error as {
    status?: number | string;
    data?: ApiErrorData | string;
    message?: string;
  };

  if (candidate.status === 'FETCH_ERROR' || candidate.status === 'PARSING_ERROR') {
    return strings.errors.network;
  }

  if (typeof candidate.data === 'string') {
    return localize(candidate.data);
  }

  const data = candidate.data;
  if (data && typeof data === 'object') {
    const detail = firstString(data.detail);
    if (detail) {
      return localize(detail);
    }
    for (const key of Object.keys(data)) {
      const message = firstString(data[key]);
      if (message) {
        return localize(message);
      }
    }
  }

  if (candidate.status === 401) {
    return strings.errors.unauthorized;
  }

  return candidate.message ? localize(candidate.message) : fallback;
};
