import { type DateRange, isValidDuring } from "../src/snapshot/isValidOn.ts";
import type { RegionFeature } from "../src/snapshot/snapshotFeature.ts";
import { datesOf, type OhmRelation } from "./toCountryFeature.ts";

/** An entry in the hand-kept list of Region relations (see regions.ts). */
export interface RegionEntry {
  /** The OpenHistoricalMap relation id. */
  id: number;
  /** The name history books use, where the relation's own name differs. */
  knownAs?: string;
  /**
   * A corrected start date, where OHM's is too coarse: a bare "1938" means
   * 1 January, which can overlap the version before it.
   */
  start?: string;
}

/** Turns an OHM relation from the Region list into a Region feature. */
export function toRegionFeature(
  relation: OhmRelation,
  entry: RegionEntry,
  range: DateRange,
): RegionFeature | null {
  const { tags, geometry } = relation;
  const dates = {
    ...datesOf(tags),
    ...(entry.start ? { start: entry.start } : {}),
  };
  if (!isValidDuring(dates, range)) {
    return null;
  }
  if (geometry.type !== "Polygon" && geometry.type !== "MultiPolygon") {
    return null;
  }
  return {
    type: "Feature",
    geometry,
    properties: {
      id: relation.id,
      kind: "region",
      ...dates,
      nameEn: tags["name:en"] ?? tags.name ?? "",
      knownAs: entry.knownAs ?? "",
    },
  };
}
