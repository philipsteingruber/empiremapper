import type { Position } from "geojson";
import { coexist } from "../src/snapshot/isValidOn.ts";
import type { UncolouredFeature } from "../src/snapshot/snapshotFeature.ts";

function polygonsOf(feature: UncolouredFeature): Position[][][] {
  const { geometry } = feature;
  return geometry.type === "Polygon"
    ? [geometry.coordinates]
    : geometry.coordinates;
}

/** Even-odd ray casting: whether a point lies inside a ring. */
function inRing([x, y]: Position, ring: Position[]): boolean {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i];
    const [xj, yj] = ring[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) {
      inside = !inside;
    }
  }
  return inside;
}

function contains(feature: UncolouredFeature, point: Position): boolean {
  return polygonsOf(feature).some(
    ([outer, ...holes]) =>
      inRing(point, outer) && !holes.some((hole) => inRing(point, hole)),
  );
}

/**
 * The English name of the independent Country that contains a Dependency
 * while it exists, or "" if none does. A Dependency's border often runs along its controlling Country's,
 * so every vertex votes and the Country containing the most wins.
 */
export function controllingCountry(
  dependency: UncolouredFeature,
  countries: UncolouredFeature[],
): string {
  const vertices = polygonsOf(dependency).flat(2);
  let best = { nameEn: "", votes: 0 };
  const candidates = countries.filter(
    (country) =>
      !country.properties.dependency &&
      coexist(country.properties, dependency.properties),
  );
  for (const country of candidates) {
    const votes = vertices.filter((vertex) => contains(country, vertex)).length;
    if (votes > best.votes) {
      best = { nameEn: country.properties.nameEn, votes };
    }
  }
  return best.nameEn;
}
