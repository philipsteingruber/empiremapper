import { describe, expect, it } from "vitest";
import raw from "../../public/data/wwii-europe.geojson?raw";
import { TIMELINES } from "@/timeline/timelines";
import { SNAPSHOT_FILL_PALETTE } from "./fillPalette.ts";
import { PLACE_ZOOMS, placeMinZoom } from "@/map/placeMinZoom";
import { searchPlaces } from "@/search/searchPlaces";
import { placeLabel } from "./placeLabel.ts";
import { regionLabel } from "./regionLabel.ts";
import {
  isCountry,
  isPlace,
  isRegion,
  type PlaceProperties,
  type TimelineData,
} from "./snapshotFeature.ts";
import { snapshotOn } from "./snapshotOn.ts";

/**
 * Checks the committed WWII Europe data file (ADR 0003) against the Snapshot
 * feature contract the app reads. The file is read as text and parsed here,
 * so a malformed file is tested as it is, not as its type claims it is.
 */

interface FileFeature {
  type?: unknown;
  geometry?: { type?: unknown } | null;
  properties?: Record<string, unknown> | null;
}

const data = JSON.parse(raw) as { type?: unknown; features?: unknown };
const features: FileFeature[] = Array.isArray(data.features)
  ? (data.features as FileFeature[])
  : [];

/**
 * The date forms the Snapshot date filter reads (see isValidOn.ts): a year,
 * a year-month or a full date, optionally negative for BCE.
 */
const OHM_DATE = /^-?\d{1,4}(?:-\d{2}(?:-\d{2})?)?$/;

function describeFeature(feature: FileFeature, index: number): string {
  const id = feature.properties?.id ?? "no id";
  const name =
    feature.properties?.nameEn ??
    feature.properties?.historicalName ??
    "no name";
  return `#${index} ${String(id)} (${String(name)})`;
}

/** Names every feature that fails a check, so a failure points at the culprit. */
function offenders(
  check: (feature: FileFeature) => unknown,
  shown: (feature: FileFeature) => unknown,
  among: FileFeature[] = features,
): string[] {
  return among.flatMap((feature, index) =>
    check(feature)
      ? []
      : [
          `${describeFeature(feature, index)}: ${JSON.stringify(shown(feature))}`,
        ],
  );
}

const countries = features.filter(
  (feature) => feature.properties?.kind === "country",
);
const regions = features.filter(
  (feature) => feature.properties?.kind === "region",
);
const places = features.filter(
  (feature) => feature.properties?.kind === "place",
);

function isOhmDate(value: unknown): boolean {
  return typeof value === "string" && OHM_DATE.test(value);
}

describe("the WWII Europe Timeline data file", () => {
  it("is a GeoJSON FeatureCollection", () => {
    expect(data.type).toBe("FeatureCollection");
  });

  // Without this, every per-feature check below would pass on an empty file.
  it("holds at least one feature", () => {
    expect(features.length).toBeGreaterThan(0);
  });

  it("marks every feature as a Country, a Region or a place", () => {
    expect(
      offenders(
        (feature) =>
          feature.type === "Feature" &&
          (feature.properties?.kind === "country" ||
            feature.properties?.kind === "region" ||
            feature.properties?.kind === "place"),
        (feature) => feature.properties?.kind,
      ),
    ).toEqual([]);
  });

  it("gives every Country a Polygon or MultiPolygon geometry", () => {
    expect(
      offenders(
        (feature) =>
          feature.geometry?.type === "Polygon" ||
          feature.geometry?.type === "MultiPolygon",
        (feature) => feature.geometry?.type,
        countries,
      ),
    ).toEqual([]);
  });

  it("gives every place a Point geometry", () => {
    expect(
      offenders(
        (feature) => feature.geometry?.type === "Point",
        (feature) => feature.geometry?.type,
        places,
      ),
    ).toEqual([]);
  });

  it("dates every feature's start as a year, year-month or full date", () => {
    expect(
      offenders(
        (feature) => isOhmDate(feature.properties?.start),
        (feature) => feature.properties?.start,
      ),
    ).toEqual([]);
  });

  it("dates every feature's end as a year, year-month or full date, or leaves it empty while the Country still exists", () => {
    expect(
      offenders(
        (feature) =>
          feature.properties?.end === "" || isOhmDate(feature.properties?.end),
        (feature) => feature.properties?.end,
      ),
    ).toEqual([]);
  });

  it("gives every Country a fill index that points into the fill palette", () => {
    expect(
      offenders(
        (feature) => {
          const fill = feature.properties?.fill;
          return (
            Number.isInteger(fill) &&
            (fill as number) >= 0 &&
            (fill as number) < SNAPSHOT_FILL_PALETTE.length
          );
        },
        (feature) => feature.properties?.fill,
        countries,
      ),
    ).toEqual([]);
  });

  it("gives every feature its OpenHistoricalMap id", () => {
    expect(
      offenders(
        (feature) => Number.isInteger(feature.properties?.id),
        (feature) => feature.properties?.id,
      ),
    ).toEqual([]);
  });

  it("records the controlling Country of every Dependency", () => {
    expect(
      offenders(
        (feature) =>
          feature.properties?.dependency !== true ||
          (typeof feature.properties.controlledBy === "string" &&
            feature.properties.controlledBy !== ""),
        (feature) => feature.properties?.controlledBy,
        countries,
      ),
    ).toEqual([]);
  });

  it("gives every Region a Polygon or MultiPolygon geometry", () => {
    expect(
      offenders(
        (feature) =>
          feature.geometry?.type === "Polygon" ||
          feature.geometry?.type === "MultiPolygon",
        (feature) => feature.geometry?.type,
        regions,
      ),
    ).toEqual([]);
  });

  it("gives every Region a name", () => {
    expect(
      offenders(
        (feature) => {
          const name = feature.properties?.nameEn;
          return typeof name === "string" && name.trim() !== "";
        },
        (feature) => feature.properties?.nameEn,
        regions,
      ),
    ).toEqual([]);
  });

  it("gives every Country an English name", () => {
    expect(
      offenders(
        (feature) => {
          const name = feature.properties?.nameEn;
          return typeof name === "string" && name.trim() !== "";
        },
        (feature) => feature.properties?.nameEn,
        countries,
      ),
    ).toEqual([]);
  });

  it("gives every place a Historical Name", () => {
    expect(
      offenders(
        (feature) => {
          const name = feature.properties?.historicalName;
          return typeof name === "string" && name.trim() !== "";
        },
        (feature) => feature.properties?.historicalName,
        places,
      ),
    ).toEqual([]);
  });

  /** Whether a property is a list of non-empty names. */
  function isNameList(names: unknown): boolean {
    return (
      Array.isArray(names) &&
      names.every((name) => typeof name === "string" && name !== "")
    );
  }

  it("lists every place's Alternate Names as an array of names", () => {
    expect(
      offenders(
        (feature) => isNameList(feature.properties?.alternateNames),
        (feature) => feature.properties?.alternateNames,
        places,
      ),
    ).toEqual([]);
  });

  it("lists every place's names from other periods as an array of names", () => {
    expect(
      offenders(
        (feature) => isNameList(feature.properties?.otherPeriodNames),
        (feature) => feature.properties?.otherPeriodNames,
        places,
      ),
    ).toEqual([]);
  });

  it("gives every place the placeId it shares with its other versions", () => {
    expect(
      offenders(
        (feature) => Number.isInteger(feature.properties?.placeId),
        (feature) => feature.properties?.placeId,
        places,
      ),
    ).toEqual([]);
  });
});

describe("the WWII Europe data at its Timeline's Breakpoints", () => {
  const breakpoints = TIMELINES.ok
    ? (TIMELINES.timelines.find(({ id }) => id === "wwii-europe")
        ?.breakpoints ?? [])
    : [];

  function dateAt(label: string) {
    const breakpoint = breakpoints.find((entry) => entry.label === label);
    if (!breakpoint) {
      throw new Error(`No WWII Europe Breakpoint labelled "${label}"`);
    }
    return breakpoint.date;
  }

  /** The Snapshot at the Breakpoint with this label; the file passed its checks above. */
  function snapshotAt(label: string) {
    return snapshotOn(data as TimelineData, dateAt(label));
  }

  function countriesAt(label: string): string[] {
    return snapshotAt(label)
      .features.filter(isCountry)
      .map(({ properties }) => properties.nameEn);
  }

  function placesAt(label: string): PlaceProperties[] {
    return snapshotAt(label)
      .features.filter(isPlace)
      .map(({ properties }) => properties);
  }

  const labelsOnEveOfWar = () => placesAt("Eve of war").map(placeLabel);

  function regionsAt(label: string): string[] {
    return snapshotAt(label)
      .features.filter(isRegion)
      .map(({ properties }) => regionLabel(properties));
  }

  function lwowOnEveOfWar(): PlaceProperties {
    const lwow = placesAt("Eve of war").find(
      ({ historicalName }) => historicalName === "Lwów",
    );
    if (!lwow) {
      throw new Error("No Lwów on the eve of war");
    }
    return lwow;
  }

  it("labels Breslau with its Modern Name on the eve of war", () => {
    expect(labelsOnEveOfWar()).toContain("Breslau (Wrocław)");
  });

  it("labels Danzig with its Modern Name on the eve of war", () => {
    expect(labelsOnEveOfWar()).toContain("Danzig (Gdańsk)");
  });

  it("labels Warszawa with no Modern Name, since it has not changed", () => {
    expect(labelsOnEveOfWar()).toContain("Warszawa");
  });

  it("names Lwów Lviv today", () => {
    expect(lwowOnEveOfWar().modernName).toBe("Lviv");
  });

  it("lists Lemberg among Lwów's names from other periods", () => {
    expect(lwowOnEveOfWar().otherPeriodNames).toContain("Lemberg");
  });

  /** The Historical Names Place Search lists on the eve of war, best first. */
  function searchOnEveOfWar(query: string): string[] {
    return searchPlaces(data as TimelineData, dateAt("Eve of war"), query).map(
      ({ place }) => place.historicalName,
    );
  }

  it.each(["Lemberg", "Lwów", "lwow", "Lviv"])(
    "finds Lwów first on the eve of war when searching %s",
    (query) => {
      expect(searchOnEveOfWar(query)[0]).toBe("Lwów");
    },
  );

  it("finds Stalingrad on the eve of war by its Modern Name, Volgograd", () => {
    expect(searchOnEveOfWar("Volgograd")[0]).toBe("Stalingrad");
  });

  it("finds no place for a name no place has had", () => {
    expect(searchOnEveOfWar("Atlantis")).toEqual([]);
  });

  it("brings in new places at every place zoom level on the eve of war", () => {
    const minZooms = new Set(placesAt("Eve of war").map(placeMinZoom));

    expect(PLACE_ZOOMS.filter((zoom) => !minZooms.has(zoom))).toEqual([]);
  });

  function protectorateOnEveOfWar() {
    const protectorate = snapshotAt("Eve of war")
      .features.filter(isCountry)
      .find(
        ({ properties }) =>
          properties.nameEn === "Protectorate of Bohemia and Moravia",
      );
    if (!protectorate) {
      throw new Error(
        "No Protectorate of Bohemia and Moravia on the eve of war",
      );
    }
    return protectorate.properties;
  }

  it("draws the Protectorate of Bohemia and Moravia as a Dependency on the eve of war", () => {
    expect(protectorateOnEveOfWar().dependency).toBe(true);
  });

  it("records the German Reich as controlling the Protectorate on the eve of war", () => {
    expect(protectorateOnEveOfWar()).toMatchObject({
      controlledBy: "German Reich",
    });
  });

  it("records Spain, not its neighbour, as controlling Spanish Morocco", () => {
    const spanishMorocco = (data as TimelineData).features
      .filter(isCountry)
      .filter(
        ({ properties }) =>
          properties.nameEn === "Spanish protectorate in Morocco",
      )
      .map(({ properties }) => properties);
    expect(spanishMorocco).toEqual([
      expect.objectContaining({ controlledBy: "Spain" }),
    ]);
  });

  it("fills the Protectorate in another colour than the German Reich", () => {
    const reich = snapshotAt("Eve of war")
      .features.filter(isCountry)
      .find(({ properties }) => properties.nameEn === "German Reich");
    if (!reich) {
      throw new Error("No German Reich on the eve of war");
    }
    expect(protectorateOnEveOfWar().fill).not.toBe(reich.properties.fill);
  });

  it.each(breakpoints)(
    "draws no internal subdivision such as Prussia, Ostmark or a Soviet republic on $date",
    ({ date }) => {
      const subdivisions = snapshotOn(data as TimelineData, date)
        .features.filter(isCountry)
        .map(({ properties }) => properties.nameEn)
        .filter((name) =>
          /Prussia|Ostmark|Soviet Socialist Republic$|Soviet Federative/.test(
            name,
          ),
        );
      expect(subdivisions).toEqual([]);
    },
  );

  it("shows the Polish Corridor as a Region on the eve of war", () => {
    expect(regionsAt("Eve of war")).toContain("Polish Corridor");
  });

  it("shows the Reichsgau Sudetenland as a Region on the eve of war", () => {
    expect(regionsAt("Eve of war")).toContain("Reichsgau Sudetenland");
  });

  it("shows no Reichsgau Sudetenland before the Reichsgau was set up", () => {
    expect(regionsAt("Versailles borders")).not.toContain(
      "Reichsgau Sudetenland",
    );
  });

  it("shows no Reichsgau Sudetenland from VE Day, when it ended", () => {
    expect(regionsAt("VE Day")).not.toContain("Reichsgau Sudetenland");
  });

  it("shows no Polish Corridor once Poland is partitioned", () => {
    expect(regionsAt("Poland partitioned")).not.toContain("Polish Corridor");
  });

  it("draws a single Polish Corridor on the Versailles borders", () => {
    expect(
      regionsAt("Versailles borders").filter(
        (label) => label === "Polish Corridor",
      ),
    ).toHaveLength(1);
  });

  it("shows Poland on the eve of war", () => {
    expect(countriesAt("Eve of war")).toContain("Poland");
  });

  it("shows no Poland once it is partitioned", () => {
    expect(countriesAt("Poland partitioned")).not.toContain("Poland");
  });
});
