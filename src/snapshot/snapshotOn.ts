import type { IsoDate } from "@/date/isoDate";
import { isValidOn, startsLater } from "./isValidOn.ts";
import {
  isPlace,
  type PlaceFeature,
  type Snapshot,
  type SnapshotFeature,
  type TimelineData,
} from "./snapshotFeature.ts";

/**
 * Keeps one version per place. OHM dates sometimes let two versions of a
 * place overlap (Wilno and Vilnius); the one that started latest is the
 * newer state of the place, so it wins.
 */
function onePerPlace(features: SnapshotFeature[]): SnapshotFeature[] {
  const latest = new Map<number, PlaceFeature>();
  for (const feature of features.filter(isPlace)) {
    const current = latest.get(feature.properties.placeId);
    if (!current || startsLater(feature.properties, current.properties)) {
      latest.set(feature.properties.placeId, feature);
    }
  }
  return features.filter(
    (feature) =>
      !isPlace(feature) || latest.get(feature.properties.placeId) === feature,
  );
}

/**
 * The Snapshot for a date: the Timeline's features that exist on it, with
 * one version of each place.
 */
export function snapshotOn(data: TimelineData, date: IsoDate): Snapshot {
  return {
    type: "FeatureCollection",
    features: onePerPlace(
      data.features.filter((feature) => isValidOn(feature.properties, date)),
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
