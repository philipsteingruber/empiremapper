import { describe, expect, it } from "vitest";
import { placeLabel } from "./placeLabel.ts";

describe("placeLabel", () => {
  it("follows the Historical Name with the Modern Name in parentheses when they differ", () => {
    expect(
      placeLabel({ historicalName: "Breslau", modernName: "Wrocław" }),
    ).toBe("Breslau (Wrocław)");
  });

  it("shows only the Historical Name when the place has the same name today", () => {
    expect(
      placeLabel({ historicalName: "Warszawa", modernName: "Warszawa" }),
    ).toBe("Warszawa");
  });

  it("shows only the Historical Name when the Modern Name is unknown", () => {
    expect(placeLabel({ historicalName: "Memel", modernName: "" })).toBe(
      "Memel",
    );
  });
});
