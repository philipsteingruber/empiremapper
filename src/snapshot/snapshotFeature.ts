import type { Feature, MultiPolygon, Polygon } from "geojson";

/**
 * What a Snapshot feature is. Only Countries for now; Dependencies, Regions
 * and places join in later slices.
 */
export type FeatureKind = "country";

export interface SnapshotFeatureProperties {
  /** The OpenHistoricalMap relation id. */
  id: number;
  kind: FeatureKind;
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

export type SnapshotFeature = Feature<
  Polygon | MultiPolygon,
  SnapshotFeatureProperties
>;

/** A Snapshot feature before the build has chosen its fill colour. */
export type UncolouredFeature = Feature<
  Polygon | MultiPolygon,
  Omit<SnapshotFeatureProperties, "fill">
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
