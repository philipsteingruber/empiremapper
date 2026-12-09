import type { IsoDate } from "@/date/isoDate";
import {
  isPlace,
  type PlaceProperties,
  type TimelineData,
} from "@/snapshot/snapshotFeature";
import { snapshotOn } from "@/snapshot/snapshotOn";
import { foldName } from "./foldName.ts";

/** A place Place Search found, as the Snapshot on the search's date shows it. */
export interface PlaceResult {
  /** The version of the place on the Snapshot's date. */
  place: PlaceProperties;
  /** Where the place is drawn, as longitude and latitude. */
  at: [number, number];
  /** The name the query matched, which may come from another period. */
  matchedName: string;
}

function namesOf(version: PlaceProperties): string[] {
  return [
    version.historicalName,
    ...version.alternateNames,
    version.modernName,
  ].filter((name) => name !== "");
}

function versionsByPlace(data: TimelineData): Map<number, PlaceProperties[]> {
  const versions = new Map<number, PlaceProperties[]>();
  for (const { properties } of data.features.filter(isPlace)) {
    const known = versions.get(properties.placeId);
    if (known) {
      known.push(properties);
    } else {
      versions.set(properties.placeId, [properties]);
    }
  }
  return versions;
}

/**
 * Finds places by any name any of their versions has had, and returns each
 * place once, as the Snapshot on the date shows it. Choosing a result never
 * changes the date, so places missing from that Snapshot are left out.
 * Names that start with the query rank first, then bigger places.
 */
export function searchPlaces(
  data: TimelineData,
  date: IsoDate,
  query: string,
): PlaceResult[] {
  const foldedQuery = foldName(query.trim());
  if (foldedQuery === "") {
    return [];
  }
  const versionsOf = versionsByPlace(data);
  const found = snapshotOn(data, date)
    .features.filter(isPlace)
    .flatMap(({ properties: place, geometry }) => {
      // The shown version's own names come first, so a match on the name the
      // place has on the Snapshot's date is the one reported.
      const names = [place, ...(versionsOf.get(place.placeId) ?? [])].flatMap(
        namesOf,
      );
      const prefixMatch = names.find((name) =>
        foldName(name).startsWith(foldedQuery),
      );
      const matchedName =
        prefixMatch ??
        names.find((name) => foldName(name).includes(foldedQuery));
      if (!matchedName) {
        return [];
      }
      const [lng, lat] = geometry.coordinates;
      const result: PlaceResult = { place, at: [lng, lat], matchedName };
      return [{ result, startsWithQuery: prefixMatch !== undefined }];
    });
  return found
    .toSorted(
      (a, b) =>
        Number(b.startsWithQuery) - Number(a.startsWithQuery) ||
        b.result.place.population - a.result.place.population,
    )
    .map(({ result }) => result);
}
