import type { Timeline } from "@/timeline/timeline";
import {
  type LastVisit,
  parseLastVisit,
  serializeLastVisit,
} from "./lastVisit";

const KEY = "empiremapper.lastVisit";

type VisitStorage = Pick<Storage, "getItem" | "setItem">;

/**
 * Browser storage. Reading the property itself throws where storage is
 * blocked, so callers get it through a function and catch.
 */
const browserStorage = (): VisitStorage => localStorage;

/**
 * The visit saved in browser storage, or the first Timeline as it first
 * appears when storage holds nothing usable or cannot be read.
 */
export function readLastVisit(
  timelines: Timeline[],
  storage: () => VisitStorage = browserStorage,
): LastVisit {
  let stored: string | null = null;
  try {
    stored = storage().getItem(KEY);
  } catch (error) {
    console.warn("Could not read the last visit", error);
  }
  return parseLastVisit(stored, timelines);
}

/**
 * Saves a visit to browser storage. A refused write (storage blocked or
 * full) only means the next visit opens at the default, so it is logged and
 * otherwise ignored.
 */
export function writeLastVisit(
  visit: LastVisit,
  storage: () => VisitStorage = browserStorage,
): void {
  try {
    storage().setItem(KEY, serializeLastVisit(visit));
  } catch (error) {
    console.warn("Could not save the last visit", error);
  }
}
