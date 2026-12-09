import {
  type CountryProperties,
  isCountry,
  type Snapshot,
} from "@/snapshot/snapshotFeature";

/**
 * The version of a Country that a Snapshot shows: the same feature if it is
 * still there, otherwise the feature sharing its Wikidata item, since each
 * border change is a new OpenHistoricalMap feature for the same Country.
 * Null when the Country is not on the Snapshot at all.
 */
export function countryOn(
  snapshot: Snapshot,
  country: CountryProperties,
): CountryProperties | null {
  const properties = snapshot.features
    .filter(isCountry)
    .map((feature) => feature.properties);
  const same = properties.find(({ id }) => id === country.id);
  if (same) {
    return same;
  }
  if (country.wikidata === "") {
    return null;
  }
  return (
    properties.find(({ wikidata }) => wikidata === country.wikidata) ?? null
  );
}
