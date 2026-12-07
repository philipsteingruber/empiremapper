import type { Position } from "geojson";
import { isValidOn } from "../src/snapshot/isValidOn.ts";
import type {
  SnapshotFeature,
  UncolouredFeature,
} from "../src/snapshot/snapshotFeature.ts";

function verticesOf(feature: UncolouredFeature): Position[] {
  const { geometry } = feature;
  const polygons =
    geometry.type === "Polygon" ? [geometry.coordinates] : geometry.coordinates;
  return polygons.flat(2);
}

/** Whether two features exist on at least one common day. */
function coexist(a: UncolouredFeature, b: UncolouredFeature): boolean {
  return (
    isValidOn(a.properties, b.properties.start) ||
    isValidOn(b.properties, a.properties.start)
  );
}

/**
 * For each feature, the indices of features that touch it and exist at the
 * same time as it. OHM
 * borders are built from shared ways, so neighbours share exact vertices.
 */
function touchingNeighbours(features: UncolouredFeature[]): Set<number>[] {
  const featuresAtVertex = new Map<string, Set<number>>();
  features.forEach((feature, index) => {
    for (const [x, y] of verticesOf(feature)) {
      const key = `${x},${y}`;
      const atVertex = featuresAtVertex.get(key) ?? new Set<number>();
      atVertex.add(index);
      featuresAtVertex.set(key, atVertex);
    }
  });

  const neighbours = features.map(() => new Set<number>());
  for (const atVertex of featuresAtVertex.values()) {
    for (const a of atVertex) {
      for (const b of atVertex) {
        if (a !== b && coexist(features[a], features[b])) {
          neighbours[a].add(b);
        }
      }
    }
  }
  return neighbours;
}

/**
 * Chooses a fill palette index per feature so that touching Countries never
 * share a colour while they coexist: a greedy graph colouring.
 */
export function assignFillColors(
  features: UncolouredFeature[],
  paletteSize: number,
): SnapshotFeature[] {
  const neighbours = touchingNeighbours(features);
  const fills: number[] = [];
  features.forEach((_feature, index) => {
    const taken = new Set(
      [...neighbours[index]]
        .map((neighbour) => fills[neighbour])
        .filter((fill) => fill !== undefined),
    );
    let fill = 0;
    while (taken.has(fill) && fill < paletteSize - 1) {
      fill++;
    }
    fills[index] = fill;
  });
  return features.map((feature, index) => ({
    ...feature,
    properties: { ...feature.properties, fill: fills[index] },
  }));
}
