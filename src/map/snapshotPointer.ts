import type { Map as MapLibreMap, MapMouseEvent } from "maplibre-gl";
import type {
  CountryProperties,
  PlaceProperties,
} from "@/snapshot/snapshotFeature";
import {
  PLACE_DOT_LAYER,
  PLACE_LABEL_LAYER,
  SNAPSHOT_FILL_LAYER,
} from "./snapshotLayers";

/** What a card can show: a Country or a place on the Snapshot. */
export type MapSubject = CountryProperties | PlaceProperties;

interface SnapshotPointerHandlers {
  /** The pointer moved; `subject` is what it is over now, or null for none. */
  hover: (subject: MapSubject | null) => void;
  /** A click or tap; `subject` is what it landed on, or null for none. */
  select: (subject: MapSubject | null) => void;
  /**
   * The place with this OHM id on the Snapshot drawn now. MapLibre hands
   * back array properties (Alternate Names) as strings, so places are read
   * from the Snapshot rather than from the rendered feature.
   */
  placeById: (id: number) => PlaceProperties | null;
}

/** Places sit on top of Countries, so the pointer finds a place first. */
function subjectAt(
  map: MapLibreMap,
  event: MapMouseEvent,
  placeById: SnapshotPointerHandlers["placeById"],
): MapSubject | null {
  // A Snapshot faded out completely is not there for the reader to point at.
  if (map.getPaintProperty(SNAPSHOT_FILL_LAYER, "fill-opacity") === 0) {
    return null;
  }
  const [place] = map.queryRenderedFeatures(event.point, {
    layers: [PLACE_LABEL_LAYER, PLACE_DOT_LAYER],
  });
  if (place) {
    const found = placeById(Number(place.properties.id));
    if (found) {
      return found;
    }
  }
  const [country] = map.queryRenderedFeatures(event.point, {
    layers: [SNAPSHOT_FILL_LAYER],
  });
  return country ? (country.properties as CountryProperties) : null;
}

/**
 * Reports what Country or place the pointer is over and what gets clicked.
 * Moving off the map onto the card reports nothing, so the card's link stays
 * reachable.
 */
export function onSnapshotPointer(
  map: MapLibreMap,
  handlers: SnapshotPointerHandlers,
): void {
  map.on("mousemove", (event) => {
    const subject = subjectAt(map, event, handlers.placeById);
    map.getCanvas().style.cursor = subject ? "pointer" : "";
    handlers.hover(subject);
  });
  map.on("click", (event) =>
    handlers.select(subjectAt(map, event, handlers.placeById)),
  );
}
