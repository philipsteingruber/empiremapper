import type { PlaceProperties } from "@/snapshot/snapshotFeature";

/** Capitals show from this zoom, the whole of Europe in view. */
const CAPITAL_MIN_ZOOM = 3;

/**
 * Cities by size: each shows from the zoom of the first band its population
 * reaches. Anything smaller, or of unknown size, shows from the last zoom.
 */
const POPULATION_BANDS = [
  { atLeast: 1_000_000, minZoom: 4 },
  { atLeast: 300_000, minZoom: 5 },
  { atLeast: 100_000, minZoom: 6 },
];
const SMALLEST_MIN_ZOOM = 7;

/** Every zoom at which places first show, from the first to the last. */
export const PLACE_ZOOMS = [
  CAPITAL_MIN_ZOOM,
  ...POPULATION_BANDS.map(({ minZoom }) => minZoom),
  SMALLEST_MIN_ZOOM,
];

/**
 * The zoom at which a place's label first shows: capitals and large cities
 * when zoomed out, more places as the reader zooms in.
 */
export function placeMinZoom(
  place: Pick<PlaceProperties, "population" | "capital">,
): number {
  if (place.capital) {
    return CAPITAL_MIN_ZOOM;
  }
  return (
    POPULATION_BANDS.find(({ atLeast }) => place.population >= atLeast)
      ?.minZoom ?? SMALLEST_MIN_ZOOM
  );
}
