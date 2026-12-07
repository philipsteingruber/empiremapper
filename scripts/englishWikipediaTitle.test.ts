import { describe, expect, it } from "vitest";
import { englishWikipediaTitle } from "./englishWikipediaTitle.ts";

describe("englishWikipediaTitle", () => {
  it("takes the title from an English wikipedia tag", () => {
    const danzig = {
      wikipedia: "en:Free City of Danzig",
      wikidata: "Q153445",
    };
    expect(englishWikipediaTitle(danzig, new Map())).toBe(
      "Free City of Danzig",
    );
  });

  it("falls back to the Wikidata English sitelink when the tag is in another language", () => {
    const poland = { wikipedia: "pl:II Rzeczpospolita", wikidata: "Q207272" };
    const sitelinks = new Map([["Q207272", "Second Polish Republic"]]);
    expect(englishWikipediaTitle(poland, sitelinks)).toBe(
      "Second Polish Republic",
    );
  });

  it("has no title when neither the tag nor Wikidata names an English article", () => {
    const untagged = { wikipedia: "de:Memelland", wikidata: "" };
    expect(englishWikipediaTitle(untagged, new Map())).toBe("");
  });
});
