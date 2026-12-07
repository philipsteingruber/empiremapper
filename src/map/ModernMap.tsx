import {
  AttributionControl,
  Map as MapLibreMap,
  setWorkerUrl,
} from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import workerUrl from "maplibre-gl/dist/maplibre-gl-worker.mjs?url";
import {
  type ReactNode,
  useEffect,
  useEffectEvent,
  useRef,
  useState,
} from "react";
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

interface ModernMapProps {
  /**
   * Called once the Modern Map has loaded, so Snapshot layers can be added on
   * top. The signal aborts when the map is torn down; anything still loading
   * for it should stop.
   */
  onLoad: (map: MapLibreMap, signal: AbortSignal) => void;
  children?: ReactNode;
}

/** Full-screen MapLibre map showing the muted Modern Map. */
export function ModernMap({ onLoad, children }: ModernMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  // The map is created once, but the parent's onLoad may change between
  // renders; useEffectEvent lets the effect call the latest one without
  // listing it as a dependency, which would rebuild the map.
  const handleLoad = useEffectEvent((map: MapLibreMap, signal: AbortSignal) =>
    onLoad(map, signal),
  );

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
      attributionControl: false,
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
    // Top-right: on phones the attribution spans the bottom edge, where the
    // card and Snapshot panel sit.
    map.addControl(new AttributionControl({ compact: true }), "top-right");

    const teardown = new AbortController();
    map.once("load", () => {
      hasLoaded = true;
      setLoadError(null);
      handleLoad(map, teardown.signal);
    });

    return () => {
      teardown.abort();
      map.remove();
    };
  }, []);

  return (
    <div className="modern-map">
      <div ref={containerRef} className="modern-map__canvas" />
      {loadError && (
        <p role="alert" className="modern-map__error">
          {loadError}
        </p>
      )}
      {children}
    </div>
  );
}
