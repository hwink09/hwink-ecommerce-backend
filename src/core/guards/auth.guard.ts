import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { SessionAuthService } from '../../app/auth/session-auth/session-auth.service';
import { Request } from 'express';
import { User } from '../../app/user/entities/user.entity';

interface AuthenticatedRequest extends Request {
  user?: User;
}

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(private readonly sessionAuth: SessionAuthService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest<AuthenticatedRequest>();

    const fullUser = await this.sessionAuth.resolveAuthenticatedUser(
      req.headers,
    );

    if (fullUser) {
      req.user = fullUser;
      return true;
    }

    throw new UnauthorizedException('Bạn cần đang nhập để tiếp tục');
  }
}
