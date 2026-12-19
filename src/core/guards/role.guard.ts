import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ERROR_MESSAGES } from '../../shared/constants/error-messages';
import { UserRole } from '../../shared/types/user-role.enum';
import { ROLES_KEY } from '../decorators/role.decorator';
import { AuthenticatedRequest } from './auth.guard';

@Injectable()
export class RolesGuard implements CanActivate {
  // Inject Reflector để đọc các metadata (quyền được gán qua decorator @Roles)
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    // 1. Lấy danh sách các role yêu cầu từ handler (method) hoặc class (controller)
    const requiredRoles = this.reflector.getAllAndOverride<UserRole[]>(
      ROLES_KEY,
      [context.getHandler(), context.getClass()],
    );

    // Nếu route không yêu cầu role cụ thể nào (không có decorator @Roles), cho phép đi tiếp
    if (!requiredRoles) {
      return true;
    }

    // 2. Lấy thông tin user từ request (đã được xác thực trước đó bởi AuthGuard)
    const { user } = context.switchToHttp().getRequest<AuthenticatedRequest>();

    // Nếu user chưa đăng nhập hoặc không có thông tin role, chặn truy cập
    if (!user || !user.role) {
      throw new ForbiddenException(ERROR_MESSAGES.auth.forbidden);
    }

    // 3. Kiểm tra xem role của user có nằm trong danh sách các role được phép hay không
    if (!requiredRoles.includes(user.role)) {
      throw new ForbiddenException(ERROR_MESSAGES.auth.forbidden);
    }

    // Nếu thỏa mãn tất cả điều kiện, cho phép request được tiếp tục
    return true;
  }
}
