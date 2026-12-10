import { describe, expect, it } from "vitest";
import { isoDate } from "@/date/isoDate";
import type {
  Snapshot,
  CountryFeature,
  CountryProperties,
  TimelineData,
} from "@/snapshot/snapshotFeature";
import { snapshotOn } from "@/snapshot/snapshotOn";
import { countryOn } from "./countryOn.ts";

function country(
  id: number,
  nameEn: string,
  wikidata: string,
): CountryProperties {
  return {
    id,
    kind: "country",
    start: "1938-01-01",
    end: "",
    nameEn,
    nameNative: nameEn,
    wikidata,
    wikipedia: nameEn,
    dependency: false,
    controlledBy: "",
    fill: 0,
  };
}

/** A Snapshot showing the given Countries, all of which exist on its date. */
function snapshot(...countries: CountryProperties[]): Snapshot {
  const data: TimelineData = {
    type: "FeatureCollection",
    features: countries.map((properties): CountryFeature => ({
      type: "Feature",
      geometry: { type: "Polygon", coordinates: [] },
      properties,
    })),
  };
  return snapshotOn(data, isoDate("1939-08-31"));
}

const reich1939 = country(1, "German Reich", "Q1206012");
const reich1940 = country(2, "German Reich", "Q1206012");
const poland = country(3, "Poland", "Q207272");

describe("countryOn", () => {
  it("returns the Country itself while the Snapshot still shows it", () => {
    expect(countryOn(snapshot(reich1939, poland), reich1939)).toBe(reich1939);
  });

  it("returns the Country's version on the Snapshot after its borders change", () => {
    expect(countryOn(snapshot(reich1940), reich1939)).toBe(reich1940);
  });

  it("returns null once the Country no longer exists", () => {
    expect(countryOn(snapshot(reich1940), poland)).toBeNull();
  });

  it("never matches a Country without a Wikidata item to another one without", () => {
    const unknown = country(4, "Unknown", "");
    const otherUnknown = country(5, "Other unknown", "");

    expect(countryOn(snapshot(otherUnknown), unknown)).toBeNull();
  });
});
