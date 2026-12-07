/**
 * Builds the WWII Europe data file (ADR 0003): every Country valid at any
 * moment of the Timeline, extracted from OpenHistoricalMap. Writes the
 * unsimplified file to scripts/.cache; `pnpm build-data` then simplifies it
 * into public/data. Run through `pnpm build-data`, not on its own.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import type { Feature, FeatureCollection } from "geojson";
import osmtogeojson from "osmtogeojson";
import { SNAPSHOT_FILL_PALETTE } from "../src/snapshot/fillPalette.ts";
import { type DateRange, isValidDuring } from "../src/snapshot/isValidOn.ts";
import type {
  TimelineData,
  UncolouredFeature,
} from "../src/snapshot/snapshotFeature.ts";
import { assignFillColors } from "./assignFillColors.ts";
import { datesOf, toCountryFeature } from "./toCountryFeature.ts";

const OVERPASS_URL =
  "https://overpass-api.openhistoricalmap.org/api/interpreter";

/** The WWII Europe Timeline: 1 Jan 1938 to 1 Jan 1946, both Breakpoints included. */
const WWII_EUROPE: DateRange = { from: "1938-01-01", to: "1946-01-01" };

/** Europe, North Africa and the Middle East: south, west, north, east. */
const BBOX = "25,-25,72,60";

/**
 * Relations tagged as Countries that are really stray boundary lines, found
 * while prototyping. Kept here rather than fixed upstream (out of scope).
 */
const NOT_COUNTRIES = new Set([2694422, 2694430]);

const OUTPUT = new URL("./.cache/wwii-europe-raw.geojson", import.meta.url);

interface OverpassElement {
  type: string;
  id: number;
  tags?: Record<string, string>;
}

interface OverpassResponse {
  elements: OverpassElement[];
}

async function overpass(query: string): Promise<OverpassResponse> {
  const response = await fetch(OVERPASS_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ data: query }),
  });
  if (!response.ok) {
    const detail = (await response.text()).slice(0, 300);
    throw new Error(`Overpass answered ${response.status}: ${detail}`);
  }
  return (await response.json()) as OverpassResponse;
}

/** Ids of Country relations in the bbox valid at some point in the Timeline. */
async function countryIdsInRange(): Promise<number[]> {
  const { elements } = await overpass(
    `[out:json][timeout:300];rel[boundary=administrative][admin_level=2](${BBOX});out tags;`,
  );
  const ids = elements
    .filter((element) =>
      isValidDuring(datesOf(element.tags ?? {}), WWII_EUROPE),
    )
    .map((element) => element.id)
    .filter((id) => !NOT_COUNTRIES.has(id));
  console.log(
    `${elements.length} Country relations in the area, ${ids.length} valid in the Timeline`,
  );
  return ids;
}

/** osmtogeojson ids look like "relation/123"; tags may be nested or flat. */
function relationOf(feature: Feature) {
  const properties = feature.properties ?? {};
  const id = Number(String(feature.id ?? properties.id).replace(/\D/g, ""));
  const tags = (properties.tags ?? properties) as Record<string, string>;
  return { id, tags, geometry: feature.geometry };
}

async function countries(ids: number[]): Promise<UncolouredFeature[]> {
  console.log(`Fetching borders for ${ids.length} Countries...`);
  const raw = await overpass(
    `[out:json][timeout:900];rel(id:${ids.join(",")});out body;>;out skel qt;`,
  );
  const collection = osmtogeojson(raw) as FeatureCollection;
  const relations = collection.features.filter((feature) =>
    String(feature.id).startsWith("relation/"),
  );
  return relations
    .map((feature) => toCountryFeature(relationOf(feature), WWII_EUROPE))
    .filter((feature): feature is UncolouredFeature => feature !== null);
}

async function main() {
  const features = assignFillColors(
    await countries(await countryIdsInRange()),
    SNAPSHOT_FILL_PALETTE.length,
  );
  const data: TimelineData = { type: "FeatureCollection", features };
  mkdirSync(new URL("./", OUTPUT), { recursive: true });
  writeFileSync(OUTPUT, JSON.stringify(data));
  console.log(`Wrote ${features.length} Countries`);
}

main().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});
