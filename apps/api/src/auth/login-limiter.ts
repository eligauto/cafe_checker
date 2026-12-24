import { Injectable } from '@nestjs/common';

const MAX_FAILURES = 10;
const WINDOW_MS = 15 * 60 * 1000;

/** Slows down password guessing. Kept in memory: it resets when the API restarts. */
@Injectable()
export class LoginLimiter {
  private readonly failures = new Map<string, { count: number; until: number }>();

  isBlocked(ip: string): boolean {
    return (this.current(ip)?.count ?? 0) >= MAX_FAILURES;
  }

  recordFailure(ip: string): void {
    const entry = this.current(ip) ?? { count: 0, until: Date.now() + WINDOW_MS };
    entry.count += 1;
    this.failures.set(ip, entry);
  }

  reset(ip: string): void {
    this.failures.delete(ip);
  }

  private current(ip: string) {
    const entry = this.failures.get(ip);
    if (entry && entry.until <= Date.now()) {
      this.failures.delete(ip);
      return undefined;
    }
    return entry;
  }
}
