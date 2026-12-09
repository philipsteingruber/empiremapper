import { describe, expect, it } from "vitest";
import { formatDate } from "./formatDate.ts";

describe("formatDate", () => {
  it("writes a full date as day, short month and year", () => {
    expect(formatDate("1939-08-31")).toBe("31 Aug 1939");
  });

  it("drops the leading zero from a single-digit day", () => {
    expect(formatDate("1939-09-02")).toBe("2 Sep 1939");
  });

  it("writes a year-month date as month and year", () => {
    expect(formatDate("1940-06")).toBe("Jun 1940");
  });

  it("writes a bare-year date as just the year", () => {
    expect(formatDate("1918")).toBe("1918");
  });
});
