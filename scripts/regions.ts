import type { RegionEntry } from "./toRegionFeature.ts";

/**
 * The hand-kept list of Regions: OpenHistoricalMap relations for named areas
 * history books refer to. Only areas a relation defines are included; adding
 * an id here includes it on the next build.
 */
export const REGIONS: RegionEntry[] = [
  // The Pomeranian Voivodeship stands in for the Polish Corridor.
  { id: 2741477, knownAs: "Polish Corridor" },
  // Enlarged on 1 Apr 1938; OHM dates this version from a bare "1938",
  // which would overlap the version before it from 1 January.
  { id: 2741460, knownAs: "Polish Corridor", start: "1938-04-01" },
  { id: 2856864 },
];
