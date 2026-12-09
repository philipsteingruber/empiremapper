import { describe, expect, it } from "vitest";
import { dayNumber } from "@/date/dayNumber";
import { isoDate } from "@/date/isoDate";
import { chosenDay, sliderScale } from "./sliderScale.ts";
import { parseTimeline } from "./timeline.ts";

function timelineWith(breakpoints: { date: string; label?: string }[]) {
  return parseTimeline("./timelines/test.json", {
    name: "Test",
    dataFile: "test.geojson",
    homeView: { center: [0, 0], zoom: 4 },
    breakpoints,
  });
}

function timelineOn(dates: string[]) {
  return timelineWith(dates.map((date) => ({ date })));
}

const day = (date: string) => dayNumber(isoDate(date));

describe("sliderScale", () => {
  it("starts the track before the first Breakpoint", () => {
    const scale = sliderScale(timelineOn(["1938-01-01", "1946-01-01"]));
    expect(scale.trackMin).toBeLessThan(day("1938-01-01"));
  });

  it("ends the track after the last Breakpoint", () => {
    const scale = sliderScale(timelineOn(["1938-01-01", "1946-01-01"]));
    expect(scale.trackMax).toBeGreaterThan(day("1946-01-01"));
  });

  it("keeps the margin a small share of the Breakpoints' span", () => {
    const scale = sliderScale(timelineOn(["1938-01-01", "1946-01-01"]));
    const span = day("1946-01-01") - day("1938-01-01");
    expect(scale.trackMax - scale.trackMin).toBeLessThan(span * 1.1);
  });

  it("pads the track around a one-Breakpoint Timeline's date", () => {
    const scale = sliderScale(timelineOn(["1939-08-31"]));
    expect(scale.trackMax - scale.trackMin).toBeGreaterThan(0);
  });

  it("places a Breakpoint midway in time midway between its neighbours' ticks", () => {
    const { ticks } = sliderScale(
      timelineOn(["1938-01-01", "1942-01-01", "1946-01-01"]),
    );
    const [first, middle, last] = ticks;
    expect(middle.position).toBeCloseTo(
      (first.position + last.position) / 2,
      2,
    );
  });

  it("keeps the end ticks inside the track's margins", () => {
    const { ticks } = sliderScale(timelineOn(["1938-01-01", "1946-01-01"]));
    expect(ticks[0].position).toBeGreaterThan(0);
    expect(ticks[1].position).toBeLessThan(1);
  });

  it("shows each tick's date without its day", () => {
    const { ticks } = sliderScale(timelineOn(["1939-08-31"]));
    expect(ticks[0].dateLabel).toBe("Aug 1939");
  });

  it("describes a labelled Breakpoint's tick by its full date followed by its label", () => {
    const { ticks } = sliderScale(
      timelineWith([{ date: "1939-08-31", label: "Eve of war" }]),
    );
    expect(ticks[0].fullLabel).toBe("31 Aug 1939 — Eve of war");
  });

  it("describes an unlabelled Breakpoint's tick by its full date alone", () => {
    const { ticks } = sliderScale(timelineOn(["1943-12-31"]));
    expect(ticks[0].fullLabel).toBe("31 Dec 1943");
  });

  it("alternates neighbouring tick labels between two rows so close dates don't overlap", () => {
    const { ticks } = sliderScale(
      timelineOn(["1939-08-31", "1939-12-31", "1940-12-31"]),
    );
    expect(ticks.map((tick) => tick.row)).toEqual([0, 1, 0]);
  });
});

describe("chosenDay", () => {
  const scale = sliderScale(timelineOn(["1938-01-01", "1946-01-01"]));

  it("holds a value in the leading margin at the first Breakpoint", () => {
    expect(chosenDay(scale, scale.trackMin)).toBe(day("1938-01-01"));
  });

  it("holds a value in the trailing margin at the last Breakpoint", () => {
    expect(chosenDay(scale, scale.trackMax)).toBe(day("1946-01-01"));
  });

  it("leaves a value between the Breakpoints on its own day", () => {
    expect(chosenDay(scale, day("1941-05-15"))).toBe(day("1941-05-15"));
  });
});
