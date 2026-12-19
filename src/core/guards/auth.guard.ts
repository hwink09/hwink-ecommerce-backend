import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Request } from 'express';
import { SessionAuthService } from '../../app/auth/session-auth/session-auth.service';
import { User } from '../../app/user/entities/user.entity';
import { ERROR_MESSAGES } from '../../shared/constants/error-messages';

// Mở rộng interface Request mặc định của Express để TypeScript hiểu rằng request có thể chứa thuộc tính `user`
export interface AuthenticatedRequest extends Request {
  user?: User;
}

@Injectable()
export class AuthGuard implements CanActivate {
  // Inject SessionAuthService để xử lý logic xác thực người dùng dựa trên session/cookie
  constructor(private readonly sessionAuth: SessionAuthService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    // Lấy request HTTP từ execution context và ép kiểu sang AuthenticatedRequest
    const req = context.switchToHttp().getRequest<AuthenticatedRequest>();

    // Gọi service để lấy thông tin user dựa vào headers của request
    const fullUser = await this.sessionAuth.resolveAuthenticatedUser(
      req.headers,
    );

    // Nếu xác thực thành công (có user), gán user vào request và cho phép đi tiếp
    if (fullUser) {
      req.user = fullUser;
      return true;
    }

    // Nếu không tìm thấy user hoặc phiên đăng nhập không hợp lệ, chặn lại và báo lỗi 401 Unauthorized
    throw new UnauthorizedException(ERROR_MESSAGES.auth.loginRequired);
  }
}
