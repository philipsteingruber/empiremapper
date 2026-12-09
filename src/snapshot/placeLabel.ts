import type { PlaceProperties } from "./snapshotFeature.ts";

/**
 * How a place is labelled on a Snapshot: "Breslau (Wrocław)" where the name
 * has changed since, just "Warszawa" where it hasn't or the Modern Name is
 * unknown.
 */
export function placeLabel(place: PlaceNames): string {
  return isRenamed(place)
    ? `${place.historicalName} (${place.modernName})`
    : place.historicalName;
}

type PlaceNames = Pick<PlaceProperties, "historicalName" | "modernName">;

/** Whether a place is known today by another name than on its dates. */
export function isRenamed(place: PlaceNames): boolean {
  return place.modernName !== "" && place.modernName !== place.historicalName;
}
