import type { RegionProperties } from "./snapshotFeature.ts";

/**
 * How a Region is labelled: by the name history books use for it, such as
 * Polish Corridor, else by its own name.
 */
export function regionLabel(
  region: Pick<RegionProperties, "nameEn" | "knownAs">,
): string {
  return region.knownAs || region.nameEn;
}
