type Headers = Record<string, string | string[] | undefined>;

const MAX_COOKIE_CHUNKS = 8;

// Tên cookie session của Better Auth trên HTTP và HTTPS.
const SESSION_COOKIE_NAMES = [
  'better-auth.session_token',
  '__Secure-better-auth.session_token',
];

// Trích xuất token từ Authorization header.
export function extractBearerToken(headers: Headers): string | null {
  const raw = headers.authorization ?? headers.Authorization;
  const value = Array.isArray(raw) ? raw[0] : raw;

  if (!value || !value.toLowerCase().startsWith('bearer ')) {
    return null;
  }

  const token = value.slice(7).trim();
  if (!token) return null;

  try {
    return decodeURIComponent(token);
  } catch {
    return token;
  }
}

// Tìm giá trị cookie theo tên.
function cookieValue(header: string, name: string): string | null {
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;

    if (part.slice(0, idx).trim() === name) {
      return part.slice(idx + 1).trim();
    }
  }

  return null;
}

// Đọc session cookie nguyên bản hoặc ghép các cookie bị chia nhỏ.
function readSessionCookieValue(header: string, name: string): string | null {
  const whole = cookieValue(header, name);
  if (whole) return whole;

  const chunks: string[] = [];

  for (let i = 0; i < MAX_COOKIE_CHUNKS; i++) {
    const chunk = cookieValue(header, `${name}.${i}`);
    if (chunk === null) break;

    chunks.push(chunk);
  }

  return chunks.length ? chunks.join('') : null;
}

// Tách token khỏi chữ ký, không thực hiện xác minh chữ ký.
function stripSignature(value: string): string {
  const idx = value.lastIndexOf('.');
  return idx > 0 ? value.slice(0, idx) : value;
}

// Ưu tiên Bearer token, sau đó đến session cookie.
export function extractSessionTokenFromHeaders(
  headers: Headers,
): string | null {
  const bearer = extractBearerToken(headers);
  if (bearer) return stripSignature(bearer);

  const raw = headers.cookie ?? headers.Cookie;
  const cookie = Array.isArray(raw) ? raw[0] : raw;

  if (!cookie) return null;

  for (const name of SESSION_COOKIE_NAMES) {
    const value = readSessionCookieValue(cookie, name);
    if (value) return stripSignature(value);
  }

  return null;
}
