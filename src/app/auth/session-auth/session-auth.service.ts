import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Session } from '../entities/session.entity';
import { extractSessionTokenFromHeaders } from '../../../shared/utils/request-session.util';

@Injectable()
export class SessionAuthService {
  constructor(
    // Inject Repository quản lý Entity Session vào thuộc tính sessionRepo
    @InjectRepository(Session)
    private readonly sessionRepository: Repository<Session>,
  ) {}

  // Phương thức phân tích và trả về ngữ cảnh phiên đăng nhập kèm thông tin user
  async resolveSessionContext(
    headers: Record<string, string | string[] | undefined>,
  ) {
    // Trích xuất session token từ headers gửi lên
    const token = extractSessionTokenFromHeaders(headers);
    // Nếu không tìm thấy token trong header thì kết thúc ngay, trả về null
    if (!token) return null;

    // Truy vấn database để tìm bản ghi session khớp với token vừa lấy
    const row = await this.sessionRepository.findOne({
      where: { token },
      // Đồng thời JOIN bảng users để nạp toàn bộ thông tin tài khoản sở hữu session này
      relations: {
        user: true,
      },
    });

    // Kiểm tra đủ 3 điều kiện:
    // 1. row: Bản ghi session có tồn tại trong DB (chưa bị xóa)
    // 2. row.expiresAt > new Date(): Phiên đăng nhập vẫn còn hạn, chưa hết hạn
    // 3. row.user: Tài khoản người dùng vẫn tồn tại trong hệ thống
    if (row && row.expiresAt > new Date() && row.user) {
      // Trả về context chứa các dữ liệu an toàn của session và object user
      return {
        session: {
          id: row.id,
          token: row.token,
          expiresAt: row.expiresAt,
        },
        user: row.user,
      };
    }

    // Nếu vi phạm bất kỳ điều kiện nào (sai token, hết hạn, user không tồn tại), trả về null
    return null;
  }

  // Phương thức rút gọn: chỉ lấy object user sau khi xác thực thành công
  async resolveAuthenticatedUser(
    headers: Record<string, string | string[] | undefined>,
  ) {
    // Tái sử dụng logic xác thực từ hàm resolveSessionContext ở trên
    const ctx = await this.resolveSessionContext(headers);
    // Nếu có context hợp lệ thì trả về user, ngược lại trả về null
    return ctx?.user ?? null;
  }
}
