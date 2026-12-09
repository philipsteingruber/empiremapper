import type { IsoDate } from "./isoDate.ts";

/**
 * A date as a whole number of days, so a slider can move one day at a time.
 * Counted in UTC, so daylight saving never skips or repeats a day. Only
 * `dayNumber` and `wholeDayNumber` make one, so a slider position or tick
 * fraction can't pass for a day.
 */
export type DayNumber = number & { readonly __brand: "DayNumber" };

const MS_PER_DAY = 86_400_000;

/** The day number of an IsoDate. */
export function dayNumber(date: IsoDate): DayNumber {
  const [year, month, day] = date.split("-").map(Number);
  return (Date.UTC(year, month - 1, day) / MS_PER_DAY) as DayNumber;
}

/** A slider's raw value as a day number, rounded to the nearest whole day. */
export function wholeDayNumber(value: number): DayNumber {
  return Math.round(value) as DayNumber;
}

/** The IsoDate a day number was counted from: the reverse of `dayNumber`. */
export function isoDateFromDayNumber(day: DayNumber): IsoDate {
  // Every whole day number is a real calendar date, so the brand holds.
  return new Date(day * MS_PER_DAY).toISOString().slice(0, 10) as IsoDate;
}
