/** Bilingual (Russian + Chinese) date/time formatting, no ICU dependency. */

const MONTHS_GENITIVE = [
  'января',
  'февраля',
  'марта',
  'апреля',
  'мая',
  'июня',
  'июля',
  'августа',
  'сентября',
  'октября',
  'ноября',
  'декабря',
];

const WEEKDAYS_SHORT = ['вс', 'пн', 'вт', 'ср', 'чт', 'пт', 'сб'];
const WEEKDAYS_ZH = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];

const pad = (value: number): string => (value < 10 ? `0${value}` : `${value}`);

export const parseDate = (iso: string): Date => new Date(iso);

const startOfDay = (date: Date): Date =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate());

export const isSameDay = (a: Date, b: Date): boolean =>
  a.getFullYear() === b.getFullYear() &&
  a.getMonth() === b.getMonth() &&
  a.getDate() === b.getDate();

/** Stable key used for date separators. */
export const dayKey = (iso: string): string => {
  const date = parseDate(iso);
  return `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
};

export const formatTime = (iso: string): string => {
  const date = parseDate(iso);
  return `${pad(date.getHours())}:${pad(date.getMinutes())}`;
};

export const formatChatTime = (iso: string): string => {
  const date = parseDate(iso);
  const now = new Date();
  const days = Math.round(
    (startOfDay(now).getTime() - startOfDay(date).getTime()) / 86_400_000,
  );
  if (days <= 0) {
    return formatTime(iso);
  }
  if (days === 1) {
    return 'вчера · 昨天';
  }
  if (days < 7) {
    return `${WEEKDAYS_SHORT[date.getDay()]} · ${WEEKDAYS_ZH[date.getDay()]}`;
  }
  return `${pad(date.getDate())}.${pad(date.getMonth() + 1)}`;
};

/** "Сегодня · 今天" / "Вчера · 昨天" / "12 декабря · 12月12日". */
export const formatDayLabel = (iso: string): string => {
  const date = parseDate(iso);
  const now = new Date();
  const days = Math.round(
    (startOfDay(now).getTime() - startOfDay(date).getTime()) / 86_400_000,
  );
  if (days === 0) {
    return 'Сегодня · 今天';
  }
  if (days === 1) {
    return 'Вчера · 昨天';
  }
  const ru = `${date.getDate()} ${MONTHS_GENITIVE[date.getMonth()]}`;
  const zh = `${date.getMonth() + 1}月${date.getDate()}日`;
  return date.getFullYear() === now.getFullYear()
    ? `${ru} · ${zh}`
    : `${ru} ${date.getFullYear()} · ${date.getFullYear()}年${zh}`;
};

/** "в сети · 在线", "был(а) в 12:34 · 12:34 在线". */
export const formatPresence = (iso: string | null, online: boolean): string => {
  if (online) {
    return 'в сети · 在线';
  }
  if (!iso) {
    return 'не в сети · 离线';
  }
  const date = parseDate(iso);
  const now = new Date();
  const days = Math.round(
    (startOfDay(now).getTime() - startOfDay(date).getTime()) / 86_400_000,
  );
  if (days === 0) {
    const time = formatTime(iso);
    return `был(а) в ${time} · ${time} 在线`;
  }
  if (days === 1) {
    return 'был(а) вчера · 昨天在线';
  }
  if (days < 7) {
    return `был(а) ${WEEKDAYS_SHORT[date.getDay()]} · ${WEEKDAYS_ZH[
      date.getDay()
    ]}在线`;
  }
  const short = `${pad(date.getDate())}.${pad(date.getMonth() + 1)}`;
  return `был(а) ${short} · ${short} 在线`;
};

export const isOnlineNow = (iso: string | null): boolean => {
  if (!iso) {
    return false;
  }
  return Date.now() - parseDate(iso).getTime() < 70_000;
};

/** "12 декабря, 14:03 · 12月12日 14:03" - used in the message action sheet. */
export const formatFull = (iso: string): string => {
  const date = parseDate(iso);
  const ru = `${date.getDate()} ${MONTHS_GENITIVE[date.getMonth()]}`;
  const zh = `${date.getMonth() + 1}月${date.getDate()}日`;
  return `${ru}, ${formatTime(iso)} · ${zh} ${formatTime(iso)}`;
};
