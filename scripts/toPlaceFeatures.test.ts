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

const LWOW: OhmNode = {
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

/** Lwów's version from before 1918, outside the Timeline. */
const LEMBERG: OhmNode = {
  ...LWOW,
  id: 2104255715,
  tags: {
    place: "city",
    name: "Lemberg",
    "name:pl": "Lwów",
    start_date: "1772-09-22",
    end_date: "1918-11-14",
  },
};

function placesOf(nodes: OhmNode[]) {
  return toPlaceFeatures(nodes, WWII_EUROPE, NO_POPULATIONS);
}

describe("toPlaceFeatures", () => {
  it("puts a city version valid in the Timeline at its node's location", () => {
    const [breslau] = placesOf([BRESLAU]);

    expect(breslau.geometry).toEqual({
      type: "Point",
      coordinates: [17.033, 51.109],
    });
  });

  it("names the place by the version's Historical Name", () => {
    const [breslau] = placesOf([BRESLAU]);

    expect(breslau.properties.historicalName).toBe("Breslau");
  });

  it("dates the place with the version's own OHM dates", () => {
    const [breslau] = placesOf([BRESLAU]);

    expect(breslau.properties).toMatchObject({ start: "1842", end: "1945" });
  });

  it("identifies the place feature by the version's OHM node id", () => {
    const [breslau] = placesOf([BRESLAU]);

    expect(breslau.properties).toMatchObject({
      id: 2093449439,
      kind: "place",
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

  it("takes Alternate Names from the version's German, English, alternative or old name tags", () => {
    const named = {
      ...LWOW,
      tags: {
        ...LWOW.tags,
        "name:en": "Lviv",
        "name:de": "Lwiw",
        alt_name: "Leopolis",
        old_name: "Lemberg",
      },
    };

    const [place] = placesOf([named]);

    expect(place.properties.alternateNames).toEqual([
      "Lwiw",
      "Lviv",
      "Leopolis",
      "Lemberg",
    ]);
  });

  it("splits a semicolon list of names into separate Alternate Names", () => {
    const listed = {
      ...LWOW,
      tags: { ...LWOW.tags, alt_name: "Leopolis;Lvov" },
    };

    const [place] = placesOf([listed]);

    expect(place.properties.alternateNames).toEqual(["Leopolis", "Lvov"]);
  });

  it("lists the names of the place's versions from other periods as its names from other periods", () => {
    const [place] = placesOf([LWOW, LEMBERG]);

    expect(place.properties.otherPeriodNames).toEqual(["Lemberg"]);
  });

  it("keeps names from other periods out of the Alternate Names", () => {
    const [place] = placesOf([LWOW, LEMBERG]);

    expect(place.properties.alternateNames).toEqual([]);
  });

  it("leaves a name out of its names from other periods when it is already an Alternate Name", () => {
    const lwowAlsoLemberg = {
      ...LWOW,
      tags: { ...LWOW.tags, "name:de": "Lemberg" },
    };

    const [place] = placesOf([lwowAlsoLemberg, LEMBERG]);

    expect(place.properties.otherPeriodNames).toEqual([]);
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

  it("marks a version tagged as a Country's capital as a capital", () => {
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

    const [place] = placesOf([warszawa]);

    expect(place.properties.capital).toBe(true);
  });

  it("does not mark a regional capital as a capital", () => {
    const regionalBreslau = {
      ...BRESLAU,
      tags: { ...BRESLAU.tags, capital: "4" },
    };

    const [place] = placesOf([regionalBreslau]);

    expect(place.properties.capital).toBe(false);
  });
});
