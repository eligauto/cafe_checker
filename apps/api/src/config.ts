export const config = {
  databaseUrl: process.env.DATABASE_URL ?? 'postgres://cafe:cafe@localhost:5432/cafe',
  /** Every "today" and the 12:00 cutoff are computed in this time zone. */
  cafeTimeZone: process.env.CAFE_TIMEZONE ?? 'Europe/Copenhagen',
  port: Number(process.env.PORT ?? 3000),
};
