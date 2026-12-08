import { describe, expect, it } from "vitest";
import raw from "../../public/data/wwii-europe.geojson?raw";
import type { TimelineData } from "@/snapshot/snapshotFeature";
import { snapshotOn } from "@/snapshot/snapshotOn";
import { readTimelines, TIMELINES } from "./timelines.ts";

function timelineFile(name: string) {
  return {
    name,
    dataFile: "test.geojson",
    homeView: { center: [0, 0], zoom: 2 },
    breakpoints: [{ date: "1939-08-31" }],
  };
}

describe("readTimelines", () => {
  it("orders Timelines by name rather than by file name", () => {
    const result = readTimelines({
      "./timelines/a.json": timelineFile("Zulu War"),
      "./timelines/b.json": timelineFile("American Civil War"),
    });

    expect(result.ok && result.timelines.map(({ name }) => name)).toEqual([
      "American Civil War",
      "Zulu War",
    ]);
  });

  it("reports a malformed file instead of throwing", () => {
    expect(
      readTimelines({
        "./timelines/good.json": timelineFile("Good"),
        "./timelines/bad.json": { name: "Bad" },
      }),
    ).toEqual({
      ok: false,
      error: expect.stringContaining("./timelines/bad.json") as string,
    });
  });

  it("reports having no Timeline files as an error", () => {
    expect(readTimelines({}).ok).toBe(false);
  });
});

describe("the committed Timeline files", () => {
  it("all read without error", () => {
    expect(TIMELINES).toMatchObject({ ok: true });
  });
});

describe("the WWII Europe Timeline", () => {
  const timeline = TIMELINES.ok
    ? TIMELINES.timelines.find(({ id }) => id === "wwii-europe")
    : undefined;
  const data = JSON.parse(raw) as TimelineData;

  function countriesOn(date: string): string[] {
    return snapshotOn(data, date).features.map(
      ({ properties }) => properties.nameEn,
    );
  }

  it("draws on the WWII Europe data file", () => {
    expect(timeline?.dataFile).toBe("wwii-europe.geojson");
  });

  it("opens centred on Berlin", () => {
    const [longitude, latitude] = timeline?.homeView.center ?? [];
    expect([longitude, latitude]).toEqual([
      expect.closeTo(13.4, 0) as number,
      expect.closeTo(52.5, 0) as number,
    ]);
  });

  it("has a Breakpoint for each turn of the war from Versailles to Potsdam", () => {
    expect(timeline?.breakpoints.map(({ date }) => date)).toEqual([
      "1938-01-01",
      "1939-08-31",
      "1939-12-31",
      "1940-12-31",
      "1941-12-31",
      "1942-12-31",
      "1943-12-31",
      "1944-12-31",
      "1945-05-08",
      "1946-01-01",
    ]);
  });

  it("shows Poland on the eve of war", () => {
    expect(countriesOn("1939-08-31")).toContain("Poland");
  });

  it("shows no Poland once it is partitioned", () => {
    expect(countriesOn("1939-12-31")).not.toContain("Poland");
  });
});
