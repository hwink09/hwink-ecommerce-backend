import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { PinoLogger } from 'nestjs-pino';
import { Verification } from './entities/verification.entity';
import { UserService } from '../user/user.service';

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(Verification)
    private readonly verificationRepository: Repository<Verification>,
    private readonly logger: PinoLogger,
    private readonly userService: UserService,
    private readonly dataSource: DataSource,
  ) {
    this.logger.setContext(AuthService.name);
  }

  async verifyEmailCustom(token: string, email: string) {
    const normalizedEmail = email.toLowerCase().trim();

    // 1. Tìm token khớp trực tiếp với email (giảm logic so sánh thừa ở JS)
    const record = await this.verificationRepository.findOneBy({
      value: token,
      identifier: normalizedEmail,
    });

    if (!record) {
      this.logger.warn({
        msg: 'auth.verify.invalidTokenOrEmail',
        email: normalizedEmail,
      });
      throw new BadRequestException('Token hoặc email xác minh không hợp lệ');
    }

    // 2. Kiểm tra hạn sử dụng
    if (record.expiresAt.getTime() < Date.now()) {
      await this.verificationRepository.delete({ id: record.id });
      this.logger.warn({
        msg: 'auth.verify.tokenExpired',
        email: normalizedEmail,
      });
      throw new BadRequestException('Token xác minh đã hết hạn');
    }

    // 3. Chạy Transaction đảm bảo: Cập nhật User + Xóa Token đồng thời
    await this.dataSource.transaction(async (manager) => {
      // Xóa token trước để tránh race condition
      await manager.delete(Verification, { id: record.id });
      await this.userService.verifyUser(normalizedEmail);
    });

    this.logger.info({ msg: 'auth.email.verified', email: normalizedEmail });

    return {
      success: true,
      message: 'Xác thực email thành công!',
      user: null,
    };
  }
}
