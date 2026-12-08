/** A feature's OHM wiki tags: `wikipedia` as "lang:Title", `wikidata` as a Q-id. */
export interface WikiTags {
  wikipedia: string;
  wikidata: string;
}

/**
 * The English Wikipedia article title for a feature, or "" if it has none.
 */
export function englishWikipediaTitle(
  tags: WikiTags,
  enwikiSitelinks: ReadonlyMap<string, string>,
): string {
  if (tags.wikipedia.startsWith("en:")) {
    return tags.wikipedia.slice("en:".length);
  }
  return enwikiSitelinks.get(tags.wikidata) ?? "";
}
