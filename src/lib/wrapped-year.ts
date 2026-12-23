/** The recap for a year opens on 1 December (Nairobi time); until then the previous year's stays up. */
export function wrappedPeriod(now = new Date()) {
  const nairobi = new Date(now.getTime() + 3 * 60 * 60 * 1000); // Kenya is UTC+3 all year
  const year =
    nairobi.getUTCMonth() === 11 ? nairobi.getUTCFullYear() : nairobi.getUTCFullYear() - 1;
  return {
    year,
    start: new Date(`${year}-01-01T00:00:00+03:00`).toISOString(),
    end: new Date(`${year + 1}-01-01T00:00:00+03:00`).toISOString(),
  };
}
