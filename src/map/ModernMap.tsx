import { Map as MapLibreMap, setWorkerUrl } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import workerUrl from "maplibre-gl/dist/maplibre-gl-worker.mjs?url";
import { useEffect, useRef, useState } from "react";
import { muteModernMap } from "./muteModernMap";

// MapLibre looks for its worker next to its own module, which Vite's
// dependency pre-bundling moves. Point it at the file Vite serves instead.
setWorkerUrl(workerUrl);

const BASEMAP_STYLE_URL = "https://tiles.openfreemap.org/styles/positron";

/** Roughly Portugal to Ukraine, North Africa's coast to southern Scandinavia. */
const EUROPE_BOUNDS: [[number, number], [number, number]] = [
  [-11, 35],
  [32, 60],
];

/**
 * Full-screen MapLibre map showing the muted Modern Map. Later tickets add
 * Snapshot layers on top of it.
 */
export function ModernMap() {
  const containerRef = useRef<HTMLDivElement>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  // MapLibre is an imperative library bound to a DOM node, so creating and
  // tearing it down has to follow the component's mount lifecycle.
  useEffect(() => {
    const container = containerRef.current;
    if (!container) {
      return;
    }

    const map = new MapLibreMap({
      container,
      style: BASEMAP_STYLE_URL,
      transformStyle: (_previous, next) => muteModernMap(next),
      bounds: EUROPE_BOUNDS,
    });

    // Errors after the first load are usually a single failed tile, which
    // MapLibre retries on the next pan; only a failed first load blocks the map.
    let hasLoaded = false;
    map.on("error", (event) => {
      console.error("Map error", event.error);
      if (!hasLoaded) {
        setLoadError("The map could not be loaded. Check your connection.");
      }
    });
    map.once("load", () => {
      hasLoaded = true;
      setLoadError(null);
    });

    return () => map.remove();
  }, []);

  return (
    <div className="modern-map">
      <div ref={containerRef} className="modern-map__canvas" />
      {loadError && (
        <p role="alert" className="modern-map__error">
          {loadError}
        </p>
      )}
    </div>
  );
}
