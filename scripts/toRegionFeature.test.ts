import type { Polygon } from "geojson";
import { describe, expect, it } from "vitest";
import { toRegionFeature } from "./toRegionFeature.ts";

const WWII_EUROPE = { from: "1938-01-01", to: "1946-01-01" };

const square: Polygon = {
  type: "Polygon",
  coordinates: [
    [
      [18, 53],
      [19, 53],
      [19, 54],
      [18, 54],
      [18, 53],
    ],
  ],
};

function relation(tags: Record<string, string>) {
  return { id: 2741460, geometry: square, tags };
}

const POMORSKIE = {
  name: "Województwo Pomorskie",
  "name:en": "Pomeranian Voivodeship",
  start_date: "1938",
  end_date: "1939-09",
};

describe("toRegionFeature", () => {
  it("maps a Region relation's OHM tags onto Region feature properties", () => {
    expect(
      toRegionFeature(relation(POMORSKIE), { id: 2741460 }, WWII_EUROPE),
    ).toEqual({
      type: "Feature",
      geometry: square,
      properties: {
        id: 2741460,
        kind: "region",
        start: "1938",
        end: "1939-09",
        nameEn: "Pomeranian Voivodeship",
        knownAs: "",
      },
    });
  });

  it("takes the start date from the Region list where the list corrects it", () => {
    const corrected = toRegionFeature(
      relation(POMORSKIE),
      { id: 2741460, start: "1938-04-01" },
      WWII_EUROPE,
    );
    expect(corrected?.properties.start).toBe("1938-04-01");
  });

  it("rejects a Region that ended before the Timeline starts", () => {
    const early = relation({
      ...POMORSKIE,
      start_date: "1454",
      end_date: "1773",
    });
    expect(toRegionFeature(early, { id: 2741460 }, WWII_EUROPE)).toBeNull();
  });

  it("rejects a Region whose relation assembled into no area", () => {
    const line = {
      ...relation(POMORSKIE),
      geometry: {
        type: "LineString" as const,
        coordinates: [
          [18, 53],
          [19, 54],
        ],
      },
    };
    expect(toRegionFeature(line, { id: 2741460 }, WWII_EUROPE)).toBeNull();
  });

  it("keeps the name history books use from the Region list", () => {
    const corridor = toRegionFeature(
      relation(POMORSKIE),
      { id: 2741460, knownAs: "Polish Corridor" },
      WWII_EUROPE,
    );
    expect(corridor?.properties.knownAs).toBe("Polish Corridor");
  });

  it("falls back to the native name when the relation has no English one", () => {
    const sudetenland = toRegionFeature(
      relation({
        name: "Reichsgau Sudetenland",
        start_date: "1939-05-01",
        end_date: "1945-05-08",
      }),
      { id: 2856864 },
      WWII_EUROPE,
    );
    expect(sudetenland?.properties.nameEn).toBe("Reichsgau Sudetenland");
  });
});
