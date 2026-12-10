import type { Position } from "geojson";
import type { UncolouredFeature } from "../src/snapshot/snapshotFeature.ts";

/** A Country's polygons, each an outer ring followed by its holes. */
export function polygonsOf(feature: UncolouredFeature): Position[][][] {
  const { geometry } = feature;
  return geometry.type === "Polygon"
    ? [geometry.coordinates]
    : geometry.coordinates;
}

/** Every vertex of a Country's border, holes included. */
export function verticesOf(feature: UncolouredFeature): Position[] {
  return polygonsOf(feature).flat(2);
}
