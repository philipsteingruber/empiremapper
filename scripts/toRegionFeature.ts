import type { DateRange } from "../src/snapshot/isValidOn.ts";
import type { RegionFeature } from "../src/snapshot/snapshotFeature.ts";
import {
  areaDuring,
  datesOf,
  nameEnOf,
  type OhmRelation,
} from "./ohmRelation.ts";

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

/**
 * Turns an OHM relation from the Region list into a Region feature, or null
 * when the relation is outside the range or assembled into no area.
 */
export function toRegionFeature(
  relation: OhmRelation,
  entry: RegionEntry,
  range: DateRange,
): RegionFeature | null {
  const { tags } = relation;
  const dates = {
    ...datesOf(tags),
    ...(entry.start ? { start: entry.start } : {}),
  };
  const geometry = areaDuring(relation.geometry, dates, range);
  if (!geometry) {
    return null;
  }
  return {
    type: "Feature",
    geometry,
    properties: {
      id: relation.id,
      kind: "region",
      ...dates,
      nameEn: nameEnOf(tags),
      knownAs: entry.knownAs ?? "",
    },
  };
}
