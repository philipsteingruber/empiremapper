import type { Feature, Polygon, Position } from "geojson";
import type {
  ExpressionSpecification,
  GeoJSONSource,
  Map as MapLibreMap,
} from "maplibre-gl";
import type {
  SnapshotFeatureProperties,
  TimelineData,
} from "@/snapshot/snapshotFeature";
import { SNAPSHOT_FILL_PALETTE } from "@/snapshot/fillPalette";

/** Snapshots are drawn in browns so they never read as today's blue borders. */
export const SNAPSHOT_BORDER_COLOR = "#5a3510";
export const SNAPSHOT_LABEL_COLOR = "#6b3a0c";

const SOURCE = "snapshot";
const LABEL_SOURCE = "snapshot-labels";
export const SNAPSHOT_FILL_LAYER = "snapshot-fill";
const BORDER_LAYER = "snapshot-border";
const LABEL_LAYER = "snapshot-label";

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
] as const;

function opacityOf(layer: string, opacity: number): number {
  const entry = OPACITY_PAINT.find((paint) => paint.layer === layer);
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
 * One label per Country: MapLibre would label every part of a MultiPolygon
 * (every Danish island), so labels sit on the largest part only.
 */
function labelFeatures(
  snapshot: TimelineData,
): Feature<Polygon, SnapshotFeatureProperties>[] {
  return snapshot.features.map((feature) => {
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

/** The first label layer of the Modern Map, so Snapshot fills sit under today's labels. */
function firstSymbolLayerId(map: MapLibreMap): string | undefined {
  return map.getStyle().layers.find((layer) => layer.type === "symbol")?.id;
}

/** Draws a Snapshot over the Modern Map: fills, brown borders and brown italic labels. */
export function addSnapshot(
  map: MapLibreMap,
  snapshot: TimelineData,
  opacity: number,
): void {
  map.addSource(SOURCE, {
    type: "geojson",
    data: snapshot,
    // OHM data is CC0, so credit is a courtesy rather than a licence term.
    attribution:
      '<a href="https://www.openhistoricalmap.org/copyright">OpenHistoricalMap</a>',
  });
  map.addSource(LABEL_SOURCE, {
    type: "geojson",
    data: { type: "FeatureCollection", features: labelFeatures(snapshot) },
  });

  const beforeModernLabels = firstSymbolLayerId(map);
  map.addLayer(
    {
      id: SNAPSHOT_FILL_LAYER,
      type: "fill",
      source: SOURCE,
      paint: {
        "fill-color": FILL_COLOR,
        "fill-opacity": opacityOf(SNAPSHOT_FILL_LAYER, opacity),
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
        "line-opacity": opacityOf(BORDER_LAYER, opacity),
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
      "text-opacity": opacityOf(LABEL_LAYER, opacity),
    },
  });
}

/**
 * Swaps the Snapshot already drawn for another one, keeping its opacity.
 * Only the data changes, so the map keeps its position and zoom.
 */
export function replaceSnapshot(
  map: MapLibreMap,
  snapshot: TimelineData,
): void {
  map.getSource<GeoJSONSource>(SOURCE)?.setData(snapshot);
  map
    .getSource<GeoJSONSource>(LABEL_SOURCE)
    ?.setData({ type: "FeatureCollection", features: labelFeatures(snapshot) });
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
