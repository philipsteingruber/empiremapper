import { type IsoDate, isIsoDate } from "@/date/isoDate";
import { isRecord } from "@/lib/isRecord";

/** A date in a Timeline that has a short label: a shortcut to its Snapshot. */
export interface Breakpoint {
  date: IsoDate;
  /** Such as "Eve of war". Some Breakpoints are only a date. */
  label?: string;
}

/** Where a map is looking. */
export interface MapView {
  /** Longitude, then latitude. */
  center: [number, number];
  zoom: number;
}

/** Where the map goes when a Timeline is opened. */
export type HomeView = MapView;

/** A named, curated list of Breakpoints for one topic, such as WWII Europe. */
export interface Timeline {
  /** The file's name without its extension, such as "wwii-europe". */
  id: string;
  name: string;
  /** The Timeline's prebuilt Snapshot data file in public/data (ADR 0003). */
  dataFile: string;
  homeView: HomeView;
  /** In date order, earliest first. Never empty. */
  breakpoints: Breakpoint[];
}

/** A Timeline file that the app cannot read, naming the file and the fault. */
export class TimelineFileError extends Error {
  constructor(file: string, problem: string) {
    super(`Timeline file ${file}: ${problem}`);
    this.name = "TimelineFileError";
  }
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.trim() !== "";
}

function isNumberBetween(
  value: unknown,
  min: number,
  max: number,
): value is number {
  return (
    typeof value === "number" &&
    Number.isFinite(value) &&
    min <= value &&
    value <= max
  );
}

function shown(value: unknown): string {
  return value === undefined ? "nothing" : JSON.stringify(value);
}

function parseMapView(
  value: unknown,
  fail: (problem: string) => never,
): MapView {
  if (!isRecord(value)) {
    fail(`homeView must be an object, got ${shown(value)}`);
  }
  const { center, zoom } = value;
  if (
    !Array.isArray(center) ||
    center.length !== 2 ||
    !isNumberBetween(center[0], -180, 180) ||
    !isNumberBetween(center[1], -90, 90)
  ) {
    fail(`homeView.center must be [longitude, latitude], got ${shown(center)}`);
  }
  if (!isNumberBetween(zoom, 0, 22)) {
    fail(`homeView.zoom must be a number from 0 to 22, got ${shown(zoom)}`);
  }
  return { center: [center[0], center[1]], zoom };
}

/** `value` as a map view, or null if it is not a valid one. */
export function asMapView(value: unknown): MapView | null {
  try {
    return parseMapView(value, (problem) => {
      throw new Error(problem);
    });
  } catch {
    return null;
  }
}

function parseBreakpoints(
  value: unknown,
  fail: (problem: string) => never,
): Breakpoint[] {
  if (!Array.isArray(value) || value.length === 0) {
    fail(`breakpoints must be a non-empty list, got ${shown(value)}`);
  }
  let previousDate: IsoDate | null = null;
  return value.map((entry: unknown, index) => {
    const at = `breakpoints[${index}]`;
    if (!isRecord(entry)) {
      fail(`${at} must be an object, got ${shown(entry)}`);
    }
    if (!isIsoDate(entry.date)) {
      fail(`${at}.date must be a YYYY-MM-DD date, got ${shown(entry.date)}`);
    }
    // IsoDates sort as strings.
    if (previousDate !== null && previousDate >= entry.date) {
      fail(`${at}.date ${entry.date} must come after ${previousDate}`);
    }
    previousDate = entry.date;
    if (entry.label === undefined) {
      return { date: entry.date };
    }
    if (!isNonEmptyString(entry.label)) {
      fail(`${at}.label must be text, or left out, got ${shown(entry.label)}`);
    }
    return { date: entry.date, label: entry.label };
  });
}

/**
 * Reads one Timeline file's parsed JSON. `file` is its path, used both for
 * the Timeline's id and to name the file in errors. Throws a
 * TimelineFileError describing the first fault found.
 */
export function parseTimeline(file: string, json: unknown): Timeline {
  // Annotated, not inferred, so TypeScript narrows after each call.
  const fail: (problem: string) => never = (problem) => {
    throw new TimelineFileError(file, problem);
  };
  if (!isRecord(json)) {
    fail(`must hold a JSON object, got ${shown(json)}`);
  }
  const { name, dataFile, homeView, breakpoints } = json;
  if (!isNonEmptyString(name)) {
    fail(`name must be text, got ${shown(name)}`);
  }
  if (!isNonEmptyString(dataFile) || !dataFile.endsWith(".geojson")) {
    fail(`dataFile must name a .geojson file, got ${shown(dataFile)}`);
  }
  return {
    id: (file.split("/").pop() ?? file).replace(/\.json$/, ""),
    name,
    dataFile,
    homeView: parseMapView(homeView, fail),
    breakpoints: parseBreakpoints(breakpoints, fail),
  };
}

/** The date a Timeline opens at: its first Breakpoint's. */
export function openingDate(timeline: Timeline): IsoDate {
  return timeline.breakpoints[0].date;
}

/** The date a Timeline ends at: its last Breakpoint's. */
export function closingDate(timeline: Timeline): IsoDate {
  return timeline.breakpoints[timeline.breakpoints.length - 1].date;
}

/** Whether a date lies between a Timeline's first and last Breakpoints. */
export function isWithinTimeline(timeline: Timeline, date: IsoDate): boolean {
  // IsoDates sort as strings.
  return openingDate(timeline) <= date && date <= closingDate(timeline);
}
