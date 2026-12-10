import type { Map as MapLibreMap } from "maplibre-gl";
import type { MapView } from "@/timeline/timeline";

/** Where a map is looking now. */
export function viewOf(map: MapLibreMap): MapView {
  const { lng, lat } = map.getCenter();
  return { center: [lng, lat], zoom: map.getZoom() };
}
