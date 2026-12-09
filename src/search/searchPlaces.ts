import {
  isPlace,
  type PlaceProperties,
  type Snapshot,
  type TimelineData,
} from "@/snapshot/snapshotFeature";
import { foldName } from "./foldName.ts";

/** A place Place Search found, as the current Snapshot shows it. */
export interface PlaceResult {
  /** The version of the place on the current Snapshot. */
  place: PlaceProperties;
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

/**
 * Finds places by any name any of their versions has had, and returns each
 * place once, as the Snapshot shows it. The date never changes, so places
 * missing from the Snapshot are left out.
 */
export function searchPlaces(
  data: TimelineData,
  snapshot: Snapshot,
  query: string,
): PlaceResult[] {
  const wanted = foldName(query.trim());
  if (wanted === "") {
    return [];
  }
  const versionsOf = new Map<number, PlaceProperties[]>();
  for (const { properties } of data.features.filter(isPlace)) {
    versionsOf.set(properties.placeId, [
      ...(versionsOf.get(properties.placeId) ?? []),
      properties,
    ]);
  }
  const found = snapshot.features
    .filter(isPlace)
    .flatMap(({ properties: place }) => {
      // The shown version's own names come first, so a match on the name the
      // place has on the Snapshot's date is the one reported.
      const names = [place, ...(versionsOf.get(place.placeId) ?? [])].flatMap(
        namesOf,
      );
      const matchedName =
        names.find((name) => foldName(name).startsWith(wanted)) ??
        names.find((name) => foldName(name).includes(wanted));
      return matchedName ? [{ place, matchedName }] : [];
    });
  const startsWithQuery = (result: PlaceResult) =>
    foldName(result.matchedName).startsWith(wanted);
  return found.toSorted(
    (a, b) =>
      Number(startsWithQuery(b)) - Number(startsWithQuery(a)) ||
      b.place.population - a.place.population,
  );
}
