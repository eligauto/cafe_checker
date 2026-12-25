import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpException,
  HttpStatus,
  Ip,
  Post,
  Req,
  Res,
  UnauthorizedException,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { config } from '../config.js';
import { currentUser } from './current-user.js';
import { LoginLimiter } from './login-limiter.js';
import { Public } from './public.decorator.js';
import { SESSION_COOKIE, SESSION_SECONDS, SessionService } from './session.service.js';

@Controller('auth')
export class AuthController {
  constructor(
    private readonly sessions: SessionService,
    private readonly limiter: LoginLimiter,
  ) {}

  @Public()
  @Post('login')
  @HttpCode(HttpStatus.NO_CONTENT)
  login(
    @Body() body: { password?: unknown } | undefined,
    @Ip() socketIp: string,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ): void {
    const forwarded = config.clientIpHeader && request.headers[config.clientIpHeader];
    const ip = typeof forwarded === 'string' ? forwarded : socketIp;
    if (this.limiter.isBlocked(ip)) {
      throw new HttpException('Too many attempts', HttpStatus.TOO_MANY_REQUESTS);
    }
    if (!this.sessions.isPassword(body?.password)) {
      this.limiter.recordFailure(ip);
      throw new UnauthorizedException();
    }
    this.limiter.reset(ip);
    response.cookie(SESSION_COOKIE, this.sessions.create(), {
      httpOnly: true,
      sameSite: 'strict',
      secure: config.secureCookies,
      maxAge: SESSION_SECONDS * 1000,
    });
  }

  @Get('session')
  session() {
    return { user: currentUser() };
  }
}
