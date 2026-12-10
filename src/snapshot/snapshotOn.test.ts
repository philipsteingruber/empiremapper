import { describe, expect, it } from "vitest";
import { isoDate } from "@/date/isoDate";
import type {
  CountryFeature,
  PlaceFeature,
  TimelineData,
} from "./snapshotFeature.ts";
import { sameFeatures, snapshotOn } from "./snapshotOn.ts";

function country(nameEn: string, start: string, end: string): CountryFeature {
  return {
    type: "Feature",
    geometry: { type: "Polygon", coordinates: [] },
    properties: {
      id: 1,
      kind: "country",
      start,
      end,
      nameEn,
      nameNative: nameEn,
      wikidata: "",
      wikipedia: "",
      dependency: false,
      controlledBy: "",
      fill: 0,
    },
  };
}

function placeVersion(
  id: number,
  historicalName: string,
  start: string,
): PlaceFeature {
  return {
    type: "Feature",
    geometry: { type: "Point", coordinates: [25.28, 54.69] },
    properties: {
      id,
      kind: "place",
      start,
      end: "",
      placeId: 1,
      historicalName,
      modernName: "Vilnius",
      alternateNames: [],
      otherPeriodNames: [],
      population: 0,
      capital: false,
    },
  };
}

describe("snapshotOn", () => {
  it("shows only the latest-starting version of a place whose versions overlap on the date", () => {
    const wilno = placeVersion(1, "Wilno", "1922-04-18");
    const vilnius = placeVersion(2, "Vilnius", "1939-10-10");
    const data: TimelineData = {
      type: "FeatureCollection",
      features: [vilnius, wilno],
    };

    expect(snapshotOn(data, isoDate("1940-01-01")).features).toEqual([vilnius]);
  });

  it("keeps only the features that exist on the date", () => {
    const danzig = country("Free City of Danzig", "1920-11-15", "1939-09-02");
    const poland = country("Poland", "1918-11-11", "1939-09-28");
    const slovakia = country("Slovak Republic", "1939-03-14", "1945-04-04");
    const czechoslovakia = country(
      "Czechoslovakia",
      "1918-10-28",
      "1939-03-14",
    );
    const data: TimelineData = {
      type: "FeatureCollection",
      features: [danzig, poland, slovakia, czechoslovakia],
    };

    expect(snapshotOn(data, isoDate("1939-08-31")).features).toEqual([
      danzig,
      poland,
      slovakia,
    ]);
  });
});

describe("sameFeatures", () => {
  const danzig = country("Free City of Danzig", "1920-11-15", "1939-09-02");
  const poland = country("Poland", "1918-11-11", "1939-09-28");
  const data: TimelineData = {
    type: "FeatureCollection",
    features: [danzig, poland],
  };

  it("treats two dates with the same Countries as the same Snapshot", () => {
    expect(
      sameFeatures(
        snapshotOn(data, isoDate("1939-08-30")),
        snapshotOn(data, isoDate("1939-08-31")),
      ),
    ).toBe(true);
  });

  it("tells apart Snapshots where a Country has ended", () => {
    expect(
      sameFeatures(
        snapshotOn(data, isoDate("1939-09-01")),
        snapshotOn(data, isoDate("1939-09-02")),
      ),
    ).toBe(false);
  });

  it("tells apart Snapshots where one Country gives way to another", () => {
    const germanDanzig = country("German Reich", "1939-09-02", "1945-05-08");
    const swapped: TimelineData = {
      type: "FeatureCollection",
      features: [danzig, germanDanzig],
    };
    expect(
      sameFeatures(
        snapshotOn(swapped, isoDate("1939-09-01")),
        snapshotOn(swapped, isoDate("1939-09-02")),
      ),
    ).toBe(false);
  });
});
