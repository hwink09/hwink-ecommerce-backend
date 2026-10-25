import { Global, Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthGuard } from '../../core/guards/auth.guard';
import { UserModule } from '../user/user.module';
import { AuthController } from './auth.controller';
import { Account } from './entities/account.entity';
import { Session } from './entities/session.entity';
import { Verification } from './entities/verification.entity';
import { SessionAuthService } from './session-auth/session-auth.service';

@Global()
@Module({
  imports: [
    TypeOrmModule.forFeature([Account, Session, Verification]),
    UserModule,
  ],
  providers: [SessionAuthService, AuthGuard],
  exports: [SessionAuthService, AuthGuard],
  controllers: [AuthController],
})
export class AuthModule {}
