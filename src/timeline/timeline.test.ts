import { describe, expect, it } from "vitest";
import { parseTimeline, TimelineFileError } from "./timeline.ts";

const FILE = "./timelines/test-timeline.json";

/** A well-formed Timeline file, with any top-level field swapped out. */
function timelineFile(overrides: Record<string, unknown> = {}) {
  return {
    name: "Test Timeline",
    dataFile: "test.geojson",
    homeView: { center: [13.4, 52.52], zoom: 4 },
    breakpoints: [
      { date: "1939-08-31", label: "Eve of war" },
      { date: "1943-12-31" },
    ],
    ...overrides,
  };
}

function parseError(json: unknown): string {
  try {
    parseTimeline(FILE, json);
  } catch (error) {
    if (error instanceof TimelineFileError) {
      return error.message;
    }
    throw error;
  }
  throw new Error("Expected the Timeline file to be rejected");
}

describe("parseTimeline", () => {
  it("reads a well-formed file into a Timeline whose id is the file name", () => {
    expect(parseTimeline(FILE, timelineFile())).toEqual({
      id: "test-timeline",
      name: "Test Timeline",
      dataFile: "test.geojson",
      homeView: { center: [13.4, 52.52], zoom: 4 },
      breakpoints: [
        { date: "1939-08-31", label: "Eve of war" },
        { date: "1943-12-31" },
      ],
    });
  });

  it("names the file in the error it throws", () => {
    expect(parseError(timelineFile({ name: "" }))).toContain(FILE);
  });

  it("rejects a file that does not hold a JSON object", () => {
    expect(parseError([])).toMatch(/must hold a JSON object/);
  });

  it("rejects a Timeline without a name", () => {
    expect(parseError(timelineFile({ name: undefined }))).toMatch(
      /name must be text, got nothing/,
    );
  });

  it("rejects a data file that is not GeoJSON", () => {
    expect(parseError(timelineFile({ dataFile: "data.csv" }))).toMatch(
      /dataFile must name a \.geojson file, got "data.csv"/,
    );
  });

  it("rejects a home view centre that is off the globe", () => {
    expect(
      parseError(
        timelineFile({ homeView: { center: [52.52, 113.4], zoom: 4 } }),
      ),
    ).toMatch(/homeView.center must be \[longitude, latitude\]/);
  });

  it("rejects a home view zoom beyond what the map can show", () => {
    expect(
      parseError(
        timelineFile({ homeView: { center: [13.4, 52.52], zoom: 30 } }),
      ),
    ).toMatch(/homeView.zoom must be a number from 0 to 22, got 30/);
  });

  it("rejects a Timeline with no Breakpoints", () => {
    expect(parseError(timelineFile({ breakpoints: [] }))).toMatch(
      /breakpoints must be a non-empty list/,
    );
  });

  it("rejects a Breakpoint date written for reading instead of as YYYY-MM-DD", () => {
    expect(
      parseError(timelineFile({ breakpoints: [{ date: "31 Aug 1939" }] })),
    ).toMatch(
      /breakpoints\[0\].date must be a YYYY-MM-DD date, got "31 Aug 1939"/,
    );
  });

  it("rejects a Breakpoint on a day the calendar does not have", () => {
    expect(
      parseError(timelineFile({ breakpoints: [{ date: "1939-02-30" }] })),
    ).toMatch(/breakpoints\[0\].date must be a YYYY-MM-DD date/);
  });

  it("rejects Breakpoints listed out of date order", () => {
    expect(
      parseError(
        timelineFile({
          breakpoints: [{ date: "1940-12-31" }, { date: "1939-12-31" }],
        }),
      ),
    ).toMatch(/breakpoints\[1\].date 1939-12-31 must come after 1940-12-31/);
  });

  it("rejects the same Breakpoint date listed twice", () => {
    expect(
      parseError(
        timelineFile({
          breakpoints: [{ date: "1939-12-31" }, { date: "1939-12-31" }],
        }),
      ),
    ).toMatch(/must come after/);
  });

  it("rejects a blank Breakpoint label", () => {
    expect(
      parseError(
        timelineFile({ breakpoints: [{ date: "1939-12-31", label: " " }] }),
      ),
    ).toMatch(/breakpoints\[0\].label must be text, or left out/);
  });
});
