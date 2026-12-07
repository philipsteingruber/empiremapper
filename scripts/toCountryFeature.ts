import type { Geometry } from "geojson";
import {
  type DateRange,
  type Dated,
  isValidDuring,
} from "../src/snapshot/isValidOn.ts";
import type { UncolouredFeature } from "../src/snapshot/snapshotFeature.ts";

/** An OpenHistoricalMap relation with its geometry already assembled. */
export interface OhmRelation {
  id: number;
  tags: Record<string, string>;
  geometry: Geometry;
}

/** An OHM element's start and end dates; "" where a tag is missing. */
export function datesOf(tags: Record<string, string>): Dated {
  return { start: tags.start_date ?? "", end: tags.end_date ?? "" };
}

/**
 * Turns an OHM relation into a Country feature for a Timeline's data file.
 */
export function toCountryFeature(
  relation: OhmRelation,
  range: DateRange,
): UncolouredFeature | null {
  const { tags, geometry } = relation;
  if (tags.admin_level !== "2") {
    return null;
  }
  const dates = datesOf(tags);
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
      kind: "country",
      ...dates,
      nameEn: tags["name:en"] ?? tags.name ?? "",
      nameNative: tags.name ?? "",
      wikidata: tags.wikidata ?? "",
      wikipedia: tags.wikipedia ?? "",
    },
  };
}
