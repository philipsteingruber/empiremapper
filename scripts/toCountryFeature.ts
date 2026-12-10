import type { DateRange } from "../src/snapshot/isValidOn.ts";
import type { UncolouredFeature } from "../src/snapshot/snapshotFeature.ts";
import {
  areaDuring,
  datesOf,
  nameEnOf,
  type OhmRelation,
} from "./ohmRelation.ts";

/** The admin_level 3 border types that make a relation a Dependency. */
export const DEPENDENCY_BORDER_TYPES: ReadonlySet<string> = new Set([
  "protectorate",
  "colony",
  "mandate",
]);

/**
 * Turns an OHM relation into a Country feature for a Timeline's data file:
 * an independent Country (admin_level 2), or a Dependency (admin_level 3
 * tagged as a protectorate, colony or mandate, or on the hand-kept list of
 * Dependencies OHM leaves untagged).
 */
export function toCountryFeature(
  relation: OhmRelation,
  range: DateRange,
  listedDependencies: ReadonlySet<number> = new Set(),
): UncolouredFeature | null {
  const { tags } = relation;
  const dependency =
    listedDependencies.has(relation.id) ||
    (tags.admin_level === "3" &&
      DEPENDENCY_BORDER_TYPES.has(tags.border_type ?? ""));
  if (tags.admin_level !== "2" && !dependency) {
    return null;
  }
  const dates = datesOf(tags);
  const geometry = areaDuring(relation.geometry, dates, range);
  if (!geometry) {
    return null;
  }
  return {
    type: "Feature",
    geometry,
    properties: {
      id: relation.id,
      kind: "country",
      ...dates,
      nameEn: nameEnOf(tags),
      nameNative: tags.name ?? "",
      wikidata: tags.wikidata ?? "",
      wikipedia: tags.wikipedia ?? "",
      ...(dependency
        ? { dependency: true, controlledBy: null }
        : { dependency: false }),
    },
  };
}
