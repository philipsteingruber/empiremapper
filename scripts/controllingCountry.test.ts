import { describe, expect, it } from "vitest";
import type { UncolouredFeature } from "../src/snapshot/snapshotFeature.ts";
import { controllingCountry } from "./controllingCountry.ts";

/** A square area from (x, y) to (x + size, y + size). */
function country(
  id: number,
  nameEn: string,
  [x, y, size]: [number, number, number],
  dates: { start: string; end: string },
  dependency = false,
): UncolouredFeature {
  const status = dependency
    ? { dependency: true as const, controlledBy: null }
    : { dependency: false as const };
  return {
    type: "Feature",
    geometry: {
      type: "Polygon",
      coordinates: [
        [
          [x, y],
          [x + size, y],
          [x + size, y + size],
          [x, y + size],
          [x, y],
        ],
      ],
    },
    properties: {
      id,
      kind: "country",
      ...dates,
      nameEn,
      nameNative: nameEn,
      wikidata: "",
      wikipedia: "",
      ...status,
    },
  };
}

const WAR = { start: "1939-03-14", end: "1945-05-08" };

const protectorate = country(1, "Protectorate", [12, 49, 3], WAR, true);
const reich = country(2, "German Reich", [5, 45, 15], {
  start: "1938-03-13",
  end: "1945-05-23",
});
const poland = country(3, "Poland", [20, 49, 5], {
  start: "1918-11-11",
  end: "1939-09-28",
});

describe("controllingCountry", () => {
  it("names the Country whose border contains the Dependency", () => {
    expect(controllingCountry(protectorate, [poland, reich])).toBe(
      "German Reich",
    );
  });

  it("ignores a Country from another period that covered the same ground", () => {
    const czechoslovakia = country(4, "Czechoslovakia", [11, 48, 8], {
      start: "1918-10-28",
      end: "1939-03-14",
    });
    expect(controllingCountry(protectorate, [czechoslovakia, reich])).toBe(
      "German Reich",
    );
  });

  it("never names another Dependency as the controlling Country", () => {
    const enclosingColony = country(5, "Colony", [10, 47, 8], WAR, true);
    expect(controllingCountry(protectorate, [enclosingColony, reich])).toBe(
      "German Reich",
    );
  });

  it("names no Country when none contains the Dependency", () => {
    expect(controllingCountry(protectorate, [poland])).toBeNull();
  });
});
