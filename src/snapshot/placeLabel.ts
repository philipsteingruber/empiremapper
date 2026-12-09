import type { PlaceProperties } from "./snapshotFeature.ts";

/**
 * How a place is labelled on a Snapshot: "Breslau (Wrocław)" where the name
 * has changed since, just "Warszawa" where it hasn't or the Modern Name is
 * unknown.
 */
export function placeLabel(
  place: Pick<PlaceProperties, "historicalName" | "modernName">,
): string {
  const { historicalName, modernName } = place;
  if (modernName === "" || modernName === historicalName) {
    return historicalName;
  }
  return `${historicalName} (${modernName})`;
}
