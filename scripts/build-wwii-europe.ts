/**
 * Builds the WWII Europe data file (ADR 0003): every Country, Dependency, Region and city valid
 * at any moment of the Timeline, extracted from OpenHistoricalMap. Writes the
 * unsimplified file to scripts/.cache; `pnpm build-data` then simplifies it
 * into public/data. Run through `pnpm build-data`, not on its own.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import type { Feature, FeatureCollection } from "geojson";
import osmtogeojson from "osmtogeojson";
import { SNAPSHOT_FILL_PALETTE } from "../src/snapshot/fillPalette.ts";
import { type DateRange, isValidDuring } from "../src/snapshot/isValidOn.ts";
import type {
  PlaceFeature,
  RegionFeature,
  TimelineData,
  UncolouredFeature,
} from "../src/snapshot/snapshotFeature.ts";
import { assignFillColors } from "./assignFillColors.ts";
import { englishWikipediaTitle } from "./englishWikipediaTitle.ts";
import { datesOf } from "./ohmRelation.ts";
import { toCountryFeature } from "./toCountryFeature.ts";
import { controllingCountry } from "./controllingCountry.ts";
import {
  LISTED_CONTROLLERS,
  LISTED_DEPENDENCIES,
  NOT_DEPENDENCIES,
} from "./dependencies.ts";
import { type OhmNode, toPlaceFeatures } from "./toPlaceFeatures.ts";
import { REGIONS } from "./regions.ts";
import { toRegionFeature } from "./toRegionFeature.ts";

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

const WIKIDATA_API_URL = "https://www.wikidata.org/w/api.php";

/** Wikidata answers at most 50 ids per wbgetentities request. */
const WIKIDATA_BATCH_SIZE = 50;

/** Wikimedia asks automated clients to identify themselves. */
const USER_AGENT = "empiremapper-build/0.1 (static map data build)";

const OUTPUT = new URL("./.cache/wwii-europe-raw.geojson", import.meta.url);

interface OverpassElement {
  type: string;
  id: number;
  lat?: number;
  lon?: number;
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
  const body = await response.text();
  // A busy server answers some failures with an XML error page and status 200.
  if (!response.ok || !body.trimStart().startsWith("{")) {
    throw new Error(
      `Overpass answered ${response.status}: ${body.slice(0, 600)}`,
    );
  }
  return JSON.parse(body) as OverpassResponse;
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

/** The relations with these ids, with their geometry assembled. */
async function relations(ids: number[]) {
  const raw = await overpass(
    `[out:json][timeout:900];rel(id:${ids.join(",")});out body;>;out skel qt;`,
  );
  const collection = osmtogeojson(raw) as FeatureCollection;
  return collection.features
    .filter((feature) => String(feature.id).startsWith("relation/"))
    .map(relationOf);
}

/**
 * Ids of Dependency relations valid at some point in the Timeline: those OHM
 * tags as protectorates, colonies or mandates in the bbox, and the hand-kept
 * list of untagged ones. Other admin_level 3 relations are subdivisions.
 */
async function dependencyIdsInRange(): Promise<number[]> {
  const { elements } = await overpass(
    `[out:json][timeout:300];rel[boundary=administrative][admin_level=3][border_type~"^(protectorate|colony|mandate)$"](${BBOX});out tags;`,
  );
  const tagged = elements
    .filter((element) =>
      isValidDuring(datesOf(element.tags ?? {}), WWII_EUROPE),
    )
    .map((element) => element.id)
    .filter((id) => !NOT_DEPENDENCIES.has(id));
  console.log(
    `${tagged.length} tagged Dependencies valid in the Timeline, ${LISTED_DEPENDENCIES.size} listed`,
  );
  return [...new Set([...tagged, ...LISTED_DEPENDENCIES])];
}

/**
 * Countries and Dependencies, each Dependency recording the Country that
 * contains it. Dependencies come last, so they are drawn on top.
 */
async function countries(ids: number[]): Promise<UncolouredFeature[]> {
  console.log(
    `Fetching borders for ${ids.length} Countries and Dependencies...`,
  );
  const features = (await relations(ids))
    .map((relation) =>
      toCountryFeature(relation, WWII_EUROPE, LISTED_DEPENDENCIES),
    )
    .filter((feature): feature is UncolouredFeature => feature !== null);
  const independent = features.filter(
    ({ properties }) => !properties.dependency,
  );
  const dependencies = features
    .filter(({ properties }) => properties.dependency)
    .map((feature) => ({
      ...feature,
      properties: {
        ...feature.properties,
        controlledBy:
          LISTED_CONTROLLERS.get(feature.properties.id) ??
          controllingCountry(feature, independent),
      },
    }));
  for (const { properties } of dependencies) {
    console.log(
      `  ${properties.nameEn}: controlled by ${properties.controlledBy || "no Country found"}`,
    );
  }
  return [...independent, ...dependencies];
}

/** The Regions on the hand-kept list that exist during the Timeline. */
async function regions(): Promise<RegionFeature[]> {
  console.log(`Fetching borders for ${REGIONS.length} Region relations...`);
  const fetched = new Map(
    (await relations(REGIONS.map(({ id }) => id))).map((relation) => [
      relation.id,
      relation,
    ]),
  );
  return REGIONS.flatMap((entry) => {
    const relation = fetched.get(entry.id);
    if (!relation) {
      throw new Error(`Region relation ${entry.id} is not in OHM`);
    }
    // A listed Region that cannot be drawn is a broken list entry or broken
    // OHM data; dropping it silently would hide that.
    const feature = toRegionFeature(relation, entry, WWII_EUROPE);
    if (!feature) {
      throw new Error(
        `Region relation ${entry.id} is outside the Timeline or has no area`,
      );
    }
    return [feature];
  });
}

/** Retries a rate-limited Wikidata request at most this many times. */
const WIKIDATA_RETRIES = 5;

/** How long to wait after a 429 that names no Retry-After, in seconds. */
const DEFAULT_RETRY_AFTER_SECONDS = 10;

/**
 * One Wikidata API request. Wikidata rate-limits bursts with 429, so the
 * build waits as long as it is told to and tries again.
 */
async function wikidata<T>(params: URLSearchParams): Promise<T> {
  for (let attempt = 0; ; attempt++) {
    const response = await fetch(`${WIKIDATA_API_URL}?${params}`, {
      headers: { "User-Agent": USER_AGENT },
    });
    if (response.ok) {
      return (await response.json()) as T;
    }
    if (response.status !== 429 || attempt === WIKIDATA_RETRIES) {
      throw new Error(`Wikidata answered ${response.status}`);
    }
    const seconds =
      Number(response.headers.get("Retry-After")) ||
      DEFAULT_RETRY_AFTER_SECONDS;
    console.log(`Wikidata is rate-limiting; retrying in ${seconds}s...`);
    await new Promise((resolve) => setTimeout(resolve, seconds * 1000));
  }
}

interface WikidataEntities {
  entities: Record<string, { sitelinks?: { enwiki?: { title: string } } }>;
}

/** English Wikipedia titles by Wikidata id, for the ids that have one. */
async function enwikiSitelinks(ids: string[]): Promise<Map<string, string>> {
  const titles = new Map<string, string>();
  for (let i = 0; i < ids.length; i += WIKIDATA_BATCH_SIZE) {
    const batch = ids.slice(i, i + WIKIDATA_BATCH_SIZE);
    const params = new URLSearchParams({
      action: "wbgetentities",
      ids: batch.join("|"),
      props: "sitelinks",
      sitefilter: "enwiki",
      format: "json",
    });
    const { entities } = await wikidata<WikidataEntities>(params);
    for (const [id, entity] of Object.entries(entities)) {
      const title = entity.sitelinks?.enwiki?.title;
      if (title) {
        titles.set(id, title);
      }
    }
  }
  return titles;
}

/**
 * Replaces each feature's raw OHM wikipedia tag, often in the Country's own
 * language, with its English Wikipedia title, so the card makes one request.
 */
async function withEnglishTitles(
  features: UncolouredFeature[],
): Promise<UncolouredFeature[]> {
  const ids = [
    ...new Set(features.map((feature) => feature.properties.wikidata)),
  ].filter((id) => /^Q\d+$/.test(id));
  console.log(
    `Looking up English Wikipedia titles for ${ids.length} Wikidata ids...`,
  );
  const sitelinks = await enwikiSitelinks(ids);
  return features.map((feature) => ({
    ...feature,
    properties: {
      ...feature.properties,
      wikipedia: englishWikipediaTitle(feature.properties, sitelinks),
    },
  }));
}

/**
 * Every city and town node in the area, from any period. Towns are never
 * drawn, but a city's older versions are often towns that lend it names.
 */
async function placeNodes(): Promise<OhmNode[]> {
  const { elements } = await overpass(
    `[out:json][timeout:300];node[place~"^(city|town)$"](${BBOX});out;`,
  );
  return elements.flatMap((element) =>
    element.lat === undefined || element.lon === undefined
      ? []
      : [
          {
            id: element.id,
            lat: element.lat,
            lon: element.lon,
            tags: element.tags ?? {},
          },
        ],
  );
}

interface WikidataClaim {
  rank: "preferred" | "normal" | "deprecated";
  mainsnak: { datavalue?: { value: { amount?: string } } };
}

interface WikidataClaims {
  entities: Record<string, { claims?: { P1082?: WikidataClaim[] } }>;
}

/** Wikidata's population claim: the preferred one, else the last listed. */
function populationClaim(claims: WikidataClaim[]): number {
  const usable = claims.filter((claim) => claim.rank !== "deprecated");
  const claim =
    usable.find((candidate) => candidate.rank === "preferred") ?? usable.at(-1);
  const amount = Number(claim?.mainsnak.datavalue?.value.amount ?? "0");
  return Number.isFinite(amount) ? Math.round(amount) : 0;
}

/** Populations by Wikidata id, for the ids Wikidata has one for. */
async function wikidataPopulations(
  ids: string[],
): Promise<Map<string, number>> {
  const populations = new Map<string, number>();
  for (let i = 0; i < ids.length; i += WIKIDATA_BATCH_SIZE) {
    const batch = ids.slice(i, i + WIKIDATA_BATCH_SIZE);
    const params = new URLSearchParams({
      action: "wbgetentities",
      ids: batch.join("|"),
      props: "claims",
      format: "json",
    });
    const { entities } = await wikidata<WikidataClaims>(params);
    for (const [id, entity] of Object.entries(entities)) {
      const population = populationClaim(entity.claims?.P1082 ?? []);
      if (population > 0) {
        populations.set(id, population);
      }
    }
  }
  return populations;
}

async function places(): Promise<PlaceFeature[]> {
  const nodes = await placeNodes();
  const ids = [
    ...new Set(
      nodes
        .filter((node) => node.tags.place === "city")
        .map((node) => node.tags.wikidata ?? ""),
    ),
  ].filter((id) => /^Q\d+$/.test(id));
  console.log(
    `${nodes.length} place nodes in the area; looking up populations for ${ids.length} Wikidata ids...`,
  );
  return toPlaceFeatures(nodes, WWII_EUROPE, await wikidataPopulations(ids));
}

async function main() {
  const countryFeatures = assignFillColors(
    await withEnglishTitles(
      await countries([
        ...(await countryIdsInRange()),
        ...(await dependencyIdsInRange()),
      ]),
    ),
    SNAPSHOT_FILL_PALETTE.length,
  );
  const regionFeatures = await regions();
  const placeFeatures = await places();
  const data: TimelineData = {
    type: "FeatureCollection",
    features: [...countryFeatures, ...regionFeatures, ...placeFeatures],
  };
  mkdirSync(new URL("./", OUTPUT), { recursive: true });
  writeFileSync(OUTPUT, JSON.stringify(data));
  console.log(
    `Wrote ${countryFeatures.length} Countries, ${regionFeatures.length} Regions and ${placeFeatures.length} places`,
  );
}

main().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});
