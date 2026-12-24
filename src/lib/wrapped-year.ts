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

/** Current calendar year in Nairobi time, independent of the visitor's device timezone. */
export function nairobiYear(now = new Date()) {
  return new Date(now.getTime() + 3 * 60 * 60 * 1000).getUTCFullYear();
}

/** A November-only teaser for the Wrapped event launching on 1 December. */
export function wrappedTeaserYear(now = new Date()) {
  const nairobi = new Date(now.getTime() + 3 * 60 * 60 * 1000);
  return nairobi.getUTCMonth() === 10 ? nairobi.getUTCFullYear() : null;
}

/** The year being promoted from 1 December to 31 January, otherwise null. */
export function wrappedSeason(now = new Date()) {
  const month = new Date(now.getTime() + 3 * 60 * 60 * 1000).getUTCMonth();
  return month === 11 || month === 0 ? wrappedPeriod(now).year : null;
}
