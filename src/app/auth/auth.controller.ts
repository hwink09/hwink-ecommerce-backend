import { Controller, Get, Req } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { plainToInstance } from 'class-transformer';
import { ERROR_MESSAGES } from '../../shared/constants/error-messages';
import { UserResponseDto } from '../user/dto/user-response.dto';
import { User } from '../user/entities/user.entity';
import { UserService } from '../user/user.service';
import { SessionAuthService } from './session-auth/session-auth.service';

@ApiTags('Xác thực')
@Controller('auth')
export class AuthController {
  constructor(
    private readonly userService: UserService,
    private readonly sessionAuth: SessionAuthService,
  ) {}

  private mapUserResponse(user: User) {
    return plainToInstance(UserResponseDto, user, {
      excludeExtraneousValues: true,
    });
  }

  private async sessionFromRequest(req: { headers: any }) {
    const ctx = await this.sessionAuth.resolveSessionContext(req.headers);

    if (!ctx) return null;

    // Lấy thông tin user mới nhất từ database để đảm bảo dữ liệu luôn chuẩn xác
    const fullUser = await this.userService.getUser(ctx.user.id);
    const userToMap = fullUser || ctx.user;

    return {
      user: this.mapUserResponse(userToMap),
      session: {
        token: ctx.session.token,
        expiresAt: ctx.session.expiresAt,
      },
    };
  }

  @Get('me')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Lấy thông tin người dùng hiện tại' })
  async getCurrentUser(@Req() req: any) {
    const session = await this.sessionFromRequest(req);

    if (!session?.user) {
      return {
        success: false,
        authenticated: false,
        message: ERROR_MESSAGES.auth.unauthenticated,
        user: null,
      };
    }

    return {
      success: true,
      authenticated: true,
      user: session.user,
    };
  }

  @Get('session')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Lấy phiên đăng nhập' })
  async getSession(@Req() req: any) {
    const session = await this.sessionFromRequest(req);

    if (!session?.session) {
      return {
        success: false,
        authenticated: false,
      };
    }

    return {
      success: true,
      authenticated: true,
      session: {
        token: session.session.token,
        expiresAt: session.session.expiresAt,
      },
      user: session.user,
    };
  }

  @Get('check')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Kiểm tra trạng thái đăng nhập' })
  async checkAuth(@Req() req: any) {
    const session = await this.sessionFromRequest(req);

    if (!session?.user) {
      return {
        authenticated: false,
        user: null,
      };
    }

    return {
      authenticated: true,
      user: session.user,
    };
  }
}
