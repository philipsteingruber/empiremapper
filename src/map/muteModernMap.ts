import {
  convertFilter,
  type ExpressionFilterSpecification,
  type LayerSpecification,
  type StyleSpecification,
} from "@maplibre/maplibre-gl-style-spec";

export const COUNTRY_BORDER_COLOR = "#2f6db5";

/**
 * OpenMapTiles source layers that carry more detail than a Snapshot shows.
 * Matching on source layer rather than layer ID keeps this working when the
 * basemap style renames or adds layers.
 */
const HIDDEN_SOURCE_LAYERS = new Set([
  "transportation",
  "transportation_name",
  "building",
  "poi",
  "housenumber",
  "aeroway",
  "aerodrome_label",
  "park",
  "landuse",
]);

/**
 * Place labels the Modern Map leaves out: provinces and states, and anything
 * smaller than a village, which is street-level detail.
 */
const HIDDEN_PLACE_CLASSES = [
  "state",
  "province",
  "suburb",
  "quarter",
  "neighbourhood",
  "hamlet",
  "isolated_dwelling",
];

const SHOWN_PLACE_LABELS: ExpressionFilterSpecification = [
  "match",
  ["get", "class"],
  HIDDEN_PLACE_CLASSES,
  false,
  true,
];

/** admin_level 2 is a country border in OpenMapTiles; 3 and up are provinces and below. */
const COUNTRY_BORDERS_ONLY: ExpressionFilterSpecification = [
  "==",
  ["get", "admin_level"],
  2,
];

function sourceLayerOf(layer: LayerSpecification): string | undefined {
  return "source-layer" in layer ? layer["source-layer"] : undefined;
}

function isHidden(layer: LayerSpecification): boolean {
  const sourceLayer = sourceLayerOf(layer);
  return sourceLayer !== undefined && HIDDEN_SOURCE_LAYERS.has(sourceLayer);
}

function narrowFilter(
  layer: LayerSpecification,
  extra: ExpressionFilterSpecification,
): LayerSpecification {
  const base = "filter" in layer ? layer.filter : undefined;
  // convertFilter rewrites legacy filters so they can sit inside an
  // expression "all"; expression filters pass through unchanged.
  const filter =
    base === undefined ? extra : ["all", convertFilter(base), extra];
  return { ...layer, filter } as LayerSpecification;
}

function muteLayer(layer: LayerSpecification): LayerSpecification {
  switch (sourceLayerOf(layer)) {
    case "place":
      return narrowFilter(layer, SHOWN_PLACE_LABELS);
    case "boundary": {
      const countryBorders = narrowFilter(layer, COUNTRY_BORDERS_ONLY);
      if (countryBorders.type !== "line") {
        return countryBorders;
      }
      return {
        ...countryBorders,
        paint: { ...countryBorders.paint, "line-color": COUNTRY_BORDER_COLOR },
      };
    }
    default:
      return layer;
  }
}

/**
 * Turns a full OpenMapTiles basemap style into the muted Modern Map: no
 * streets, buildings, points of interest, provinces or neighbourhoods, with today's country
 * borders in their own colour so they stay distinct from Snapshot borders.
 */
export function muteModernMap(style: StyleSpecification): StyleSpecification {
  return {
    ...style,
    layers: style.layers
      .filter((layer) => !isHidden(layer))
      .map((layer) => muteLayer(layer)),
  };
}
