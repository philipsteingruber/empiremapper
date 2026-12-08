import type { Map as MapLibreMap } from "maplibre-gl";
import { useRef, useState } from "react";
import { CountryCard } from "@/card/CountryCard";
import { useCountryCard } from "@/card/useCountryCard";
import { useStateWithRef } from "@/hooks/useStateWithRef";
import { ModernMap } from "@/map/ModernMap";
import { addSnapshot, setSnapshotOpacity } from "@/map/snapshotLayers";
import { onSnapshotPointer } from "@/map/snapshotPointer";
import { loadTimelineData } from "@/snapshot/loadTimelineData";
import { SnapshotControls } from "@/snapshot/SnapshotControls";
import { snapshotOn } from "@/snapshot/snapshotOn";

/** Fixed until Breakpoints (#7) let the reader choose. */
const SNAPSHOT_DATE = "1939-08-31";
const SNAPSHOT_DATE_LABEL = "31 Aug 1939";
const TIMELINE_FILE = "wwii-europe.geojson";

const INITIAL_OPACITY = 0.45;

/** Touch screens have no hover, so cards open on tap only. */
const CAN_HOVER = window.matchMedia("(hover: hover)").matches;

export function App() {
  // The slider's change handler needs the map to repaint the Snapshot, but
  // the map is an imperative object rendering never reads, so a ref, not state.
  const mapRef = useRef<MapLibreMap | null>(null);
  // The data arrives after the map loads, possibly after the slider moved;
  // the ref hands that latest value to the async load.
  const [opacity, opacityRef, setOpacityValue] =
    useStateWithRef(INITIAL_OPACITY);
  const [error, setError] = useState<string | null>(null);
  const card = useCountryCard(CAN_HOVER);

  async function handleMapLoad(map: MapLibreMap, signal: AbortSignal) {
    mapRef.current = map;
    try {
      const data = await loadTimelineData(TIMELINE_FILE, signal);
      if (signal.aborted) {
        return;
      }
      addSnapshot(map, snapshotOn(data, SNAPSHOT_DATE), opacityRef.current);
      onSnapshotPointer(map, { hover: card.hover, select: card.select });
    } catch (loadError) {
      if (signal.aborted) {
        return;
      }
      console.error("Snapshot data failed to load", loadError);
      setError("The historical map could not be loaded. Try reloading.");
    }
  }

  function handleOpacityChange(value: number) {
    setOpacityValue(value);
    if (mapRef.current) {
      setSnapshotOpacity(mapRef.current, value);
    }
  }

  return (
    <ModernMap onLoad={handleMapLoad}>
      {/* The card stacks directly above the panel, so it never covers the legend. */}
      <div className="absolute bottom-3 left-3 flex w-[min(20rem,calc(100vw-1.5rem))] flex-col gap-2">
        {card.country && (
          <CountryCard
            country={card.country}
            summary={card.summary}
            onClose={() => card.select(null)}
          />
        )}
        <SnapshotControls
          dateLabel={SNAPSHOT_DATE_LABEL}
          opacity={opacity}
          onOpacityChange={handleOpacityChange}
          canHover={CAN_HOVER}
          hoverCards={card.hoverCards}
          onHoverCardsChange={card.setHoverCards}
          error={error}
        />
      </div>
    </ModernMap>
  );
}
