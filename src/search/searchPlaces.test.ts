import { describe, expect, it } from "vitest";
import { isoDate } from "@/date/isoDate";
import type {
  PlaceFeature,
  PlaceProperties,
  TimelineData,
} from "@/snapshot/snapshotFeature";
import { searchPlaces } from "./searchPlaces.ts";

function place(
  id: number,
  placeId: number,
  historicalName: string,
  dates: { start: string; end: string },
  names: Partial<PlaceProperties> = {},
): PlaceProperties {
  return {
    id,
    kind: "place",
    ...dates,
    placeId,
    historicalName,
    modernName: "",
    alternateNames: [],
    otherPeriodNames: [],
    population: 0,
    capital: false,
    ...names,
  };
}

/** Where every test place is drawn. */
const POINT: [number, number] = [24.03, 49.84];

function timeline(...places: PlaceProperties[]): TimelineData {
  return {
    type: "FeatureCollection",
    features: places.map((properties): PlaceFeature => ({
      type: "Feature",
      geometry: { type: "Point", coordinates: [...POINT] },
      properties,
    })),
  };
}

/** Searches the places as the map shows them on 31 Aug 1939. */
function search(data: TimelineData, query: string) {
  return searchPlaces(data, isoDate("1939-08-31"), query);
}

const INTERWAR = { start: "1918-11-14", end: "1939-12-04" };
const OCCUPIED = { start: "1941-08-01", end: "1944-07-27" };

const lwow = place(1, 1, "Lwów", INTERWAR, {
  modernName: "Lviv",
  alternateNames: ["Lwiw"],
});
const lemberg = place(2, 1, "Lemberg", OCCUPIED, { modernName: "Lviv" });
const krakow = place(3, 3, "Kraków", INTERWAR);

describe("searchPlaces", () => {
  it("finds a place by the name it has on the current date", () => {
    expect(search(timeline(lwow, krakow), "Kraków")).toEqual([
      { place: krakow, at: POINT, matchedName: "Kraków" },
    ]);
  });

  it("returns a place's version on the current date when a name from another period matches", () => {
    expect(
      search(timeline(lwow, lemberg, krakow), "Lemberg").map(
        (result) => result.place,
      ),
    ).toEqual([lwow]);
  });

  it("reports the name from another period that matched", () => {
    expect(
      search(timeline(lwow, lemberg, krakow), "Lemberg").map(
        (result) => result.matchedName,
      ),
    ).toEqual(["Lemberg"]);
  });

  it("reports the current name as the match when it matches as well as an older one", () => {
    expect(search(timeline(lemberg, lwow), "L")).toEqual([
      { place: lwow, at: POINT, matchedName: "Lwów" },
    ]);
  });

  it("lists places whose name starts with the query before those that only contain it", () => {
    const konigsberg = place(4, 4, "Königsberg", INTERWAR);
    const bergen = place(5, 5, "Bergen", INTERWAR);
    expect(
      search(timeline(konigsberg, bergen), "berg").map(
        (result) => result.place,
      ),
    ).toEqual([bergen, konigsberg]);
  });

  it("lists bigger places first among names that match equally well", () => {
    const berdychiv = place(6, 6, "Berdychiv", INTERWAR, { population: 60000 });
    const berlin = place(7, 7, "Berlin", INTERWAR, { population: 4300000 });
    expect(
      search(timeline(berdychiv, berlin), "ber").map((result) => result.place),
    ).toEqual([berlin, berdychiv]);
  });

  it("leaves out a place that is not on the map on the current date", () => {
    expect(search(timeline(lemberg, krakow), "Lemberg")).toEqual([]);
  });

  it("finds nothing while the query is blank", () => {
    expect(search(timeline(lwow, krakow), "")).toEqual([]);
  });
});
