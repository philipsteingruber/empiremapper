import { describe, expect, it } from "vitest";
import {
  dayNumber,
  isoDateFromDayNumber,
  wholeDayNumber,
} from "./dayNumber.ts";
import { isoDate } from "./isoDate.ts";

describe("dayNumber", () => {
  it("counts one more for the next calendar day", () => {
    expect(
      dayNumber(isoDate("1939-09-01")) - dayNumber(isoDate("1939-08-31")),
    ).toBe(1);
  });

  it("counts the leap day of a leap year", () => {
    expect(
      dayNumber(isoDate("1940-03-01")) - dayNumber(isoDate("1940-02-28")),
    ).toBe(2);
  });
});

describe("wholeDayNumber", () => {
  it("rounds a fractional slider value to the nearest day", () => {
    const day = dayNumber(isoDate("1941-05-15"));
    expect(wholeDayNumber(day + 0.4)).toBe(day);
  });
});

describe("isoDateFromDayNumber", () => {
  it("returns the date a day number was counted from", () => {
    const date = isoDate("1941-05-15");
    expect(isoDateFromDayNumber(dayNumber(date))).toBe(date);
  });

  it("writes single-digit months and days with a leading zero", () => {
    expect(isoDateFromDayNumber(dayNumber(isoDate("1940-01-05")))).toBe(
      "1940-01-05",
    );
  });
});
