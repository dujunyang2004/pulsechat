/**
 * Cleans up a server address typed on a phone.
 *
 * Chinese keyboards (Sogou/Baidu/vivo) often turn ":" "/" "." into full-width
 * characters and may drop the scheme entirely, which produces unparseable
 * URLs. The app therefore normalizes what the user pasted/typed.
 */
const FULL_WIDTH_MAP: Record<string, string> = {
  '：': ':',
  '／': '/',
  '。': '.',
  '．': '.',
  '、': '/',
  '－': '-',
  '　': '',
};

const toAscii = (input: string): string => {
  let output = '';
  for (const char of input) {
    const mapped = FULL_WIDTH_MAP[char];
    if (mapped !== undefined) {
      output += mapped;
      continue;
    }
    const code = char.charCodeAt(0);
    // Full-width digits ０-９ and letters Ａ-Ｚ / ａ-ｚ.
    if (code >= 0xff10 && code <= 0xff19) {
      output += String.fromCharCode(code - 0xfee0);
    } else if (
      (code >= 0xff21 && code <= 0xff3a) ||
      (code >= 0xff41 && code <= 0xff5a)
    ) {
      output += String.fromCharCode(code - 0xfee0);
    } else {
      output += char;
    }
  }
  return output;
};

export const normalizeApiUrl = (raw: string): string => {
  let value = toAscii(raw).replace(/[\s\u200b]+/g, '');
  if (!value) {
    return '';
  }
  if (!/^https?:\/\//i.test(value)) {
    value = `http://${value}`;
  }
  return value.replace(/\/+$/, '');
};
