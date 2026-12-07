import { isValidOn } from "./isValidOn.ts";
import type { TimelineData } from "./snapshotFeature.ts";

/** The Snapshot for a date: the Timeline's features that exist on it. */
export function snapshotOn(data: TimelineData, date: string): TimelineData {
  return {
    type: "FeatureCollection",
    features: data.features.filter((feature) =>
      isValidOn(feature.properties, date),
    ),
  };
}
