import { Injectable } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { PinoLogger } from 'nestjs-pino';
import { DataSource, In } from 'typeorm';
import { Session } from '../auth/entities/session.entity';
import { User } from './entities/user.entity';

@Injectable()
export class AnonymousUserCleanupService {
  constructor(
    private readonly dataSource: DataSource,
    private readonly logger: PinoLogger,
  ) {
    // Thiết lập context cho logger để dễ nhận biết log đến từ service nào
    this.logger.setContext(AnonymousUserCleanupService.name);
  }

  // Lên lịch chạy tự động task này mỗi ngày vào lúc 3:00 sáng
  @Cron(CronExpression.EVERY_DAY_AT_3AM)
  async cleanupExpiredAnonymousUsers() {
    // Định nghĩa thời gian lưu trữ (giữ tài khoản ẩn danh trong 7 ngày)
    const RETENTION_DAYS = 7;
    // Tính mốc thời gian cutoff: những tài khoản tạo trước mốc này sẽ bị xem xét xóa
    const cutoff = new Date(Date.now() - RETENTION_DAYS * 24 * 60 * 60 * 1000);

    // Sử dụng transaction của TypeORM để đảm bảo tính toàn vẹn dữ liệu (xóa session và user cùng lúc thành công hoặc cùng thất bại)
    const deletedCount = await this.dataSource.transaction(async (manager) => {
      // 1. Tìm các tài khoản ẩn danh cũ và không còn phiên làm việc (session) hợp lệ nào
      const staleUsers = await manager
        .getRepository(User)
        .createQueryBuilder('user')
        .where('user.isAnonymous = :anon', { anon: true }) // Chỉ lấy tài khoản ẩn danh
        .andWhere('user.createdAt < :cutoff', { cutoff }) // Đã tạo quá thời hạn 7 ngày
        .andWhere((qb) => {
          // Tạo câu lệnh subquery để kiểm tra xem user còn session nào chưa hết hạn khôngx
          const sub = qb
            .subQuery()
            .select('1')
            .from(Session, 'session')
            .where('session.userId = user.id')
            .andWhere('session.expiresAt > :now', { now: new Date() }) // Session vẫn còn hạn
            .getQuery();
          // Chỉ lấy những user KHÔNG tồn tại bất kỳ session nào còn hạn (`NOT EXISTS`)
          return `NOT EXISTS ${sub}`;
        })
        .getMany();

      // Nếu không tìm thấy user nào quá hạn và không có session, kết thúc và trả về 0
      if (!staleUsers.length) {
        return 0;
      }

      // Lấy danh sách ID của các user cần xóa
      const ids = staleUsers.map((u) => u.id);

      // 2. Xóa các session liên quan trước để tránh lỗi khóa ngoại (foreign key constraint)
      await manager.delete(Session, { userId: In(ids) });
      // 3. Xóa các tài khoản user ẩn danh
      await manager.delete(User, { id: In(ids) });

      // Trả về tổng số lượng tài khoản đã xóa thành công
      return ids.length;
    });

    // Ghi log lại kết quả sau khi dọn dẹp xong
    this.logger.info({ msg: 'user.anonymous.cleanup', deleted: deletedCount });
  }
}
