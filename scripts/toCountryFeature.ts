import type { DateRange } from "../src/snapshot/isValidOn.ts";
import type { UncolouredFeature } from "../src/snapshot/snapshotFeature.ts";
import {
  areaDuring,
  datesOf,
  nameEnOf,
  type OhmRelation,
} from "./ohmRelation.ts";

/**
 * Turns an OHM relation into a Country feature for a Timeline's data file.
 */
export function toCountryFeature(
  relation: OhmRelation,
  range: DateRange,
): UncolouredFeature | null {
  const { tags } = relation;
  if (tags.admin_level !== "2") {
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
    },
  };
}
