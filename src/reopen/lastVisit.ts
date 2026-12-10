import { type IsoDate, isIsoDate } from "@/date/isoDate";
import {
  asHomeView,
  type HomeView,
  openingDate,
  type Timeline,
} from "@/timeline/timeline";

/** Where the reader was: the Timeline open, its date and the map's view. */
export interface LastVisit {
  timeline: Timeline;
  date: IsoDate;
  view: HomeView;
}

/** The stored shape. Bump the version when it changes; older ones are dropped. */
interface StoredVisit {
  version: 1;
  timelineId: string;
  date: IsoDate;
  center: [number, number];
  zoom: number;
}

export function serializeLastVisit({
  timeline,
  date,
  view,
}: LastVisit): string {
  const stored: StoredVisit = {
    version: 1,
    timelineId: timeline.id,
    date,
    center: view.center,
    zoom: view.zoom,
  };
  return JSON.stringify(stored);
}

/** A Timeline as it first appears: at its first Breakpoint and home view. */
function openingVisit(timeline: Timeline): LastVisit {
  return { timeline, date: openingDate(timeline), view: timeline.homeView };
}

function parseJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/**
 * The visit saved as `stored`, or the first Timeline as it first appears
 * when nothing usable was saved: no text, corrupt text, another version of
 * the shape, or a Timeline that no longer exists. A saved date outside its
 * Timeline, or a broken view, gives way to the Timeline's own.
 */
export function parseLastVisit(
  stored: string | null,
  timelines: Timeline[],
): LastVisit {
  const fallback = openingVisit(timelines[0]);
  const json = stored === null ? null : parseJson(stored);
  if (!isRecord(json) || json.version !== 1) {
    return fallback;
  }
  const timeline = timelines.find(({ id }) => id === json.timelineId);
  if (!timeline) {
    return fallback;
  }
  const { breakpoints } = timeline;
  // IsoDates sort as strings.
  const date =
    isIsoDate(json.date) &&
    breakpoints[0].date <= json.date &&
    json.date <= breakpoints[breakpoints.length - 1].date
      ? json.date
      : openingDate(timeline);
  const view =
    asHomeView({ center: json.center, zoom: json.zoom }) ?? timeline.homeView;
  return { timeline, date, view };
}
