import { describe, expect, it } from "vitest";
import { foldName } from "./foldName.ts";

describe("foldName", () => {
  it("drops accents so a name typed without them matches", () => {
    expect(foldName("Lwów")).toBe(foldName("lwow"));
  });

  it("spells out letters that have no accent to drop, such as the Polish ł", () => {
    expect(foldName("Łódź")).toBe(foldName("lodz"));
  });
});
