import { describe, expect, it } from "vitest";
import raw from "../../public/data/wwii-europe.geojson?raw";
import { TIMELINES } from "@/timeline/timelines";
import { SNAPSHOT_FILL_PALETTE } from "./fillPalette.ts";
import type { TimelineData } from "./snapshotFeature.ts";
import { snapshotOn } from "./snapshotOn.ts";

/**
 * Checks the committed WWII Europe data file (ADR 0003) against the Snapshot
 * feature contract the app reads. The file is read as text and parsed here,
 * so a malformed file is tested as it is, not as its type claims it is.
 */

interface FileFeature {
  type?: unknown;
  geometry?: { type?: unknown } | null;
  properties?: Record<string, unknown> | null;
}

const data = JSON.parse(raw) as { type?: unknown; features?: unknown };
const features: FileFeature[] = Array.isArray(data.features)
  ? (data.features as FileFeature[])
  : [];

/**
 * The date forms the Snapshot date filter reads (see isValidOn.ts): a year,
 * a year-month or a full date, optionally negative for BCE.
 */
const OHM_DATE = /^-?\d{1,4}(?:-\d{2}(?:-\d{2})?)?$/;

function describeFeature(feature: FileFeature, index: number): string {
  const id = feature.properties?.id ?? "no id";
  const name = feature.properties?.nameEn ?? "no name";
  return `#${index} ${String(id)} (${String(name)})`;
}

/** Names every feature that fails a check, so a failure points at the culprit. */
function offenders(
  check: (feature: FileFeature) => unknown,
  shown: (feature: FileFeature) => unknown,
): string[] {
  return features.flatMap((feature, index) =>
    check(feature)
      ? []
      : [
          `${describeFeature(feature, index)}: ${JSON.stringify(shown(feature))}`,
        ],
  );
}

function isOhmDate(value: unknown): boolean {
  return typeof value === "string" && OHM_DATE.test(value);
}

describe("the WWII Europe Timeline data file", () => {
  it("is a GeoJSON FeatureCollection", () => {
    expect(data.type).toBe("FeatureCollection");
  });

  // Without this, every per-feature check below would pass on an empty file.
  it("holds at least one feature", () => {
    expect(features.length).toBeGreaterThan(0);
  });

  it("marks every feature as a Country", () => {
    expect(
      offenders(
        (feature) =>
          feature.type === "Feature" && feature.properties?.kind === "country",
        (feature) => feature.properties?.kind,
      ),
    ).toEqual([]);
  });

  it("gives every feature a Polygon or MultiPolygon geometry", () => {
    expect(
      offenders(
        (feature) =>
          feature.geometry?.type === "Polygon" ||
          feature.geometry?.type === "MultiPolygon",
        (feature) => feature.geometry?.type,
      ),
    ).toEqual([]);
  });

  it("dates every feature's start as a year, year-month or full date", () => {
    expect(
      offenders(
        (feature) => isOhmDate(feature.properties?.start),
        (feature) => feature.properties?.start,
      ),
    ).toEqual([]);
  });

  it("dates every feature's end as a year, year-month or full date, or leaves it empty while the Country still exists", () => {
    expect(
      offenders(
        (feature) =>
          feature.properties?.end === "" || isOhmDate(feature.properties?.end),
        (feature) => feature.properties?.end,
      ),
    ).toEqual([]);
  });

  it("gives every feature a fill index that points into the fill palette", () => {
    expect(
      offenders(
        (feature) => {
          const fill = feature.properties?.fill;
          return (
            Number.isInteger(fill) &&
            (fill as number) >= 0 &&
            (fill as number) < SNAPSHOT_FILL_PALETTE.length
          );
        },
        (feature) => feature.properties?.fill,
      ),
    ).toEqual([]);
  });

  it("gives every feature its OpenHistoricalMap id", () => {
    expect(
      offenders(
        (feature) => Number.isInteger(feature.properties?.id),
        (feature) => feature.properties?.id,
      ),
    ).toEqual([]);
  });

  it("gives every feature an English name", () => {
    expect(
      offenders(
        (feature) => {
          const name = feature.properties?.nameEn;
          return typeof name === "string" && name.trim() !== "";
        },
        (feature) => feature.properties?.nameEn,
      ),
    ).toEqual([]);
  });
});

describe("the WWII Europe data at its Timeline's Breakpoints", () => {
  const breakpoints = TIMELINES.ok
    ? (TIMELINES.timelines.find(({ id }) => id === "wwii-europe")
        ?.breakpoints ?? [])
    : [];

  /** The Countries on the Breakpoint with this label; the file passed its checks above. */
  function countriesAt(label: string): string[] {
    const breakpoint = breakpoints.find((entry) => entry.label === label);
    if (!breakpoint) {
      throw new Error(`No WWII Europe Breakpoint labelled "${label}"`);
    }
    return snapshotOn(data as TimelineData, breakpoint.date).features.map(
      ({ properties }) => properties.nameEn,
    );
  }

  it("shows Poland on the eve of war", () => {
    expect(countriesAt("Eve of war")).toContain("Poland");
  });

  it("shows no Poland once it is partitioned", () => {
    expect(countriesAt("Poland partitioned")).not.toContain("Poland");
  });
});
