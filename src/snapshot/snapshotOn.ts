import type { IsoDate } from "@/date/isoDate";
import { isValidOn } from "./isValidOn.ts";
import type { Snapshot, TimelineData } from "./snapshotFeature.ts";

/** The Snapshot for a date: the Timeline's features that exist on it. */
export function snapshotOn(data: TimelineData, date: IsoDate): Snapshot {
  return {
    type: "FeatureCollection",
    features: data.features.filter((feature) =>
      isValidOn(feature.properties, date),
    ),
  } as Snapshot;
}

/**
 * Whether two Snapshots of the same Timeline data hold the same features.
 * Most days change nothing, so the map is only redrawn when this is false.
 * Compares by identity: `snapshotOn` keeps the data's own feature objects.
 */
export function sameFeatures(a: Snapshot, b: Snapshot): boolean {
  return (
    a.features.length === b.features.length &&
    a.features.every((feature, index) => feature === b.features[index])
  );
}

const NOTHING: TimelineData = { type: "FeatureCollection", features: [] };

/** A Snapshot with nothing on it, drawn while a Timeline's data loads. */
export const EMPTY_SNAPSHOT = NOTHING as Snapshot;
