import { createHash, createHmac, scryptSync, timingSafeEqual } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import { config } from '../config.js';

export const SESSION_COOKIE = 'cafe_session';
export const SESSION_SECONDS = 90 * 24 * 60 * 60;

const digest = (value: string) => createHash('sha256').update(value).digest();
const equals = (a: string, b: string) => timingSafeEqual(digest(a), digest(b));

/**
 * Stateless sessions: "<expiry>.<signature>". The signing key comes from the
 * password, so changing the password closes every session.
 */
@Injectable()
export class SessionService {
  private readonly password = config.appPassword;
  private readonly key: Buffer;

  constructor() {
    if (!this.password) {
      throw new Error('APP_PASSWORD is not set; the API will not start without it');
    }
    this.key = scryptSync(this.password, 'cafe-kitchen-session', 32);
  }

  isPassword(candidate: unknown): boolean {
    return typeof candidate === 'string' && equals(candidate, this.password);
  }

  create(): string {
    const expiry = String(Date.now() + SESSION_SECONDS * 1000);
    return `${expiry}.${this.sign(expiry)}`;
  }

  isValid(cookieHeader: string | undefined): boolean {
    const prefix = `${SESSION_COOKIE}=`;
    const token = cookieHeader
      ?.split(';')
      .map((part) => part.trim())
      .find((part) => part.startsWith(prefix))
      ?.slice(prefix.length);
    const [expiry = '', signature = ''] = token?.split('.') ?? [];
    return equals(signature, this.sign(expiry)) && Number(expiry) > Date.now();
  }

  private sign(value: string): string {
    return createHmac('sha256', this.key).update(value).digest('base64url');
  }
}
