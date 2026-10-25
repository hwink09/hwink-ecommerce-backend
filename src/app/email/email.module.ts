import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { InternalSecretGuard } from '../../core/guards/internal-secret.guard';
import { InternalEmailController } from './email.controller';
import { EmailService } from './email.service';

@Module({
  imports: [ConfigModule],
  controllers: [InternalEmailController],
  providers: [EmailService, InternalSecretGuard],
  exports: [EmailService],
})
export class EmailModule {}
