import { describe, expect, it } from "vitest";
import { isValidOn } from "./isValidOn.ts";

describe("isValidOn", () => {
  it("includes a feature on its start date", () => {
    expect(isValidOn({ start: "1939-08-31", end: "" }, "1939-08-31")).toBe(
      true,
    );
  });

  it("excludes a feature on its end date", () => {
    expect(
      isValidOn({ start: "1918-11-11", end: "1939-09-01" }, "1939-09-01"),
    ).toBe(false);
  });

  it("excludes a feature with no start date", () => {
    expect(isValidOn({ start: "", end: "1945-05-08" }, "1939-08-31")).toBe(
      false,
    );
  });

  it("excludes a feature from the first day of the year its bare-year end date names", () => {
    expect(isValidOn({ start: "1918", end: "1939" }, "1939-01-01")).toBe(false);
  });

  it("includes a feature until the last day before its bare-year end date", () => {
    expect(isValidOn({ start: "1918", end: "1939" }, "1938-12-31")).toBe(true);
  });

  it("treats only the later of two consecutive versions as valid on the date they share", () => {
    const before = { start: "1938-03-13", end: "1939-10-08" };
    const after = { start: "1939-10-08", end: "1945-05-08" };
    const valid = [before, after].filter((version) =>
      isValidOn(version, "1939-10-08"),
    );
    expect(valid).toEqual([after]);
  });

  it("includes a feature whose start year has fewer than four digits", () => {
    expect(isValidOn({ start: "301", end: "" }, "1939-08-31")).toBe(true);
  });
});
