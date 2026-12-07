import {
  featureFilter,
  type LayerSpecification,
  type StyleSpecification,
} from "@maplibre/maplibre-gl-style-spec";
import { describe, expect, it } from "vitest";
import { COUNTRY_BORDER_COLOR, muteModernMap } from "./muteModernMap";

function styleWith(layers: LayerSpecification[]): StyleSpecification {
  return {
    version: 8,
    sources: { openmaptiles: { type: "vector", url: "https://example.test" } },
    layers,
  };
}

function vectorLayer(
  id: string,
  sourceLayer: string,
  extra: Partial<LayerSpecification> = {},
): LayerSpecification {
  return {
    id,
    type: "line",
    source: "openmaptiles",
    "source-layer": sourceLayer,
    ...extra,
  } as LayerSpecification;
}

function drawsFeature(
  layer: LayerSpecification,
  properties: Record<string, string | number>,
): boolean {
  const filter = "filter" in layer ? layer.filter : undefined;
  return featureFilter(filter, layer.id).filter(
    { zoom: 5 },
    { type: "LineString", properties },
  );
}

function ids(style: StyleSpecification): string[] {
  return style.layers.map((layer) => layer.id);
}

describe("muteModernMap", () => {
  it("removes layers drawn from street-level source layers", () => {
    const style = styleWith([
      vectorLayer("road", "transportation"),
      vectorLayer("road-label", "transportation_name"),
      vectorLayer("house", "building"),
      vectorLayer("shop", "poi"),
      vectorLayer("number", "housenumber"),
      vectorLayer("runway", "aeroway"),
      vectorLayer("airport", "aerodrome_label"),
    ]);

    expect(ids(muteModernMap(style))).toEqual([]);
  });

  it("removes park fills", () => {
    const style = styleWith([vectorLayer("park", "park")]);

    expect(ids(muteModernMap(style))).toEqual([]);
  });

  it("removes land use fills", () => {
    const style = styleWith([vectorLayer("residential", "landuse")]);

    expect(ids(muteModernMap(style))).toEqual([]);
  });

  it("hides province labels on place layers", () => {
    const style = styleWith([vectorLayer("labels", "place")]);

    const [layer] = muteModernMap(style).layers;

    expect(drawsFeature(layer, { class: "state" })).toBe(false);
    expect(drawsFeature(layer, { class: "province" })).toBe(false);
  });

  it("hides labels for places smaller than a village", () => {
    const style = styleWith([vectorLayer("labels", "place")]);

    const [layer] = muteModernMap(style).layers;

    for (const placeClass of [
      "suburb",
      "quarter",
      "neighbourhood",
      "hamlet",
      "isolated_dwelling",
    ]) {
      expect(drawsFeature(layer, { class: placeClass })).toBe(false);
    }
  });

  it("keeps village labels on place layers", () => {
    const style = styleWith([vectorLayer("labels", "place")]);

    const [layer] = muteModernMap(style).layers;

    expect(drawsFeature(layer, { class: "village" })).toBe(true);
  });

  it("keeps city labels on place layers", () => {
    const style = styleWith([vectorLayer("labels", "place")]);

    const [layer] = muteModernMap(style).layers;

    expect(drawsFeature(layer, { class: "city" })).toBe(true);
  });

  it("keeps country labels on place layers", () => {
    const style = styleWith([vectorLayer("labels", "place")]);

    const [layer] = muteModernMap(style).layers;

    expect(drawsFeature(layer, { class: "country" })).toBe(true);
  });

  it("keeps a basemap filter that hides every feature", () => {
    const style = styleWith([
      vectorLayer("hidden", "place", { filter: false }),
    ]);

    const [layer] = muteModernMap(style).layers;

    expect(drawsFeature(layer, { class: "city" })).toBe(false);
  });

  it("keeps the basemap's own filter on place layers", () => {
    const style = styleWith([
      vectorLayer("capitals", "place", {
        filter: ["==", ["get", "capital"], 2],
      }),
    ]);

    const [layer] = muteModernMap(style).layers;

    expect(drawsFeature(layer, { class: "city", capital: 3 })).toBe(false);
  });

  it("keeps a legacy-syntax basemap filter working alongside the province rule", () => {
    const style = styleWith([
      vectorLayer("capitals", "place", { filter: ["==", "capital", 2] }),
    ]);

    const [layer] = muteModernMap(style).layers;

    expect(drawsFeature(layer, { class: "city", capital: 2 })).toBe(true);
  });

  it("hides province borders", () => {
    const style = styleWith([vectorLayer("borders", "boundary")]);

    const [layer] = muteModernMap(style).layers;

    expect(drawsFeature(layer, { admin_level: 4 })).toBe(false);
  });

  it("draws country borders", () => {
    const style = styleWith([vectorLayer("borders", "boundary")]);

    const [layer] = muteModernMap(style).layers;

    expect(drawsFeature(layer, { admin_level: 2 })).toBe(true);
  });

  it("colours border lines in the Modern Map border colour", () => {
    const style = styleWith([
      vectorLayer("borders", "boundary", {
        paint: { "line-color": "hsl(0,0%,70%)", "line-width": 1 },
      } as Partial<LayerSpecification>),
    ]);

    const [layer] = muteModernMap(style).layers;

    expect(layer.paint).toEqual({
      "line-color": COUNTRY_BORDER_COLOR,
      "line-width": 1,
    });
  });

  it("leaves the input style unchanged", () => {
    const style = styleWith([
      vectorLayer("road", "transportation"),
      vectorLayer("borders", "boundary"),
    ]);
    const before = structuredClone(style);

    muteModernMap(style);

    expect(style).toEqual(before);
  });

  it("keeps water layers", () => {
    const style = styleWith([
      vectorLayer("lake", "water"),
      vectorLayer("river", "waterway"),
      vectorLayer("river-label", "water_name"),
    ]);

    expect(ids(muteModernMap(style))).toEqual(["lake", "river", "river-label"]);
  });

  it("keeps place label layers", () => {
    const style = styleWith([vectorLayer("city", "place")]);

    expect(ids(muteModernMap(style))).toEqual(["city"]);
  });
});
