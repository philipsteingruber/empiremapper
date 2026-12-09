/**
 * A real calendar date written YYYY-MM-DD, such as 1939-08-31: the date of a
 * Breakpoint or a Snapshot. OpenHistoricalMap dates ("1939", "1940-06") are
 * looser and stay plain strings. Only `isIsoDate` and `isoDate` make one, so
 * a date that reaches a Snapshot has been checked.
 */
export type IsoDate = string & { readonly __brand: "IsoDate" };

const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;

/** Whether a value is a real calendar date such as 1939-08-31 (not 1939-02-30). */
export function isIsoDate(value: unknown): value is IsoDate {
  if (typeof value !== "string") {
    return false;
  }
  const match = ISO_DATE.exec(value);
  if (!match) {
    return false;
  }
  const [, year, month, day] = match.map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

/** An IsoDate from a date written in code, such as a test's. Throws if it isn't one. */
export function isoDate(value: string): IsoDate {
  if (!isIsoDate(value)) {
    throw new Error(`${JSON.stringify(value)} is not a YYYY-MM-DD date`);
  }
  return value;
}
