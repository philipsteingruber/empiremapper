import { describe, expect, it } from "vitest";
import { dayNumber } from "@/date/dayNumber";
import { isoDate } from "@/date/isoDate";
import { parseTimeline } from "./timeline.ts";
import { sliderRange, sliderTicks } from "./sliderScale.ts";

function timelineWith(dates: string[]) {
  return parseTimeline("./timelines/test.json", {
    name: "Test",
    dataFile: "test.geojson",
    homeView: { center: [0, 0], zoom: 4 },
    breakpoints: dates.map((date) => ({ date, label: `At ${date}` })),
  });
}

describe("sliderRange", () => {
  it("starts before the first Breakpoint and ends after the last", () => {
    const timeline = timelineWith(["1938-01-01", "1946-01-01"]);
    const range = sliderRange(timeline);
    expect(range.min).toBeLessThan(dayNumber(isoDate("1938-01-01")));
    expect(range.max).toBeGreaterThan(dayNumber(isoDate("1946-01-01")));
  });

  it("keeps the margin small next to the Timeline's span", () => {
    const timeline = timelineWith(["1938-01-01", "1946-01-01"]);
    const span =
      dayNumber(isoDate("1946-01-01")) - dayNumber(isoDate("1938-01-01"));
    const range = sliderRange(timeline);
    expect(range.max - range.min).toBeLessThan(span * 1.1);
  });

  it("gives a one-Breakpoint Timeline a range around its date", () => {
    const timeline = timelineWith(["1939-08-31"]);
    const range = sliderRange(timeline);
    expect(range.min).toBeLessThan(dayNumber(isoDate("1939-08-31")));
    expect(range.max).toBeGreaterThan(dayNumber(isoDate("1939-08-31")));
  });
});

describe("sliderTicks", () => {
  it("places each Breakpoint along the slider in proportion to its date", () => {
    const timeline = timelineWith(["1938-01-01", "1942-01-01", "1946-01-01"]);
    const [first, middle, last] = sliderTicks(timeline);
    expect(first.position).toBeGreaterThan(0);
    expect(last.position).toBeLessThan(1);
    expect(middle.position).toBeCloseTo(
      (first.position + last.position) / 2,
      2,
    );
  });

  it("labels each tick with its Breakpoint's date and label", () => {
    const timeline = timelineWith(["1939-08-31"]);
    expect(sliderTicks(timeline)[0]).toMatchObject({
      date: "1939-08-31",
      dateLabel: "Aug 1939",
      title: "31 Aug 1939 — At 1939-08-31",
    });
  });

  it("alternates neighbouring tick labels between two rows so close dates don't overlap", () => {
    const timeline = timelineWith(["1939-08-31", "1939-12-31", "1940-12-31"]);
    expect(sliderTicks(timeline).map((tick) => tick.row)).toEqual([0, 1, 0]);
  });
});
