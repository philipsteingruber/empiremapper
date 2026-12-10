import { describe, expect, it } from "vitest";
import { regionLabel } from "./regionLabel.ts";

describe("regionLabel", () => {
  it("labels a Region by the name history books use for it", () => {
    expect(
      regionLabel({
        nameEn: "Pomeranian Voivodeship",
        knownAs: "Polish Corridor",
      }),
    ).toBe("Polish Corridor");
  });

  it("labels a Region by its own name when books use no other", () => {
    expect(regionLabel({ nameEn: "Reichsgau Sudetenland", knownAs: "" })).toBe(
      "Reichsgau Sudetenland",
    );
  });
});
