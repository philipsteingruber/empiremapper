import { type DateRange, isValidDuring } from "../src/snapshot/isValidOn.ts";
import type { PlaceFeature } from "../src/snapshot/snapshotFeature.ts";
import { readableName } from "./placeName.ts";
import { datesOf } from "./toCountryFeature.ts";

/** An OpenHistoricalMap place node: one version of a place. */
export interface OhmNode {
  id: number;
  lat: number;
  lon: number;
  tags: Record<string, string>;
}

/**
 * How far apart, in degrees, two versions can sit and still be one place.
 * OHM mappers usually copy a city's node for each version, so versions share
 * exact coordinates; this allows for the odd one nudged a few hundred metres.
 */
const SAME_PLACE_DEGREES = 0.005;

/**
 * Groups versions of the same place by location: each node joins every other
 * node within SAME_PLACE_DEGREES of it, through a grid of that cell size.
 */
function groupByLocation(nodes: OhmNode[]): OhmNode[][] {
  const parent = nodes.map((_, index) => index);
  function root(index: number): number {
    while (parent[index] !== index) {
      parent[index] = parent[parent[index]];
      index = parent[index];
    }
    return index;
  }

  const cellOf = (value: number) => Math.floor(value / SAME_PLACE_DEGREES);
  const grid = new Map<string, number[]>();
  nodes.forEach((node, index) => {
    const key = `${cellOf(node.lat)},${cellOf(node.lon)}`;
    grid.set(key, [...(grid.get(key) ?? []), index]);
  });

  nodes.forEach((node, index) => {
    const row = cellOf(node.lat);
    const column = cellOf(node.lon);
    for (let dRow = -1; dRow <= 1; dRow++) {
      for (let dColumn = -1; dColumn <= 1; dColumn++) {
        for (const other of grid.get(`${row + dRow},${column + dColumn}`) ??
          []) {
          const near =
            Math.abs(nodes[other].lat - node.lat) <= SAME_PLACE_DEGREES &&
            Math.abs(nodes[other].lon - node.lon) <= SAME_PLACE_DEGREES;
          if (near) {
            parent[root(other)] = root(index);
          }
        }
      }
    }
  });

  const groups = new Map<number, OhmNode[]>();
  nodes.forEach((node, index) => {
    const key = root(index);
    groups.set(key, [...(groups.get(key) ?? []), node]);
  });
  return [...groups.values()];
}

/**
 * The tags a version's Alternate Names come from, in the order listed. The
 * native name counts too, for when the label romanises it.
 */
const ALTERNATE_NAME_TAGS = [
  "name",
  "name:de",
  "name:en",
  "alt_name",
  "old_name",
];

/**
 * A version's own Alternate Names. OSM lists several values with ";", and
 * bilingual names ("Lwów / Львів") join two names with a spaced slash.
 */
function ownAlternateNames(node: OhmNode): string[] {
  return ALTERNATE_NAME_TAGS.flatMap((tag) =>
    (node.tags[tag] ?? "").split(/;| \/ /),
  )
    .map((name) => name.trim())
    .filter((name) => name !== "");
}

/**
 * A version's names: its Historical Name, its own Alternate Names, and the
 * names of the place's other versions, each name listed once only.
 */
function namesOf(node: OhmNode, versions: OhmNode[], modernName: string) {
  const historicalName = readableName(node.tags);
  const shown = new Set([historicalName, modernName]);
  const alternateNames = [...new Set(ownAlternateNames(node))].filter(
    (name) => !shown.has(name),
  );
  const known = new Set([...shown, ...alternateNames]);
  const otherPeriodNames = [
    ...new Set(
      versions
        .filter((version) => version !== node)
        .flatMap((version) => [
          readableName(version.tags),
          ...ownAlternateNames(version),
        ]),
    ),
  ].filter((name) => !known.has(name));
  return { historicalName, alternateNames, otherPeriodNames };
}

/**
 * A version's population tag as a number, or 0 if it has none. Mappers write
 * thousands separators as spaces, commas or dots, so only digits count.
 */
function ohmPopulation(node: OhmNode): number {
  const digits = (node.tags.population ?? "").replace(/\D/g, "");
  return digits === "" ? 0 : Number(digits);
}

/** OSM tags a Country's capital `capital=yes`, or by its admin level, 2. */
function isCountryCapital(node: OhmNode): boolean {
  return node.tags.capital === "yes" || node.tags.capital === "2";
}

/** The version that still exists today: no end date, latest start. */
function presentDay(versions: OhmNode[]): OhmNode | undefined {
  return versions
    .filter((node) => (node.tags.end_date ?? "").trim() === "")
    .sort((a, b) =>
      (b.tags.start_date ?? "").localeCompare(a.tags.start_date ?? ""),
    )[0];
}

/**
 * Turns OHM place nodes into the place features of a Timeline's data file:
 * one feature per city version valid in the Timeline. Nodes outside it, and
 * towns, still count as versions of their place. `populations` maps Wikidata
 * ids to inhabitants, for versions whose population OHM doesn't tag.
 */
export function toPlaceFeatures(
  nodes: OhmNode[],
  range: DateRange,
  populations: Map<string, number>,
): PlaceFeature[] {
  return groupByLocation(nodes).flatMap((versions) => {
    const today = presentDay(versions);
    const modernName = today ? readableName(today.tags) : "";
    // The oldest node id: stable for as long as OHM keeps that node.
    const placeId = Math.min(...versions.map((node) => node.id));
    // Versions rarely all carry the Wikidata id, but it names the same place.
    const wikidataPopulation =
      versions
        .map((node) => populations.get(node.tags.wikidata ?? "") ?? 0)
        .find((population) => population > 0) ?? 0;
    return versions
      .filter(
        (node) =>
          node.tags.place === "city" &&
          readableName(node.tags).trim() !== "" &&
          isValidDuring(datesOf(node.tags), range),
      )
      .map((node): PlaceFeature => ({
        type: "Feature",
        geometry: { type: "Point", coordinates: [node.lon, node.lat] },
        properties: {
          id: node.id,
          kind: "place",
          ...datesOf(node.tags),
          placeId,
          ...namesOf(node, versions, modernName),
          modernName,
          population: ohmPopulation(node) || wikidataPopulation,
          capital: isCountryCapital(node),
        },
      }));
  });
}
