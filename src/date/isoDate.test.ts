import { describe, expect, it } from "vitest";
import { isIsoDate, isoDate } from "./isoDate.ts";

describe("isIsoDate", () => {
  it("accepts a full date written year, month, day", () => {
    expect(isIsoDate("1939-08-31")).toBe(true);
  });

  it("accepts the leap day of a leap year", () => {
    expect(isIsoDate("1940-02-29")).toBe(true);
  });

  it("rejects a day the calendar does not have", () => {
    expect(isIsoDate("1939-02-29")).toBe(false);
  });

  it("rejects a bare-year OpenHistoricalMap date", () => {
    expect(isIsoDate("1939")).toBe(false);
  });

  it("rejects a date written for reading", () => {
    expect(isIsoDate("31 Aug 1939")).toBe(false);
  });
});

describe("isoDate", () => {
  it("throws on a string that is not a calendar date", () => {
    expect(() => isoDate("1939-13-01")).toThrow(/not a YYYY-MM-DD date/);
  });
});
