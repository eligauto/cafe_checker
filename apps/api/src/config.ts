export const config = {
  databaseUrl: process.env.DATABASE_URL ?? 'postgres://cafe:cafe@localhost:5432/cafe',
  /** Every "today" and the 14:00 cutoff are computed in this time zone. */
  cafeTimeZone: process.env.CAFE_TIMEZONE ?? 'Europe/Copenhagen',
  /** Shared team password. A getter, so it is read when the app starts. */
  get appPassword() {
    return process.env.APP_PASSWORD ?? '';
  },
  secureCookies: process.env.NODE_ENV === 'production',
  port: Number(process.env.PORT ?? 3000),
};
