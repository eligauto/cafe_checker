import { fileURLToPath } from 'node:url';

export const config = {
  databaseUrl: process.env.DATABASE_URL ?? 'postgres://cafe:cafe@localhost:5432/cafe',
  /** Every "today" and the 14:00 cutoff are computed in this time zone. */
  cafeTimeZone: process.env.CAFE_TIMEZONE ?? 'Europe/Copenhagen',
  /** Shared team password. A getter, so it is read when the app starts. */
  get appPassword() {
    return process.env.APP_PASSWORD ?? '';
  },
  /** Folder with the built web app. */
  get webDir() {
    return process.env.WEB_DIR ?? fileURLToPath(new URL('../../web/dist', import.meta.url));
  },
  /**
   * Header where the proxy in front of the API puts the visitor's address.
   * Set it only behind a proxy that overwrites it, or anyone could fake it.
   */
  get clientIpHeader() {
    return process.env.CLIENT_IP_HEADER?.toLowerCase();
  },
  secureCookies: process.env.NODE_ENV === 'production',
  port: Number(process.env.PORT ?? 3000),
};
