import {
  isPlace,
  type PlaceProperties,
  type Snapshot,
} from "@/snapshot/snapshotFeature";

/**
 * The version of a place that a Snapshot shows: the same feature if it is
 * still there, otherwise the version sharing its placeId, since a renaming
 * (Lwów to Lemberg) is a new OpenHistoricalMap node for the same place.
 * Null when the place is not on the Snapshot at all.
 */
export function placeOn(
  snapshot: Snapshot,
  place: PlaceProperties,
): PlaceProperties | null {
  const places = snapshot.features
    .filter(isPlace)
    .map((feature) => feature.properties);
  return (
    places.find(({ id }) => id === place.id) ??
    places.find(({ placeId }) => placeId === place.placeId) ??
    null
  );
}
