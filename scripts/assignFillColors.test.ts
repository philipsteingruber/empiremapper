import { describe, expect, it } from "vitest";
import type { UncolouredFeature } from "../src/snapshot/snapshotFeature.ts";
import { assignFillColors } from "./assignFillColors.ts";

/** A one-degree square whose south-west corner is at (west, south). */
function square(
  id: number,
  west: number,
  south: number,
  start = "1918",
  end = "",
): UncolouredFeature {
  return {
    type: "Feature",
    geometry: {
      type: "Polygon",
      coordinates: [
        [
          [west, south],
          [west + 1, south],
          [west + 1, south + 1],
          [west, south + 1],
          [west, south],
        ],
      ],
    },
    properties: {
      id,
      kind: "country",
      start,
      end,
      nameEn: `Country ${id}`,
      nameNative: `Country ${id}`,
      wikidata: "",
      wikipedia: "",
      dependency: false,
    },
  };
}

function fillOf(features: ReturnType<typeof assignFillColors>, id: number) {
  return features.find((feature) => feature.properties.id === id)?.properties
    .fill;
}

describe("assignFillColors", () => {
  it("gives a Dependency another colour than its controller even where their borders never meet", () => {
    const reich = square(1, 10, 50);
    // Offset so that no vertex is shared, as with an enclave.
    const enclave = square(2, 10.5, 50.5);
    const protectorate: UncolouredFeature = {
      ...enclave,
      properties: {
        ...enclave.properties,
        dependency: true,
        controlledBy: reich.properties.nameEn,
      },
    };
    const coloured = assignFillColors([reich, protectorate], 8);
    expect(fillOf(coloured, 2)).not.toBe(fillOf(coloured, 1));
  });

  it("gives touching Countries that exist at the same time different colours", () => {
    const coloured = assignFillColors(
      [square(1, 18, 54), square(2, 19, 54)],
      8,
    );
    expect(fillOf(coloured, 1)).not.toBe(fillOf(coloured, 2));
  });

  it("lets touching Countries that never exist at the same time share a colour", () => {
    const czechoslovakia = square(1, 18, 54, "1918-10-28", "1939-03-14");
    const neighbour = square(2, 19, 54, "1918-10-28", "1939-03-14");
    const slovakia = square(3, 18, 54, "1939-03-14", "1945-04-04");
    const coloured = assignFillColors([czechoslovakia, neighbour, slovakia], 8);
    // Slovakia touches both, but both end the day it begins.
    expect(fillOf(coloured, 3)).toBe(fillOf(coloured, 1));
  });
});
