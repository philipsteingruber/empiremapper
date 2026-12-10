import { describe, expect, it } from "vitest";
import { isoDate } from "@/date/isoDate";
import type { Timeline } from "@/timeline/timeline";
import { readLastVisit, writeLastVisit } from "./lastVisitStorage";

const wwii: Timeline = {
  id: "wwii-europe",
  name: "WWII Europe",
  dataFile: "wwii-europe.geojson",
  homeView: { center: [13.4, 52.5], zoom: 4 },
  breakpoints: [
    { date: isoDate("1938-01-01") },
    { date: isoDate("1946-01-01") },
  ],
};

const danzig = {
  timeline: wwii,
  date: isoDate("1940-12-31"),
  view: { center: [18.65, 54.35] as [number, number], zoom: 8 },
};

function memoryStorage(): Pick<Storage, "getItem" | "setItem"> {
  const items = new Map<string, string>();
  return {
    getItem: (key) => items.get(key) ?? null,
    setItem: (key, value) => {
      items.set(key, value);
    },
  };
}

function refusingStorage(): Pick<Storage, "getItem" | "setItem"> {
  return {
    getItem: () => {
      throw new DOMException("Storage is disabled", "SecurityError");
    },
    setItem: () => {
      throw new DOMException("Storage is full", "QuotaExceededError");
    },
  };
}

describe("readLastVisit", () => {
  it("restores the visit last written to the same storage", () => {
    const storage = memoryStorage();
    writeLastVisit(danzig, () => storage);
    expect(readLastVisit([wwii], () => storage)).toEqual(danzig);
  });

  it("opens the first Timeline when the storage cannot be read", () => {
    expect(readLastVisit([wwii], refusingStorage).date).toBe(
      isoDate("1938-01-01"),
    );
  });

  it("opens the first Timeline when the browser offers no storage at all", () => {
    const noStorage = () => {
      throw new DOMException("Access denied", "SecurityError");
    };
    expect(readLastVisit([wwii], noStorage).date).toBe(isoDate("1938-01-01"));
  });
});

describe("writeLastVisit", () => {
  it("carries on without saving when the storage refuses the write", () => {
    expect(() => writeLastVisit(danzig, refusingStorage)).not.toThrow();
  });
});
