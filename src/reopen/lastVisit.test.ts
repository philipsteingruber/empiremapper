import { describe, expect, it } from "vitest";
import { isoDate } from "@/date/isoDate";
import { parseLastVisit, serializeLastVisit } from "./lastVisit";
import { coldWar, firstVisit, savedVisit, wwii } from "./testVisits";

const timelines = [wwii, coldWar];

describe("parseLastVisit", () => {
  it("restores the visit that was saved", () => {
    expect(parseLastVisit(serializeLastVisit(savedVisit), timelines)).toEqual(
      savedVisit,
    );
  });

  it("opens the first Timeline as it first appears when nothing was saved", () => {
    expect(parseLastVisit(null, timelines)).toEqual(firstVisit);
  });

  it("opens the first Timeline when the saved one no longer exists", () => {
    const stored = serializeLastVisit({
      ...savedVisit,
      timeline: { ...coldWar, id: "retired" },
    });
    expect(parseLastVisit(stored, timelines)).toEqual(firstVisit);
  });

  it("opens the first Timeline when the saved text is not JSON", () => {
    expect(parseLastVisit("{not json", timelines)).toEqual(firstVisit);
  });

  it("opens the first Timeline when the saved shape has another version", () => {
    const stored = JSON.stringify({
      ...JSON.parse(serializeLastVisit(savedVisit)),
      version: 2,
    });
    expect(parseLastVisit(stored, timelines)).toEqual(firstVisit);
  });

  function storedWith(changes: Record<string, unknown>): string {
    return JSON.stringify({
      ...JSON.parse(serializeLastVisit(savedVisit)),
      ...changes,
    });
  }

  it("opens the saved Timeline at its first Breakpoint when the saved date lies outside it", () => {
    expect(
      parseLastVisit(storedWith({ date: "1939-09-01" }), timelines),
    ).toEqual({ ...savedVisit, date: isoDate("1947-03-12") });
  });

  it("opens the saved Timeline at its first Breakpoint when the saved date is not a date", () => {
    expect(parseLastVisit(storedWith({ date: 1950 }), timelines)).toEqual({
      ...savedVisit,
      date: isoDate("1947-03-12"),
    });
  });

  it("opens the saved Timeline at its home view when the saved view is not a map position", () => {
    expect(
      parseLastVisit(
        storedWith({ view: { center: [999, 54], zoom: 8 } }),
        timelines,
      ),
    ).toEqual({ ...savedVisit, view: coldWar.homeView });
  });
});
