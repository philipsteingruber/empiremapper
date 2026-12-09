import { parseTimeline, type Timeline } from "./timeline.ts";

/** Every Timeline file in the repo, bundled into the app at build time. */
const FILES = import.meta.glob<unknown>("./timelines/*.json", {
  eager: true,
  import: "default",
});

/** The Timelines, or the reason a Timeline file could not be read. */
export type TimelinesResult =
  { ok: true; timelines: Timeline[] } | { ok: false; error: string };

/**
 * Reads Timeline files into Timelines, sorted by name so the picker's order
 * and the first Timeline the app opens don't depend on file names.
 */
export function readTimelines(files: Record<string, unknown>): TimelinesResult {
  try {
    const timelines = Object.entries(files)
      .map(([file, json]) => parseTimeline(file, json))
      .sort((a, b) => a.name.localeCompare(b.name));
    if (timelines.length === 0) {
      return { ok: false, error: "There are no Timeline files." };
    }
    return { ok: true, timelines };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : String(error),
    };
  }
}

export const TIMELINES = readTimelines(FILES);
