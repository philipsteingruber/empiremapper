import { describe, expect, it } from "vitest";
import { readLastVisit, writeLastVisit } from "./lastVisitStorage";
import { coldWar, firstVisit, savedVisit, wwii } from "./testVisits";

const timelines = [wwii, coldWar];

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
    writeLastVisit(savedVisit, () => storage);
    expect(readLastVisit(timelines, () => storage)).toEqual(savedVisit);
  });

  it("opens the first Timeline when the storage cannot be read", () => {
    expect(readLastVisit(timelines, refusingStorage)).toEqual(firstVisit);
  });

  it("opens the first Timeline when the browser offers no storage at all", () => {
    const noStorage = () => {
      throw new DOMException("Access denied", "SecurityError");
    };
    expect(readLastVisit(timelines, noStorage)).toEqual(firstVisit);
  });
});

describe("writeLastVisit", () => {
  it("carries on without saving when the storage refuses the write", () => {
    expect(() => writeLastVisit(savedVisit, refusingStorage)).not.toThrow();
  });
});
