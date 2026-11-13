import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiExcludeController } from '@nestjs/swagger';
import { InternalSecretGuard } from '../../core/guards/internal-secret.guard';
import { SendAuthEmailDto } from './dto/send-auth-email.dto';
import { EmailService } from './email.service';

@ApiExcludeController()
@Controller('internal/email')
@UseGuards(InternalSecretGuard)
export class InternalEmailController {
  constructor(private readonly emailService: EmailService) {}

  // Gửi email xác thực (Internal only)
  @Post('verification')
  @HttpCode(HttpStatus.OK)
  async sendVerification(@Body() body: SendAuthEmailDto) {
    const sent = await this.emailService.sendVerificationEmail(
      body.to,
      body.name,
      body.url,
    );
    return { success: sent };
  }

  // Gửi email đặt lại mật khẩu (Internal only)
  @Post('password-reset')
  @HttpCode(HttpStatus.OK)
  async sendPasswordReset(@Body() body: SendAuthEmailDto) {
    const sent = await this.emailService.sendPasswordResetEmail(
      body.to,
      body.name,
      body.url,
    );
    return { success: sent };
  }
}
