import type { Geometry, MultiPolygon, Polygon } from "geojson";
import {
  type DateRange,
  type Dated,
  isValidDuring,
} from "../src/snapshot/isValidOn.ts";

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

/** An OHM element's English name, else its native name. */
export function nameEnOf(tags: Record<string, string>): string {
  return tags["name:en"] ?? tags.name ?? "";
}

/**
 * A relation's area, if it is one that a Timeline can draw: valid at some
 * point in the range, with dates, and assembled into polygons.
 */
export function areaDuring(
  geometry: Geometry,
  dates: Dated,
  range: DateRange,
): Polygon | MultiPolygon | null {
  if (!isValidDuring(dates, range)) {
    return null;
  }
  return geometry.type === "Polygon" || geometry.type === "MultiPolygon"
    ? geometry
    : null;
}
