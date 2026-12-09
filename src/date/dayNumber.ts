import type { IsoDate } from "./isoDate.ts";

const MS_PER_DAY = 86_400_000;

/**
 * A date as a whole number of days, so a slider can move one day at a time.
 * Counted in UTC, so daylight saving never skips or repeats a day.
 */
export function dayNumber(date: IsoDate): number {
  const [year, month, day] = date.split("-").map(Number);
  return Date.UTC(year, month - 1, day) / MS_PER_DAY;
}

/** The IsoDate a day number was counted from. */
export function dateOfDay(day: number): IsoDate {
  // Every whole day number is a real calendar date, so the brand holds.
  return new Date(Math.round(day) * MS_PER_DAY)
    .toISOString()
    .slice(0, 10) as IsoDate;
}
