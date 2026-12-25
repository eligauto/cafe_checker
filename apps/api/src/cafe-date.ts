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

/** Before this hour, café time, the app starts on Opening; from it on, on Closing. */
const CLOSING_FROM_HOUR = 14;

export function cafeScreen(now = new Date()): 'opening' | 'closing' {
  const hour = new Intl.DateTimeFormat('en-GB', {
    timeZone: config.cafeTimeZone,
    hour: '2-digit',
    hourCycle: 'h23',
  }).format(now);
  return Number(hour) < CLOSING_FROM_HOUR ? 'opening' : 'closing';
}
