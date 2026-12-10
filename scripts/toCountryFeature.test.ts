import type { Polygon } from "geojson";
import { describe, expect, it } from "vitest";
import { toCountryFeature } from "./toCountryFeature.ts";

const WWII_EUROPE = { from: "1938-01-01", to: "1946-01-01" };

const square: Polygon = {
  type: "Polygon",
  coordinates: [
    [
      [18, 54],
      [19, 54],
      [19, 55],
      [18, 55],
      [18, 54],
    ],
  ],
};

describe("toCountryFeature", () => {
  it("maps a Country relation's OHM tags onto Snapshot feature properties", () => {
    const feature = toCountryFeature(
      {
        id: 2758013,
        geometry: square,
        tags: {
          admin_level: "2",
          name: "Freie Stadt Danzig",
          "name:en": "Free City of Danzig",
          start_date: "1920-11-15",
          end_date: "1939-09-02",
          wikidata: "Q153445",
          wikipedia: "en:Free City of Danzig",
        },
      },
      WWII_EUROPE,
    );

    expect(feature).toEqual({
      type: "Feature",
      geometry: square,
      properties: {
        id: 2758013,
        kind: "country",
        start: "1920-11-15",
        end: "1939-09-02",
        nameEn: "Free City of Danzig",
        nameNative: "Freie Stadt Danzig",
        wikidata: "Q153445",
        wikipedia: "en:Free City of Danzig",
        dependency: false,
        controlledBy: "",
      },
    });
  });

  it("rejects an internal subdivision", () => {
    const prussia = relation({ admin_level: "4", start_date: "1918-11-09" });
    expect(toCountryFeature(prussia, WWII_EUROPE)).toBeNull();
  });

  it("rejects a Country that ended before the Timeline starts", () => {
    const memel = relation({
      admin_level: "2",
      start_date: "1920-02-15",
      end_date: "1923",
    });
    expect(toCountryFeature(memel, WWII_EUROPE)).toBeNull();
  });

  it("keeps a Country that comes into being during the Timeline", () => {
    const slovakia = relation({
      admin_level: "2",
      start_date: "1939-03-14",
      end_date: "1945-04-04",
    });
    expect(toCountryFeature(slovakia, WWII_EUROPE)).not.toBeNull();
  });

  it("rejects a Country that comes into being after the Timeline ends", () => {
    const westGermany = relation({
      admin_level: "2",
      start_date: "1949-05-23",
    });
    expect(toCountryFeature(westGermany, WWII_EUROPE)).toBeNull();
  });

  it("rejects a Country whose border does not close into an area", () => {
    const openBorder = {
      ...relation({ admin_level: "2", start_date: "1918" }),
      geometry: {
        type: "LineString" as const,
        coordinates: [
          [18, 54],
          [19, 55],
        ],
      },
    };
    expect(toCountryFeature(openBorder, WWII_EUROPE)).toBeNull();
  });

  it("keeps a protectorate as a Dependency", () => {
    const bohemia = relation({
      admin_level: "3",
      border_type: "protectorate",
      start_date: "1939-03-14",
      end_date: "1945-05-08",
    });
    expect(toCountryFeature(bohemia, WWII_EUROPE)?.properties.dependency).toBe(
      true,
    );
  });

  it("rejects an internal subdivision at admin level 3, such as Prussia", () => {
    const prussia = relation({
      admin_level: "3",
      border_type: "state",
      start_date: "1918-11-09",
      end_date: "1947-02-25",
    });
    expect(toCountryFeature(prussia, WWII_EUROPE)).toBeNull();
  });

  it("keeps a hand-listed relation as a Dependency even without its tags", () => {
    const morocco = relation({
      admin_level: "3",
      start_date: "1926-05-27",
      end_date: "1946-06-17",
    });
    expect(
      toCountryFeature(morocco, WWII_EUROPE, new Set([morocco.id]))?.properties
        .dependency,
    ).toBe(true);
  });
});

function relation(tags: Record<string, string>) {
  return { id: 1, geometry: square, tags: { name: "Test", ...tags } };
}
