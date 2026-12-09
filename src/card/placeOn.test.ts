import { describe, expect, it } from "vitest";
import { isoDate } from "@/date/isoDate";
import type {
  PlaceFeature,
  PlaceProperties,
  Snapshot,
  TimelineData,
} from "@/snapshot/snapshotFeature";
import { snapshotOn } from "@/snapshot/snapshotOn";
import { placeOn } from "./placeOn.ts";

function place(
  id: number,
  placeId: number,
  historicalName: string,
): PlaceProperties {
  return {
    id,
    kind: "place",
    start: "1938-01-01",
    end: "",
    placeId,
    historicalName,
    modernName: "Lviv",
    alternateNames: [],
    otherPeriodNames: [],
    population: 0,
    capital: false,
  };
}

/** A Snapshot showing the given places, all of which exist on its date. */
function snapshot(...places: PlaceProperties[]): Snapshot {
  const data: TimelineData = {
    type: "FeatureCollection",
    features: places.map((properties): PlaceFeature => ({
      type: "Feature",
      geometry: { type: "Point", coordinates: [24.03, 49.84] },
      properties,
    })),
  };
  return snapshotOn(data, isoDate("1939-08-31"));
}

const lwow = place(1, 1, "Lwów");
const lemberg = place(2, 1, "Lemberg");
const krakow = place(3, 3, "Kraków");

describe("placeOn", () => {
  it("finds the same version of a place while the Snapshot still shows it", () => {
    expect(placeOn(snapshot(krakow, lwow), lwow)).toBe(lwow);
  });

  it("finds the place's renamed version once the Snapshot shows that one instead", () => {
    expect(placeOn(snapshot(krakow, lemberg), lwow)).toBe(lemberg);
  });

  it("finds nothing when the Snapshot does not show the place at all", () => {
    expect(placeOn(snapshot(krakow), lwow)).toBeNull();
  });
});
