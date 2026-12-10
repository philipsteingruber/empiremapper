import { describe, expect, it } from "vitest";
import { isoDate } from "@/date/isoDate";
import type { Timeline } from "@/timeline/timeline";
import { parseLastVisit, serializeLastVisit } from "./lastVisit";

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
const coldWar: Timeline = {
  id: "cold-war",
  name: "Cold War",
  dataFile: "cold-war.geojson",
  homeView: { center: [20, 50], zoom: 3 },
  breakpoints: [
    { date: isoDate("1947-03-12") },
    { date: isoDate("1991-12-26") },
  ],
};
const timelines = [wwii, coldWar];

const firstVisit = {
  timeline: wwii,
  date: isoDate("1938-01-01"),
  view: wwii.homeView,
};

const danzig = {
  timeline: coldWar,
  date: isoDate("1950-06-25"),
  view: { center: [18.65, 54.35] as [number, number], zoom: 8 },
};

describe("parseLastVisit", () => {
  it("restores the visit that was saved", () => {
    expect(parseLastVisit(serializeLastVisit(danzig), timelines)).toEqual(
      danzig,
    );
  });

  it("opens the first Timeline as it first appears when nothing was saved", () => {
    expect(parseLastVisit(null, timelines)).toEqual(firstVisit);
  });

  it("opens the first Timeline when the saved one no longer exists", () => {
    const stored = serializeLastVisit({
      ...danzig,
      timeline: { ...coldWar, id: "retired" },
    });
    expect(parseLastVisit(stored, timelines)).toEqual(firstVisit);
  });

  it("opens the first Timeline when the saved text is not JSON", () => {
    expect(parseLastVisit("{not json", timelines)).toEqual(firstVisit);
  });

  it("opens the first Timeline when the saved shape has another version", () => {
    const stored = JSON.stringify({
      ...JSON.parse(serializeLastVisit(danzig)),
      version: 2,
    });
    expect(parseLastVisit(stored, timelines)).toEqual(firstVisit);
  });

  function storedWith(changes: Record<string, unknown>): string {
    return JSON.stringify({
      ...JSON.parse(serializeLastVisit(danzig)),
      ...changes,
    });
  }

  it("opens the saved Timeline at its first Breakpoint when the saved date lies outside it", () => {
    expect(
      parseLastVisit(storedWith({ date: "1939-09-01" }), timelines),
    ).toEqual({ ...danzig, date: isoDate("1947-03-12") });
  });

  it("opens the saved Timeline at its first Breakpoint when the saved date is not a date", () => {
    expect(parseLastVisit(storedWith({ date: 1950 }), timelines)).toEqual({
      ...danzig,
      date: isoDate("1947-03-12"),
    });
  });

  it("opens the saved Timeline at its home view when the saved view is not a map position", () => {
    expect(
      parseLastVisit(storedWith({ center: [999, 54], zoom: 8 }), timelines),
    ).toEqual({ ...danzig, view: coldWar.homeView });
  });
});
