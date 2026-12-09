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
import type { HomeView } from "@/timeline/timeline";
import { muteModernMap } from "./muteModernMap";

// MapLibre looks for its worker next to its own module, which Vite's
// dependency pre-bundling moves. Point it at the file Vite serves instead.
setWorkerUrl(workerUrl);

const BASEMAP_STYLE_URL = "https://tiles.openfreemap.org/styles/positron";

/**
 * The OSM attribution guidelines require the map's credits to show in full
 * when it opens; MapLibre collapses them to an (i) button on the first drag.
 * While they are open, this publishes where they end as
 * `--expanded-credits-bottom` on the map's wrapper (0px once collapsed), so
 * controls can sit below them instead of under them. Returns a function that
 * stops tracking.
 */
function trackExpandedCredits(container: HTMLElement): () => void {
  const credits = container.querySelector<HTMLElement>(
    ".maplibregl-ctrl-attrib",
  );
  const wrapper = container.parentElement;
  if (!credits || !wrapper) {
    return () => {};
  }
  // Collapsing or expanding the credits changes their size.
  const observer = new ResizeObserver(() => {
    const expanded = credits.classList.contains("maplibregl-compact-show");
    const bottom =
      credits.getBoundingClientRect().bottom -
      container.getBoundingClientRect().top;
    wrapper.style.setProperty(
      "--expanded-credits-bottom",
      expanded ? `${Math.ceil(bottom)}px` : "0px",
    );
  });
  observer.observe(credits);
  return () => observer.disconnect();
}

interface ModernMapProps {
  /** Where the map starts. Read once, when the map is created. */
  initialView: HomeView;
  /**
   * Called once the Modern Map has loaded, so Snapshot layers can be added on
   * top. The signal aborts when the map is torn down; anything still loading
   * for it should stop.
   */
  onLoad: (map: MapLibreMap, signal: AbortSignal) => void;
  children?: ReactNode;
}

/** Full-screen MapLibre map showing the muted Modern Map. */
export function ModernMap({ initialView, onLoad, children }: ModernMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  // Only the first view matters: later views are the reader's own, or come
  // from opening a Timeline, never from rebuilding the map. A ref keeps it
  // out of the effect's dependencies.
  const initialViewRef = useRef(initialView);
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
      center: initialViewRef.current.center,
      zoom: initialViewRef.current.zoom,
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
    const stopTrackingCredits = trackExpandedCredits(container);

    const teardown = new AbortController();
    map.once("load", () => {
      hasLoaded = true;
      setLoadError(null);
      handleLoad(map, teardown.signal);
    });

    return () => {
      teardown.abort();
      stopTrackingCredits();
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
