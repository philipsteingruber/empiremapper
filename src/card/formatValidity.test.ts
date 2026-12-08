import { describe, expect, it } from "vitest";
import { formatValidity } from "./formatValidity.ts";

describe("formatValidity", () => {
  it("writes full start and end dates as day, short month and year", () => {
    expect(formatValidity({ start: "1920-11-15", end: "1939-09-02" })).toBe(
      "15 Nov 1920 – 2 Sep 1939",
    );
  });

  it("writes a bare-year date as just the year", () => {
    expect(formatValidity({ start: "1918", end: "1939-09-02" })).toBe(
      "1918 – 2 Sep 1939",
    );
  });

  it("writes a year-month date as month and year without a day", () => {
    expect(formatValidity({ start: "1920-11-15", end: "1940-06" })).toBe(
      "15 Nov 1920 – Jun 1940",
    );
  });

  it("describes a Country with no end date as existing since its start", () => {
    expect(formatValidity({ start: "1918-11-11", end: "" })).toBe(
      "Since 11 Nov 1918",
    );
  });
});
