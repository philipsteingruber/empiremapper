/** A date in a Timeline that has a short label: a shortcut to its Snapshot. */
export interface Breakpoint {
  /** An ISO `YYYY-MM-DD` date. */
  date: string;
  /** Such as "Eve of war". Some Breakpoints are only a date. */
  label?: string;
}

/** Where the map goes when a Timeline is opened. */
export interface HomeView {
  /** Longitude, then latitude. */
  center: [number, number];
  zoom: number;
}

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

const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;

/** Whether a string is a real calendar date such as 1939-08-31 (not 1939-02-30). */
function isIsoDate(value: unknown): value is string {
  if (typeof value !== "string") {
    return false;
  }
  const match = ISO_DATE.exec(value);
  if (!match) {
    return false;
  }
  const [, year, month, day] = match.map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.trim() !== "";
}

function isNumberBetween(value: unknown, min: number, max: number): boolean {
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

function parseHomeView(
  value: unknown,
  fail: (problem: string) => never,
): HomeView {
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
  return { center: [center[0], center[1]], zoom: zoom as number };
}

function parseBreakpoints(
  value: unknown,
  fail: (problem: string) => never,
): Breakpoint[] {
  if (!Array.isArray(value) || value.length === 0) {
    fail(`breakpoints must be a non-empty list, got ${shown(value)}`);
  }
  return value.map((entry: unknown, index) => {
    const at = `breakpoints[${index}]`;
    if (!isRecord(entry)) {
      fail(`${at} must be an object, got ${shown(entry)}`);
    }
    if (!isIsoDate(entry.date)) {
      fail(`${at}.date must be a YYYY-MM-DD date, got ${shown(entry.date)}`);
    }
    const previous: unknown = index > 0 ? value[index - 1] : undefined;
    // ISO dates sort as strings; the previous entry was checked already.
    if (isRecord(previous) && (previous.date as string) >= entry.date) {
      fail(`${at}.date ${entry.date} must come after ${String(previous.date)}`);
    }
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
    homeView: parseHomeView(homeView, fail),
    breakpoints: parseBreakpoints(breakpoints, fail),
  };
}
