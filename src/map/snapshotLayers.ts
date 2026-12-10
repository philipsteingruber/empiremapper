import type { Feature, MultiPolygon, Point, Polygon, Position } from "geojson";
import type {
  ExpressionSpecification,
  GeoJSONSource,
  Map as MapLibreMap,
} from "maplibre-gl";
import {
  isCountry,
  isPlace,
  isRegion,
  type PlaceProperties,
  type Snapshot,
} from "@/snapshot/snapshotFeature";
import { SNAPSHOT_FILL_PALETTE } from "@/snapshot/fillPalette";
import { placeLabel } from "@/snapshot/placeLabel";
import { regionLabel } from "@/snapshot/regionLabel";
import { placeMinZoom } from "./placeMinZoom";

/** Snapshots are drawn in browns so they never read as today's blue borders. */
export const SNAPSHOT_BORDER_COLOR = "#5a3510";
export const SNAPSHOT_LABEL_COLOR = "#6b3a0c";
/** Regions are red, so they read as an area within or across Countries. */
export const REGION_COLOR = "#c0392b";

const SOURCE = "snapshot";
const LABEL_SOURCE = "snapshot-labels";
const PLACE_SOURCE = "snapshot-places";
const REGION_SOURCE = "snapshot-regions";
const REGION_LABEL_SOURCE = "snapshot-region-labels";
export const SNAPSHOT_FILL_LAYER = "snapshot-fill";
const BORDER_LAYER = "snapshot-border";
const LABEL_LAYER = "snapshot-label";
const REGION_FILL_LAYER = "snapshot-region-fill";
const REGION_BORDER_LAYER = "snapshot-region-border";
const REGION_LABEL_LAYER = "snapshot-region-label";
export const PLACE_DOT_LAYER = "snapshot-place-dot";
export const PLACE_LABEL_LAYER = "snapshot-place-label";

/** The build picks each Country's palette index so that neighbours differ. */
const FILL_COLOR: ExpressionSpecification = [
  "to-color",
  ["at", ["get", "fill"], ["literal", SNAPSHOT_FILL_PALETTE]],
];

/**
 * Borders and labels need to stay readable at low fill opacity, so they fade
 * in faster than the fill, reaching full strength a little under halfway.
 */
function outlineOpacity(opacity: number): number {
  return Math.min(1, opacity * 2.2);
}

/** A Region's fill is a light tint, so the Countries beneath show through. */
function regionFillOpacity(opacity: number): number {
  return opacity * 0.4;
}

/**
 * Every Snapshot layer's opacity paint property and how it follows the
 * slider, shared by drawing and fading so the two never drift apart.
 */
const OPACITY_PAINT = [
  {
    layer: SNAPSHOT_FILL_LAYER,
    property: "fill-opacity",
    of: (opacity: number) => opacity,
  },
  { layer: BORDER_LAYER, property: "line-opacity", of: outlineOpacity },
  { layer: LABEL_LAYER, property: "text-opacity", of: outlineOpacity },
  {
    layer: REGION_FILL_LAYER,
    property: "fill-opacity",
    of: regionFillOpacity,
  },
  { layer: REGION_BORDER_LAYER, property: "line-opacity", of: outlineOpacity },
  { layer: REGION_LABEL_LAYER, property: "text-opacity", of: outlineOpacity },
  { layer: PLACE_DOT_LAYER, property: "circle-opacity", of: outlineOpacity },
  {
    layer: PLACE_DOT_LAYER,
    property: "circle-stroke-opacity",
    of: outlineOpacity,
  },
  { layer: PLACE_LABEL_LAYER, property: "text-opacity", of: outlineOpacity },
] as const;

function opacityOf(layer: string, property: string, opacity: number): number {
  const entry = OPACITY_PAINT.find(
    (paint) => paint.layer === layer && paint.property === property,
  );
  return entry ? entry.of(opacity) : opacity;
}

function ringArea(ring: Position[]): number {
  let twiceArea = 0;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    twiceArea += ring[j][0] * ring[i][1] - ring[i][0] * ring[j][1];
  }
  return Math.abs(twiceArea / 2);
}

/**
 * One label per area: MapLibre would label every part of a MultiPolygon
 * (every Danish island), so labels sit on the largest part only.
 */
function onLargestPart<P>(
  features: Feature<Polygon | MultiPolygon, P>[],
): Feature<Polygon, P>[] {
  return features.map((feature) => {
    const parts =
      feature.geometry.type === "Polygon"
        ? [feature.geometry.coordinates]
        : feature.geometry.coordinates;
    const largest = parts.reduce((best, part) =>
      ringArea(part[0]) > ringArea(best[0]) ? part : best,
    );
    return {
      type: "Feature",
      geometry: { type: "Polygon", coordinates: largest },
      properties: feature.properties,
    };
  });
}

function countryLabelFeatures(snapshot: Snapshot) {
  return onLargestPart(snapshot.features.filter(isCountry));
}

/** Regions with their label text worked out. */
function regionFeatures(snapshot: Snapshot) {
  return snapshot.features.filter(isRegion).map((feature) => ({
    ...feature,
    properties: {
      ...feature.properties,
      label: regionLabel(feature.properties),
    },
  }));
}

/** A place as the map draws it: its label text and first zoom worked out. */
interface DrawnPlace extends PlaceProperties {
  label: string;
  minZoom: number;
}

function placeFeatures(snapshot: Snapshot): Feature<Point, DrawnPlace>[] {
  return snapshot.features.filter(isPlace).map((feature) => ({
    ...feature,
    properties: {
      ...feature.properties,
      label: placeLabel(feature.properties),
      minZoom: placeMinZoom(feature.properties),
    },
  }));
}

/** The Countries alone: fills and borders have no use for place points. */
function countryCollection(snapshot: Snapshot) {
  return {
    type: "FeatureCollection" as const,
    features: snapshot.features.filter(isCountry),
  };
}

/**
 * Places show from their own first zoom on, so zooming in reveals more.
 * MapLibre evaluates zoom in filters at whole zoom levels only.
 */
const FROM_MIN_ZOOM: ExpressionSpecification = [
  ">=",
  ["zoom"],
  ["get", "minZoom"],
];

/** The first label layer of the Modern Map, so Snapshot fills sit under today's labels. */
function firstSymbolLayerId(map: MapLibreMap): string | undefined {
  return map.getStyle().layers.find((layer) => layer.type === "symbol")?.id;
}

/**
 * Draws a Snapshot over the Modern Map: fills, brown borders and brown
 * italic Country labels; Regions above them in red, with dashed outlines;
 * then brown dots and labels for its places.
 */
export function addSnapshot(
  map: MapLibreMap,
  snapshot: Snapshot,
  opacity: number,
): void {
  map.addSource(SOURCE, {
    type: "geojson",
    data: countryCollection(snapshot),
    // OHM data is CC0, so credit is a courtesy rather than a licence term.
    attribution:
      '<a href="https://www.openhistoricalmap.org/copyright">OpenHistoricalMap</a>',
  });
  map.addSource(LABEL_SOURCE, {
    type: "geojson",
    data: {
      type: "FeatureCollection",
      features: countryLabelFeatures(snapshot),
    },
  });
  map.addSource(REGION_SOURCE, {
    type: "geojson",
    data: { type: "FeatureCollection", features: regionFeatures(snapshot) },
  });
  map.addSource(REGION_LABEL_SOURCE, {
    type: "geojson",
    data: {
      type: "FeatureCollection",
      features: onLargestPart(regionFeatures(snapshot)),
    },
  });
  map.addSource(PLACE_SOURCE, {
    type: "geojson",
    data: { type: "FeatureCollection", features: placeFeatures(snapshot) },
  });

  const beforeModernLabels = firstSymbolLayerId(map);
  map.addLayer(
    {
      id: SNAPSHOT_FILL_LAYER,
      type: "fill",
      source: SOURCE,
      paint: {
        "fill-color": FILL_COLOR,
        "fill-opacity": opacityOf(SNAPSHOT_FILL_LAYER, "fill-opacity", opacity),
      },
    },
    beforeModernLabels,
  );
  map.addLayer(
    {
      id: BORDER_LAYER,
      type: "line",
      source: SOURCE,
      paint: {
        "line-color": SNAPSHOT_BORDER_COLOR,
        "line-width": 1.6,
        "line-opacity": opacityOf(BORDER_LAYER, "line-opacity", opacity),
      },
    },
    beforeModernLabels,
  );
  map.addLayer(
    {
      id: REGION_FILL_LAYER,
      type: "fill",
      source: REGION_SOURCE,
      paint: {
        "fill-color": REGION_COLOR,
        "fill-opacity": opacityOf(REGION_FILL_LAYER, "fill-opacity", opacity),
      },
    },
    beforeModernLabels,
  );
  map.addLayer(
    {
      id: REGION_BORDER_LAYER,
      type: "line",
      source: REGION_SOURCE,
      paint: {
        "line-color": REGION_COLOR,
        "line-width": 1.6,
        "line-dasharray": [3, 2],
        "line-opacity": opacityOf(REGION_BORDER_LAYER, "line-opacity", opacity),
      },
    },
    beforeModernLabels,
  );
  map.addLayer({
    id: LABEL_LAYER,
    type: "symbol",
    source: LABEL_SOURCE,
    layout: {
      "text-field": ["get", "nameEn"],
      "text-font": ["Noto Sans Italic"],
      "text-size": ["interpolate", ["linear"], ["zoom"], 3, 10, 6, 15],
      "text-max-width": 8,
    },
    paint: {
      "text-color": SNAPSHOT_LABEL_COLOR,
      "text-halo-color": "#fff",
      "text-halo-width": 1.5,
      "text-opacity": opacityOf(LABEL_LAYER, "text-opacity", opacity),
    },
  });
  map.addLayer({
    id: REGION_LABEL_LAYER,
    type: "symbol",
    source: REGION_LABEL_SOURCE,
    layout: {
      "text-field": ["get", "label"],
      "text-font": ["Noto Sans Italic"],
      "text-size": ["interpolate", ["linear"], ["zoom"], 3, 10, 6, 14],
      "text-max-width": 8,
    },
    paint: {
      "text-color": REGION_COLOR,
      "text-halo-color": "#fff",
      "text-halo-width": 1.5,
      "text-opacity": opacityOf(REGION_LABEL_LAYER, "text-opacity", opacity),
    },
  });
  map.addLayer({
    id: PLACE_DOT_LAYER,
    type: "circle",
    source: PLACE_SOURCE,
    filter: FROM_MIN_ZOOM,
    paint: {
      "circle-radius": ["interpolate", ["linear"], ["zoom"], 3, 2, 8, 3.5],
      "circle-color": SNAPSHOT_LABEL_COLOR,
      "circle-stroke-color": "#fff",
      "circle-stroke-width": 1,
      "circle-opacity": opacityOf(PLACE_DOT_LAYER, "circle-opacity", opacity),
      "circle-stroke-opacity": opacityOf(
        PLACE_DOT_LAYER,
        "circle-stroke-opacity",
        opacity,
      ),
    },
  });
  map.addLayer({
    id: PLACE_LABEL_LAYER,
    type: "symbol",
    source: PLACE_SOURCE,
    filter: FROM_MIN_ZOOM,
    layout: {
      "text-field": ["get", "label"],
      "text-font": ["Noto Sans Italic"],
      "text-size": ["interpolate", ["linear"], ["zoom"], 3, 10, 8, 13],
      "text-variable-anchor": ["left", "right", "top", "bottom"],
      "text-radial-offset": 0.5,
      "text-justify": "auto",
      // Where labels collide, capitals and larger cities win.
      "symbol-sort-key": ["get", "minZoom"],
    },
    paint: {
      "text-color": SNAPSHOT_LABEL_COLOR,
      "text-halo-color": "#fff",
      "text-halo-width": 1.5,
      "text-opacity": opacityOf(PLACE_LABEL_LAYER, "text-opacity", opacity),
    },
  });
}

/**
 * Swaps the Snapshot already drawn for another one, keeping its opacity.
 * Only the data changes, so the map keeps its position and zoom.
 */
export function replaceSnapshot(map: MapLibreMap, snapshot: Snapshot): void {
  map.getSource<GeoJSONSource>(SOURCE)?.setData(countryCollection(snapshot));
  map.getSource<GeoJSONSource>(LABEL_SOURCE)?.setData({
    type: "FeatureCollection",
    features: countryLabelFeatures(snapshot),
  });
  map.getSource<GeoJSONSource>(REGION_SOURCE)?.setData({
    type: "FeatureCollection",
    features: regionFeatures(snapshot),
  });
  map.getSource<GeoJSONSource>(REGION_LABEL_SOURCE)?.setData({
    type: "FeatureCollection",
    features: onLargestPart(regionFeatures(snapshot)),
  });
  map
    .getSource<GeoJSONSource>(PLACE_SOURCE)
    ?.setData({ type: "FeatureCollection", features: placeFeatures(snapshot) });
}

/** Fades the whole Snapshot; at 0 only the Modern Map remains. */
export function setSnapshotOpacity(map: MapLibreMap, opacity: number): void {
  if (!map.getLayer(SNAPSHOT_FILL_LAYER)) {
    return;
  }
  for (const { layer, property, of } of OPACITY_PAINT) {
    map.setPaintProperty(layer, property, of(opacity));
  }
}
