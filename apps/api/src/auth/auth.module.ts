import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { AuthController } from './auth.controller.js';
import { LoginLimiter } from './login-limiter.js';
import { SessionGuard } from './session.guard.js';
import { SessionService } from './session.service.js';

@Module({
  controllers: [AuthController],
  providers: [SessionService, LoginLimiter, { provide: APP_GUARD, useClass: SessionGuard }],
})
export class AuthModule {}
