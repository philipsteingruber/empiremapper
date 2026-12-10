import { coexist } from "../src/snapshot/isValidOn.ts";
import type {
  CountryFeature,
  UncolouredFeature,
} from "../src/snapshot/snapshotFeature.ts";
import { verticesOf } from "./countryGeometry.ts";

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
        if (
          a !== b &&
          coexist(features[a].properties, features[b].properties)
        ) {
          neighbours[a].add(b);
        }
      }
    }
  }
  return neighbours;
}

/**
 * Links each Dependency to the Country controlling it as neighbours, so the
 * two never share a colour even where their borders never meet.
 */
function linkControllers(
  features: UncolouredFeature[],
  neighbours: Set<number>[],
): void {
  features.forEach(({ properties }, index) => {
    if (!properties.dependency || properties.controlledBy === null) {
      return;
    }
    features.forEach((other, otherIndex) => {
      if (
        !other.properties.dependency &&
        other.properties.nameEn === properties.controlledBy &&
        coexist(properties, other.properties)
      ) {
        neighbours[index].add(otherIndex);
        neighbours[otherIndex].add(index);
      }
    });
  });
}

/**
 * Chooses a fill palette index per feature so that touching Countries never
 * share a colour while they coexist, nor a Dependency and its controller: a
 * greedy graph colouring.
 */
export function assignFillColors(
  features: UncolouredFeature[],
  paletteSize: number,
): CountryFeature[] {
  const neighbours = touchingNeighbours(features);
  linkControllers(features, neighbours);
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
