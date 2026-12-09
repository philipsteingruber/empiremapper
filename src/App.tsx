import type { Map as MapLibreMap } from "maplibre-gl";
import { useRef, useState } from "react";
import { CountryCard } from "@/card/CountryCard";
import { countryOn } from "@/card/countryOn";
import { PlaceCard } from "@/card/PlaceCard";
import { placeOn } from "@/card/placeOn";
import { useMapCard } from "@/card/useMapCard";
import { formatDate } from "@/date/formatDate";
import type { IsoDate } from "@/date/isoDate";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { useStateWithRef } from "@/hooks/useStateWithRef";
import { ModernMap } from "@/map/ModernMap";
import {
  addSnapshot,
  replaceSnapshot,
  setSnapshotOpacity,
} from "@/map/snapshotLayers";
import { placeMinZoom } from "@/map/placeMinZoom";
import { onSnapshotPointer } from "@/map/snapshotPointer";
import { PlaceSearch } from "@/search/PlaceSearch";
import { searchPlaces, type PlaceResult } from "@/search/searchPlaces";
import { loadTimelineData } from "@/snapshot/loadTimelineData";
import {
  isPlace,
  type MapSubject,
  type PlaceProperties,
  type Snapshot,
  type TimelineData,
} from "@/snapshot/snapshotFeature";
import { SnapshotControls } from "@/snapshot/SnapshotControls";
import {
  EMPTY_SNAPSHOT,
  sameFeatures,
  snapshotOn,
} from "@/snapshot/snapshotOn";
import { openingDate, type Timeline } from "@/timeline/timeline";
import { TimelineBar } from "@/timeline/TimelineBar";
import { TIMELINES } from "@/timeline/timelines";

const INITIAL_OPACITY = 0.45;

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
  // The Snapshot on the map, and the one waiting for the next frame.
  const drawnRef = useRef<Snapshot>(EMPTY_SNAPSHOT);
  const pendingRef = useRef<Snapshot | null>(null);

  const [timeline, setTimeline] = useState(timelines[0]);
  // Data arrives after the map loads, possibly after a chip or the opacity slider
  // changed; the refs hand those latest values to the async load.
  const [date, dateRef, setDateValue] = useStateWithRef(
    openingDate(timelines[0]),
  );
  const [opacity, opacityRef, setOpacityValue] =
    useStateWithRef(INITIAL_OPACITY);
  const [error, setError] = useState<string | null>(null);
  const card = useMapCard(CAN_HOVER);

  /**
   * Puts a Snapshot on the map at the next frame. Dragging the time slider
   * asks for one per day passed, so asks within a frame collapse into the
   * last, and a Snapshot with the same features as the one drawn is skipped.
   */
  function drawSnapshot(map: MapLibreMap, snapshot: Snapshot) {
    const frameAlreadyAsked = pendingRef.current !== null;
    pendingRef.current = snapshot;
    if (frameAlreadyAsked) {
      return;
    }
    requestAnimationFrame(() => {
      const next = pendingRef.current;
      pendingRef.current = null;
      if (
        !next ||
        teardownRef.current?.aborted ||
        sameFeatures(drawnRef.current, next)
      ) {
        return;
      }
      drawnRef.current = next;
      replaceSnapshot(map, next);
    });
  }

  /** A place on the Snapshot drawn now, which is what the pointer is over. */
  function placeById(id: number): PlaceProperties | null {
    return (
      drawnRef.current.features
        .filter(isPlace)
        .find((feature) => feature.properties.id === id)?.properties ?? null
    );
  }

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
      drawSnapshot(map, snapshotOn(data, dateRef.current));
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
    // Drawn empty while the data loads, so the layers exist from the start.
    addSnapshot(map, EMPTY_SNAPSHOT, opacityRef.current);
    onSnapshotPointer(map, {
      hover: card.hover,
      select: card.select,
      placeById,
    });
    void loadData(map, timeline);
  }

  /** Shows another Snapshot of the open Timeline. Never moves the map. */
  function handleDateChange(next: IsoDate) {
    setDateValue(next);
    const map = mapRef.current;
    if (!map || !dataRef.current) {
      return;
    }
    const snapshot = snapshotOn(dataRef.current, next);
    drawSnapshot(map, snapshot);
    // The card follows its Country or place to its version on the new date,
    // and closes if it no longer exists then.
    if (card.subject) {
      const version: MapSubject | null =
        card.subject.kind === "country"
          ? countryOn(snapshot, card.subject)
          : placeOn(snapshot, card.subject);
      if (!version) {
        card.select(null);
      } else if (version.id !== card.subject.id) {
        card.replace(version);
      }
    }
  }

  /** Place Search over the Snapshot on show; nothing while the data loads. */
  function searchPlacesNow(query: string): PlaceResult[] {
    const data = dataRef.current;
    return data ? searchPlaces(data, snapshotOn(data, date), query) : [];
  }

  /**
   * Flies to a place found by Place Search and opens its card. The date
   * never changes; the map zooms in far enough for the place to be drawn.
   */
  function handlePlaceChosen(place: PlaceProperties) {
    const map = mapRef.current;
    const data = dataRef.current;
    const feature = data
      ? snapshotOn(data, dateRef.current)
          .features.filter(isPlace)
          .find(({ properties }) => properties.id === place.id)
      : undefined;
    if (!map || !feature) {
      return;
    }
    const [lng, lat] = feature.geometry.coordinates;
    map.flyTo({
      center: [lng, lat],
      zoom: Math.max(map.getZoom(), placeMinZoom(place)),
    });
    card.select(place);
  }

  /** Opens a Timeline at its first Breakpoint and home view. */
  function handleTimelineChange(next: Timeline) {
    setTimeline(next);
    setDateValue(openingDate(next));
    setError(null);
    card.select(null);
    dataRef.current = null;
    const map = mapRef.current;
    if (map) {
      map.jumpTo(next.homeView);
      drawSnapshot(map, EMPTY_SNAPSHOT);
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
      >
        <PlaceSearch search={searchPlacesNow} onChoose={handlePlaceChosen} />
      </TimelineBar>
      {/* The card stacks directly above the panel, so it never covers the legend. */}
      <div className="absolute bottom-3 left-3 flex w-[min(20rem,calc(100vw-1.5rem))] flex-col gap-2">
        {card.subject?.kind === "country" && (
          <CountryCard
            country={card.subject}
            summary={card.summary}
            onClose={() => card.select(null)}
          />
        )}
        {card.subject?.kind === "place" && (
          <PlaceCard place={card.subject} onClose={() => card.select(null)} />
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
