import { timingSafeEqual } from 'crypto';

// Hàm so sánh bảo mật để xác thực secret nội bộ (chống timing attack)
export function verifyInternalSecret(
  provided: string | undefined | null,
  expected: string | undefined | null,
): boolean {
  // Loại bỏ khoảng trắng thừa
  const received = provided?.trim();
  const configured = expected?.trim();

  // Nếu một trong hai bị thiếu hoặc rỗng, trả về false
  if (!received || !configured) return false;

  // Chuyển đổi string sang Buffer để so sánh byte
  const receivedBuf = Buffer.from(received, 'utf-8');
  const configuredBuf = Buffer.from(configured, 'utf-8');

  // Nếu độ dài khác nhau, trả về false ngay lập tức
  if (receivedBuf.length !== configuredBuf.length) return false;

  // So sánh an toàn chống timing attack
  return timingSafeEqual(receivedBuf, configuredBuf);
}
