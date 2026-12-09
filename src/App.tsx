import type { Map as MapLibreMap } from "maplibre-gl";
import { useRef, useState } from "react";
import { CountryCard } from "@/card/CountryCard";
import { countryOn } from "@/card/countryOn";
import { formatDate } from "@/card/formatValidity";
import { useCountryCard } from "@/card/useCountryCard";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { useStateWithRef } from "@/hooks/useStateWithRef";
import { ModernMap } from "@/map/ModernMap";
import {
  addSnapshot,
  replaceSnapshot,
  setSnapshotOpacity,
} from "@/map/snapshotLayers";
import { onSnapshotPointer } from "@/map/snapshotPointer";
import { loadTimelineData } from "@/snapshot/loadTimelineData";
import type { TimelineData } from "@/snapshot/snapshotFeature";
import { SnapshotControls } from "@/snapshot/SnapshotControls";
import { snapshotOn } from "@/snapshot/snapshotOn";
import type { Timeline } from "@/timeline/timeline";
import { TimelineBar } from "@/timeline/TimelineBar";
import { TIMELINES } from "@/timeline/timelines";

const INITIAL_OPACITY = 0.45;

/** Drawn while a Timeline's data loads, so the layers exist from the start. */
const NO_SNAPSHOT: TimelineData = { type: "FeatureCollection", features: [] };

/** Touch screens have no hover, so cards open on tap only. */
const CAN_HOVER = window.matchMedia("(hover: hover)").matches;

export function App() {
  if (!TIMELINES.ok) {
    return <TimelineFileProblem message={TIMELINES.error} />;
  }
  return <TimelineMap timelines={TIMELINES.timelines} />;
}

/** Without a readable Timeline there is nothing to show, so say why. */
function TimelineFileProblem({ message }: { message: string }) {
  return (
    <main className="flex h-dvh items-center justify-center p-6">
      <Alert variant="destructive" className="max-w-lg">
        <AlertTitle>A Timeline file could not be read</AlertTitle>
        <AlertDescription>{message}</AlertDescription>
      </Alert>
    </main>
  );
}

function TimelineMap({ timelines }: { timelines: Timeline[] }) {
  // The handlers below repaint the map, an imperative object rendering never
  // reads, so it and the loaded data live in refs, not state.
  const mapRef = useRef<MapLibreMap | null>(null);
  const dataRef = useRef<TimelineData | null>(null);
  // Aborts when the map is torn down; every data load stops with it.
  const teardownRef = useRef<AbortSignal | null>(null);
  // The load for the open Timeline, cancelled if another is opened first.
  const loadRef = useRef<AbortController | null>(null);

  const [timeline, setTimeline] = useState(timelines[0]);
  // Data arrives after the map loads, possibly after a chip or the opacity slider
  // changed; the refs hand those latest values to the async load.
  const [date, dateRef, setDateValue] = useStateWithRef(
    timelines[0].breakpoints[0].date,
  );
  const [opacity, opacityRef, setOpacityValue] =
    useStateWithRef(INITIAL_OPACITY);
  const [error, setError] = useState<string | null>(null);
  const card = useCountryCard(CAN_HOVER);

  async function loadData(map: MapLibreMap, next: Timeline) {
    const teardown = teardownRef.current;
    if (!teardown) {
      return;
    }
    loadRef.current?.abort();
    const load = new AbortController();
    loadRef.current = load;
    const signal = AbortSignal.any([teardown, load.signal]);
    try {
      const data = await loadTimelineData(next.dataFile, signal);
      if (signal.aborted) {
        return;
      }
      dataRef.current = data;
      replaceSnapshot(map, snapshotOn(data, dateRef.current));
    } catch (loadError) {
      if (signal.aborted) {
        return;
      }
      console.error("Snapshot data failed to load", loadError);
      setError("The historical map could not be loaded. Try reloading.");
    }
  }

  function handleMapLoad(map: MapLibreMap, signal: AbortSignal) {
    mapRef.current = map;
    teardownRef.current = signal;
    addSnapshot(map, NO_SNAPSHOT, opacityRef.current);
    onSnapshotPointer(map, { hover: card.hover, select: card.select });
    void loadData(map, timeline);
  }

  /** Shows another Snapshot of the open Timeline. Never moves the map. */
  function handleDateChange(next: string) {
    setDateValue(next);
    const map = mapRef.current;
    if (!map || !dataRef.current) {
      return;
    }
    const snapshot = snapshotOn(dataRef.current, next);
    replaceSnapshot(map, snapshot);
    // The card follows its Country to its version on the new date, and
    // closes if the Country no longer exists then.
    if (card.country) {
      const version = countryOn(snapshot, card.country);
      if (!version) {
        card.select(null);
      } else if (version.id !== card.country.id) {
        card.replace(version);
      }
    }
  }

  /** Opens a Timeline at its first Breakpoint and home view. */
  function handleTimelineChange(next: Timeline) {
    setTimeline(next);
    setDateValue(next.breakpoints[0].date);
    setError(null);
    card.select(null);
    dataRef.current = null;
    const map = mapRef.current;
    if (map) {
      map.jumpTo(next.homeView);
      replaceSnapshot(map, NO_SNAPSHOT);
      void loadData(map, next);
    }
  }

  function handleOpacityChange(value: number) {
    setOpacityValue(value);
    if (mapRef.current) {
      setSnapshotOpacity(mapRef.current, value);
    }
  }

  return (
    <ModernMap initialView={timeline.homeView} onLoad={handleMapLoad}>
      <TimelineBar
        timelines={timelines}
        timeline={timeline}
        onTimelineChange={handleTimelineChange}
        date={date}
        onDateChange={handleDateChange}
      />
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
          dateLabel={formatDate(date)}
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
