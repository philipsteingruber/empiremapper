import { describe, expect, it } from "vitest";
import { isoDate } from "@/date/isoDate";
import type { SnapshotFeature, TimelineData } from "./snapshotFeature.ts";
import { sameFeatures, snapshotOn } from "./snapshotOn.ts";

function country(nameEn: string, start: string, end: string): SnapshotFeature {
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
      fill: 0,
    },
  };
}

describe("snapshotOn", () => {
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
