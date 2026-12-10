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
import { viewOf } from "@/map/viewOf";
import { readLastVisit, writeLastVisit } from "@/reopen/lastVisitStorage";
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
  // reads, so it lives in a ref, not state.
  const mapRef = useRef<MapLibreMap | null>(null);
  // Aborts when the map is torn down; every data load stops with it.
  const teardownRef = useRef<AbortSignal | null>(null);
  // The load for the open Timeline, cancelled if another is opened first.
  const loadRef = useRef<AbortController | null>(null);
  // The Snapshot on the map, and the one waiting for the next frame.
  const drawnRef = useRef<Snapshot>(EMPTY_SNAPSHOT);
  const pendingRef = useRef<Snapshot | null>(null);

  // Read once: where the reader left off, or the first Timeline's opening.
  const [lastVisit] = useState(() => readLastVisit(timelines));
  // The map's moveend handler saves the visit, so it reads the Timeline and
  // date through refs.
  const [timeline, timelineRef, setTimelineValue] = useStateWithRef(
    lastVisit.timeline,
  );
  // Until the map loads, the view it will open at: the saved one, or the
  // home view of a Timeline opened while it loads.
  const viewBeforeLoadRef = useRef(lastVisit.view);
  // The frame that will save the date, so dragging the slider saves at most
  // once per frame.
  const saveFrameRef = useRef(0);
  // Data arrives after the map loads, possibly after a chip or the opacity slider
  // changed; the refs hand those latest values to the async load.
  const [date, dateRef, setDateValue] = useStateWithRef(lastVisit.date);
  const [opacity, opacityRef, setOpacityValue] =
    useStateWithRef(INITIAL_OPACITY);
  // Place Search renders from the loaded data; the map handlers read the ref.
  const [data, dataRef, setData] = useStateWithRef<TimelineData | null>(null);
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

  /** Saves where the reader is, so the next visit reopens there. */
  function saveVisit() {
    const map = mapRef.current;
    writeLastVisit({
      timeline: timelineRef.current,
      date: dateRef.current,
      view: map ? viewOf(map) : viewBeforeLoadRef.current,
    });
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
      const loaded = await loadTimelineData(next.dataFile, signal);
      if (signal.aborted) {
        return;
      }
      setData(loaded);
      drawSnapshot(map, snapshotOn(loaded, dateRef.current));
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
    // A Timeline opened while the map loaded goes to its own home view.
    if (viewBeforeLoadRef.current !== lastVisit.view) {
      map.jumpTo(viewBeforeLoadRef.current);
    }
    // Drawn empty while the data loads, so the layers exist from the start.
    addSnapshot(map, EMPTY_SNAPSHOT, opacityRef.current);
    onSnapshotPointer(map, {
      hover: card.hover,
      select: card.select,
      placeById,
    });
    // Every pan, zoom, flight and jump ends in moveend.
    map.on("moveend", saveVisit);
    void loadData(map, timeline);
  }

  /** Shows another Snapshot of the open Timeline. Never moves the map. */
  function handleDateChange(next: IsoDate) {
    setDateValue(next);
    if (!saveFrameRef.current) {
      saveFrameRef.current = requestAnimationFrame(() => {
        saveFrameRef.current = 0;
        saveVisit();
      });
    }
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

  /** Place Search over the Snapshot on show, once the data has loaded. */
  const searchSnapshotPlaces = data
    ? (query: string) => searchPlaces(data, date, query)
    : null;

  /**
   * Flies to a place found by Place Search and opens its card. The date
   * never changes; the map zooms in far enough for the place to be drawn.
   */
  function handlePlaceChosen({ place, at }: PlaceResult) {
    const map = mapRef.current;
    if (!map) {
      return;
    }
    map.flyTo({
      center: at,
      zoom: Math.max(map.getZoom(), placeMinZoom(place)),
    });
    card.select(place);
  }

  /** Opens a Timeline at its first Breakpoint and home view. */
  function handleTimelineChange(next: Timeline) {
    setTimelineValue(next);
    setDateValue(openingDate(next));
    setError(null);
    card.select(null);
    setData(null);
    const map = mapRef.current;
    if (!map) {
      // No moveend will save it: the map jumps there once it loads.
      viewBeforeLoadRef.current = next.homeView;
      saveVisit();
      return;
    }
    // Saved by the moveend this jump fires.
    map.jumpTo(next.homeView);
    drawSnapshot(map, EMPTY_SNAPSHOT);
    void loadData(map, next);
  }

  function handleOpacityChange(value: number) {
    setOpacityValue(value);
    if (mapRef.current) {
      setSnapshotOpacity(mapRef.current, value);
    }
  }

  return (
    <ModernMap initialView={lastVisit.view} onLoad={handleMapLoad}>
      <TimelineBar
        timelines={timelines}
        timeline={timeline}
        onTimelineChange={handleTimelineChange}
        date={date}
        onDateChange={handleDateChange}
        search={
          // A new Timeline starts with an empty search box.
          <PlaceSearch
            key={timeline.id}
            search={searchSnapshotPlaces}
            onChoose={handlePlaceChosen}
          />
        }
      />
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
