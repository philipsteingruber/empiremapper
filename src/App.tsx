import type { Map as MapLibreMap } from "maplibre-gl";
import { useRef, useState } from "react";
import { ModernMap } from "@/map/ModernMap";
import { addSnapshot, setSnapshotOpacity } from "@/map/snapshotLayers";
import { loadTimelineData } from "@/snapshot/loadTimelineData";
import { SnapshotControls } from "@/snapshot/SnapshotControls";
import { snapshotOn } from "@/snapshot/snapshotOn";

/** Fixed until Breakpoints (#7) let the reader choose. */
const SNAPSHOT_DATE = "1939-08-31";
const SNAPSHOT_DATE_LABEL = "31 Aug 1939";
const TIMELINE_FILE = "wwii-europe.geojson";

const INITIAL_OPACITY = 0.45;

export function App() {
  // The slider's change handler needs the map to repaint the Snapshot, but
  // the map is an imperative object rendering never reads, so a ref, not state.
  const mapRef = useRef<MapLibreMap | null>(null);
  const [opacity, setOpacity] = useState(INITIAL_OPACITY);
  // The data arrives after the map loads, possibly after the slider moved;
  // the ref hands that latest value to the async load without re-running it.
  const opacityRef = useRef(INITIAL_OPACITY);
  const [error, setError] = useState<string | null>(null);

  async function handleMapLoad(map: MapLibreMap, signal: AbortSignal) {
    mapRef.current = map;
    try {
      const data = await loadTimelineData(TIMELINE_FILE, signal);
      if (signal.aborted) {
        return;
      }
      addSnapshot(map, snapshotOn(data, SNAPSHOT_DATE), opacityRef.current);
    } catch (loadError) {
      if (signal.aborted) {
        return;
      }
      console.error("Snapshot data failed to load", loadError);
      setError("The historical map could not be loaded. Try reloading.");
    }
  }

  function handleOpacityChange(value: number) {
    setOpacity(value);
    opacityRef.current = value;
    if (mapRef.current) {
      setSnapshotOpacity(mapRef.current, value);
    }
  }

  return (
    <ModernMap onLoad={handleMapLoad}>
      <SnapshotControls
        dateLabel={SNAPSHOT_DATE_LABEL}
        opacity={opacity}
        onOpacityChange={handleOpacityChange}
        error={error}
      />
    </ModernMap>
  );
}
