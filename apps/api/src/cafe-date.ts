import { config } from './config.js';

/** Today's calendar day (YYYY-MM-DD) where the café is, whatever the server's time zone. */
export function cafeToday(now = new Date()): string {
  // The en-CA locale formats dates as YYYY-MM-DD.
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: config.cafeTimeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now);
}
