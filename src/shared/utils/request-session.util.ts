const MAX_COOKIE_CHUNKS = 8;

// Danh sách các tên cookie session thường dùng trong Better Auth:
// - 'better-auth.session_token': Dùng trong môi trường HTTP bình thường (Development)
// - '__Secure-better-auth.session_token': Có tiền tố __Secure-, bắt buộc phải dùng qua HTTPS (Production)
const SESSION_COOKIE_NAME = [
  'better-auth.session_token',
  '__Secure-better-auth.session_token',
];

// Hàm trích xuất token từ header Authorization theo chuẩn Bearer
export function extractBearerToken(
  headers: Record<string, string | string[] | undefined>,
): string | null {
  // Lấy giá trị header Authorization, kiểm tra cả chữ thường lẫn chữ hoa chữ cái đầu
  const raw = headers.authorization ?? headers.Authorization;
  // Node.js/HTTP đôi khi đưa header thành mảng các chuỗi, nếu là mảng thì lấy phần tử đầu tiên
  const v = Array.isArray(raw) ? raw[0] : raw;

  // Nếu không có header hoặc không bắt đầu bằng tiền tố 'bearer ' (không phân biệt hoa thường) thì bỏ qua
  if (!v || !v.toLowerCase().startsWith('bearer ')) return null;

  // Cắt bỏ 7 ký tự đầu ('Bearer ') và xóa khoảng trắng thừa ở hai đầu để lấy token
  const t = v.slice(7).trim();
  // Nếu sau khi cắt chỉ toàn khoảng trắng thì coi như không có token
  if (!t) return null;

  // Thử giải mã URL-encoded (nếu client có mã hóa token trước khi gửi)
  try {
    return decodeURIComponent(t);
  } catch (error) {
    // Nếu giải mã lỗi thì giữ nguyên chuỗi token ban đầu
    return t;
  }
}

// Hàm phân tích chuỗi header Cookie để lấy giá trị của một cookie cụ thể theo tên (name)
function cookieValue(header: string, name: string): string | null {
  // Chuỗi cookie gửi lên có dạng: "key1=val1; key2=val2; key3=val3", tách các cặp bằng dấu ';'
  const parts = header.split(';');

  // Duyệt qua từng cặp key-value
  for (const part of parts) {
    // Tìm vị trí dấu '=' ngăn cách giữa tên và giá trị
    const idx = part.indexOf('=');
    // Nếu không có dấu '=' thì bỏ qua phần tử không hợp lệ này
    if (idx === -1) continue;

    // Lấy tên cookie (key) và loại bỏ khoảng trắng thừa
    const k = part.slice(0, idx).trim();
    // Nếu trùng khớp với tên cookie cần tìm
    if (k === name) {
      // Cắt lấy toàn bộ phần giá trị phía sau dấu '=' và loại bỏ khoảng trắng thừa
      return part.slice(idx + 1).trim();
    }
  }

  // Nếu duyệt hết chuỗi mà không thấy cookie cần tìm thì trả về null
  return null;
}

// Hàm đọc giá trị session cookie, hỗ trợ cả cookie nguyên bản lẫn cookie bị chia nhỏ (chunked)
function readSessionCookieValue(
  header: string,
  baseName: string,
): string | null {
  // Ưu tiên kiểm tra xem cookie có tồn tại dưới dạng nguyên khối không (ví dụ: 'better-auth.session_token')
  const whole = cookieValue(header, baseName);
  // Nếu có thì trả về ngay lập tức
  if (whole) return whole;

  // Nếu không thấy cookie nguyên khối, kiểm tra xem nó có bị chia thành nhiều phần không
  // Dạng lưu trữ khi bị phân mảnh: baseName.0, baseName.1, baseName.2,...
  const chunks: string[] = [];
  for (let i = 0; i < MAX_COOKIE_CHUNKS; i++) {
    // Đọc từng mảnh cookie theo số thứ tự
    const chunk = cookieValue(header, `${baseName}.${i}`);
    // Khi gặp chỉ số đầu tiên bị null (không tồn tại), dừng vòng lặp vì đã hết các mảnh
    if (chunk === null) break;
    // Thêm nội dung mảnh đó vào mảng
    chunks.push(chunk);
  }

  // Ghép các mảnh lại thành một chuỗi duy nhất theo đúng thứ tự ban đầu, nếu không có mảnh nào thì trả về null
  return chunks.length > 0 ? chunks.join('') : null;
}

// Hàm loại bỏ chữ ký số (signature) đính kèm ở đuôi token
// Better Auth và nhiều thư viện session thường gắn chữ ký vào cuối theo dạng: "<token>.<signature>"
function stripSignature(value: string): string {
  // Tìm vị trí của dấu chấm cuối cùng trong chuỗi
  const lastDot = value.lastIndexOf('.');
  // Nếu tìm thấy dấu chấm (vị trí > 0), chỉ lấy phần chuỗi trước dấu chấm (đây mới chính là token lưu trong DB)
  // Nếu không có dấu chấm thì giữ nguyên chuỗi
  return lastDot > 0 ? value.slice(0, lastDot) : value;
}

// Hàm điều phối chính: Trích xuất Session Token từ Headers của request
export function extractSessionTokenFromHeaders(
  headers: Record<string, string | string[] | undefined>,
): string | null {
  // Ưu tiên 1: Kiểm tra xem client có gửi token qua Header Authorization (Bearer) hay không (thường dùng cho Mobile App / API Client)
  const bearer = extractBearerToken(headers);
  if (bearer) {
    // Nếu có Bearer token, loại bỏ chữ ký và trả về token thuần
    return stripSignature(bearer);
  }

  // Ưu tiên 2: Nếu không có Bearer token, tìm trong Header Cookie (thường dùng cho Web Browser)
  const rawCookie = headers.cookie ?? headers.Cookie;
  // Chuẩn hóa header về chuỗi đơn nếu nó là một mảng
  const cookieHeader = Array.isArray(rawCookie) ? rawCookie[0] : rawCookie;

  if (cookieHeader) {
    // Duyệt qua từng tên cookie khả dĩ (cả chuẩn HTTP thường lẫn HTTPS __Secure-)
    for (const name of SESSION_COOKIE_NAME) {
      // Đọc giá trị cookie (tự động xử lý ghép mảnh nếu cookie bị chia nhỏ)
      const val = readSessionCookieValue(cookieHeader, name);
      if (val) {
        // Tách chữ ký ra khỏi token trước khi trả về
        return stripSignature(val);
      }
    }
  }

  // Không tìm thấy token ở cả Bearer Header lẫn Cookie
  return null;
}
