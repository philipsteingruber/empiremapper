import { describe, expect, it } from "vitest";
import { type OhmNode, toPlaceFeatures } from "./toPlaceFeatures.ts";

const WWII_EUROPE = { from: "1938-01-01", to: "1946-01-01" };
const NO_POPULATIONS = new Map<string, number>();

const BRESLAU: OhmNode = {
  id: 2093449439,
  lat: 51.109,
  lon: 17.033,
  tags: {
    place: "city",
    name: "Breslau",
    start_date: "1842",
    end_date: "1945",
  },
};

const WROCLAW: OhmNode = {
  id: 2093449438,
  lat: 51.109,
  lon: 17.033,
  tags: { place: "city", name: "Wrocław", start_date: "1946" },
};

function placesOf(nodes: OhmNode[]) {
  return toPlaceFeatures(nodes, WWII_EUROPE, NO_POPULATIONS);
}

describe("toPlaceFeatures", () => {
  it("turns a city version valid in the Timeline into a place at its location, named by its Historical Name", () => {
    const [breslau] = placesOf([BRESLAU]);

    expect(breslau.geometry).toEqual({
      type: "Point",
      coordinates: [17.033, 51.109],
    });
    expect(breslau.properties).toMatchObject({
      id: 2093449439,
      kind: "place",
      start: "1842",
      end: "1945",
      historicalName: "Breslau",
    });
  });

  it("leaves out versions that do not exist at any point in the Timeline", () => {
    const medievalBreslau: OhmNode = {
      ...BRESLAU,
      id: 2095392297,
      tags: {
        place: "city",
        name: "Breslau",
        start_date: "1261",
        end_date: "1842",
      },
    };

    expect(placesOf([medievalBreslau])).toEqual([]);
  });

  it("leaves out towns", () => {
    const town: OhmNode = {
      id: 2104322041,
      lat: 53.97,
      lon: 18.53,
      tags: { place: "town", name: "Starogard Gdański", start_date: "1920" },
    };

    expect(placesOf([town])).toEqual([]);
  });

  it("leaves out versions with no name to label them by", () => {
    const unnamed: OhmNode = {
      ...BRESLAU,
      tags: { place: "city", start_date: "1900" },
    };

    expect(placesOf([unnamed])).toEqual([]);
  });

  it("takes the Modern Name from the version at the same location that still exists today", () => {
    const [breslau] = placesOf([BRESLAU, WROCLAW]);

    expect(breslau.properties.modernName).toBe("Wrocław");
  });

  it("gives every version of a place the same placeId, even a few hundred metres apart", () => {
    const nudgedWroclaw = { ...WROCLAW, lat: 51.112, lon: 17.036 };

    const [breslau, wroclaw] = placesOf([BRESLAU, nudgedWroclaw]);

    expect(breslau.properties.placeId).toBe(wroclaw.properties.placeId);
  });

  it("lists the version's German, English, alternative and old names as Alternate Names, splitting semicolon lists", () => {
    const lwow: OhmNode = {
      id: 2104255714,
      lat: 49.8424,
      lon: 24.0311,
      tags: {
        place: "city",
        name: "Lwów",
        "name:en": "Lviv",
        "name:de": "Lwiw",
        alt_name: "Leopolis;Lvov",
        old_name: "Lemberg",
        start_date: "1918-11-14",
        end_date: "1939-12-04",
      },
    };

    const [place] = placesOf([lwow]);

    expect(place.properties.alternateNames).toEqual([
      "Lwiw",
      "Lviv",
      "Leopolis",
      "Lvov",
      "Lemberg",
    ]);
  });

  it("adds the names of the place's versions from other periods as Alternate Names", () => {
    const lwow: OhmNode = {
      id: 2104255714,
      lat: 49.8424,
      lon: 24.0311,
      tags: {
        place: "city",
        name: "Lwów",
        start_date: "1918-11-14",
        end_date: "1939-12-04",
      },
    };
    const lemberg: OhmNode = {
      ...lwow,
      id: 2104255715,
      tags: {
        place: "city",
        name: "Lemberg",
        "name:pl": "Lwów",
        start_date: "1772-09-22",
        end_date: "1918-11-14",
      },
    };

    const [place] = placesOf([lwow, lemberg]);

    expect(place.properties.alternateNames).toEqual(["Lemberg"]);
  });

  it("keeps a native name in another script as an Alternate Name when the label romanises it", () => {
    const stalingrad: OhmNode = {
      id: 2094475494,
      lat: 48.7087,
      lon: 44.5147,
      tags: {
        place: "city",
        name: "Сталинград",
        start_date: "1925",
        end_date: "1960",
      },
    };

    const [place] = placesOf([stalingrad]);

    expect(place.properties.alternateNames).toEqual(["Сталинград"]);
  });

  it("splits a bilingual name written with a slash into its separate names", () => {
    const bilingual = {
      ...BRESLAU,
      tags: { ...BRESLAU.tags, alt_name: "Wrocław / Vratislav" },
    };

    const [place] = placesOf([bilingual]);

    expect(place.properties.alternateNames).toEqual(["Wrocław", "Vratislav"]);
  });

  it("reads the population from the version's own population tag, ignoring thousands separators", () => {
    const [breslau] = placesOf([
      { ...BRESLAU, tags: { ...BRESLAU.tags, population: "629 565" } },
    ]);

    expect(breslau.properties.population).toBe(629565);
  });

  it("fills a missing population from Wikidata, through any version's Wikidata id", () => {
    const linkedWroclaw = {
      ...WROCLAW,
      tags: { ...WROCLAW.tags, wikidata: "Q1799" },
    };

    const [breslau] = toPlaceFeatures(
      [BRESLAU, linkedWroclaw],
      WWII_EUROPE,
      new Map([["Q1799", 674132]]),
    );

    expect(breslau.properties.population).toBe(674132);
  });

  it("marks a version tagged as a Country's capital, but not a regional one", () => {
    const warszawa: OhmNode = {
      id: 2104242295,
      lat: 52.2494,
      lon: 21.0122,
      tags: {
        place: "city",
        name: "Warszawa",
        capital: "yes",
        start_date: "1918-03-03",
        end_date: "1939-10-06",
      },
    };
    const regionalBreslau = {
      ...BRESLAU,
      tags: { ...BRESLAU.tags, capital: "4" },
    };

    const capitals = placesOf([warszawa, regionalBreslau]).map(
      ({ properties }) => [properties.historicalName, properties.capital],
    );

    expect(capitals).toEqual([
      ["Warszawa", true],
      ["Breslau", false],
    ]);
  });
});
