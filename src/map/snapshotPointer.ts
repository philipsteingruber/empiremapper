import type { Map as MapLibreMap, MapMouseEvent } from "maplibre-gl";
import type { SnapshotFeatureProperties } from "@/snapshot/snapshotFeature";
import { SNAPSHOT_FILL_LAYER } from "./snapshotLayers";

interface SnapshotPointerHandlers {
  /** The pointer moved; `country` is what it is over now, or null for none. */
  hover: (country: SnapshotFeatureProperties | null) => void;
  /** A click or tap; `country` is what it landed on, or null for none. */
  select: (country: SnapshotFeatureProperties | null) => void;
}

function countryAt(
  map: MapLibreMap,
  event: MapMouseEvent,
): SnapshotFeatureProperties | null {
  // A Snapshot faded out completely is not there for the reader to point at.
  if (map.getPaintProperty(SNAPSHOT_FILL_LAYER, "fill-opacity") === 0) {
    return null;
  }
  const [feature] = map.queryRenderedFeatures(event.point, {
    layers: [SNAPSHOT_FILL_LAYER],
  });
  return feature ? (feature.properties as SnapshotFeatureProperties) : null;
}

/**
 * Reports what Country the pointer is over and what gets clicked. Moving off
 * the map onto the card reports nothing, so the card's link stays reachable.
 */
export function onSnapshotPointer(
  map: MapLibreMap,
  handlers: SnapshotPointerHandlers,
): void {
  map.on("mousemove", (event) => {
    const country = countryAt(map, event);
    map.getCanvas().style.cursor = country ? "pointer" : "";
    handlers.hover(country);
  });
  map.on("click", (event) => handlers.select(countryAt(map, event)));
}
