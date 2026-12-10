import type { Feature, MultiPolygon, Point, Polygon } from "geojson";

/**
 * What a Snapshot feature is. A Dependency is a Country (see CountryProperties).
 */
export type FeatureKind = "country" | "region" | "place";

interface CountryCommon {
  /** The OpenHistoricalMap relation id. */
  id: number;
  kind: "country";
  /** OHM start_date: inclusive, a bare year or year-month means its first day. */
  start: string;
  /** OHM end_date, or "" while still current: exclusive. */
  end: string;
  nameEn: string;
  nameNative: string;
  wikidata: string;
  /** English Wikipedia article title, or "" if the Country has none. */
  wikipedia: string;
  /**
   * Index into the fill palette, chosen at build time so that Countries which
   * touch and exist at the same time never share a colour.
   */
  fill: number;
}

/**
 * Whether a Country is independent, or a Dependency: a protectorate, colony or
 * mandate, drawn on top of the Country that controls it.
 */
export type CountryStatus =
  | { dependency: false }
  | {
      dependency: true;
      /**
       * The English name of the controlling Country, such as German Reich, or
       * null if the build found none.
       */
      controlledBy: string | null;
    };

export type CountryProperties = CountryCommon & CountryStatus;

export type CountryFeature = Feature<Polygon | MultiPolygon, CountryProperties>;

/**
 * A Region: a named area history books refer to, such as the Polish
 * Corridor, drawn only where an OpenHistoricalMap relation defines its border.
 */
export interface RegionProperties {
  /** The OpenHistoricalMap relation id. */
  id: number;
  kind: "region";
  /** OHM start_date, or a local correction of it: inclusive. */
  start: string;
  /** OHM end_date, or "" while still current: exclusive. */
  end: string;
  /** The relation's English name, else its native name. */
  nameEn: string;
  /**
   * The name history books use for the area, where it differs from the
   * relation's own, such as Polish Corridor for the Pomeranian Voivodeship;
   * "" otherwise.
   */
  knownAs: string;
}

export type RegionFeature = Feature<Polygon | MultiPolygon, RegionProperties>;

/** One version of a place (a city), as OpenHistoricalMap dates it. */
export interface PlaceProperties {
  /** The OpenHistoricalMap node id of this version. */
  id: number;
  kind: "place";
  /** OHM start_date: inclusive, a bare year or year-month means its first day. */
  start: string;
  /** OHM end_date, or "" while still current: exclusive. */
  end: string;
  /**
   * Shared by every version of the same place, so a renamed city (Lwów,
   * then Lemberg) is still recognised as the same place.
   */
  placeId: number;
  /** The place's name on this version's dates, such as Breslau. */
  historicalName: string;
  /** The name the place has today, such as Wrocław, or "" if unknown. */
  modernName: string;
  /**
   * Other names the place was known by on this version's dates, such as the
   * German Lemberg for Lwów. Never repeats the Historical or Modern Name.
   */
  alternateNames: string[];
  /**
   * Names the place had in other periods, from its other versions, such as
   * Lemberg for Lwów before 1918. Shown only on the place's card. Never
   * repeats the Historical, Modern or an Alternate Name.
   */
  otherPeriodNames: string[];
  /** Inhabitants, or 0 when no source gives a number. */
  population: number;
  /** Whether it is a Country's capital on this version's dates. */
  capital: boolean;
}

export type PlaceFeature = Feature<Point, PlaceProperties>;

export type SnapshotFeature = CountryFeature | RegionFeature | PlaceFeature;

/** What a card can show: a Country or a place on the Snapshot. */
export type MapSubject = CountryProperties | PlaceProperties;

/** A Country feature before the build has chosen its fill colour. */
export type UncolouredFeature = Feature<
  Polygon | MultiPolygon,
  Omit<CountryCommon, "fill"> & CountryStatus
>;

/** One Timeline's data file: every feature valid anywhere in its date range. */
export interface TimelineData {
  type: "FeatureCollection";
  features: SnapshotFeature[];
}

/**
 * The features of a Timeline that exist on one date: what the map draws.
 * Shaped like TimelineData, but only `snapshotOn` makes one, so a whole
 * Timeline's data can't be drawn as a Snapshot by mistake.
 */
export type Snapshot = TimelineData & { readonly __brand: "Snapshot" };

export function isCountry(feature: SnapshotFeature): feature is CountryFeature {
  return feature.properties.kind === "country";
}

export function isRegion(feature: SnapshotFeature): feature is RegionFeature {
  return feature.properties.kind === "region";
}

export function isPlace(feature: SnapshotFeature): feature is PlaceFeature {
  return feature.properties.kind === "place";
}
