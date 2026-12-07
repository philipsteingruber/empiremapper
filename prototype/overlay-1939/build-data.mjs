// PROTOTYPE — throwaway. Extracts the 31 Aug 1939 Snapshot from OpenHistoricalMap
// into static GeoJSON for the overlay prototype. Run: pnpm build-data
import { writeFileSync, mkdirSync } from "node:fs";
import osmtogeojson from "osmtogeojson";

const OVERPASS = "https://overpass-api.openhistoricalmap.org/api/interpreter";
const TARGET = "1939-08-31";
const TODAY = new Date().toISOString().slice(0, 10);
// Europe, North Africa, Middle East (south, west, north, east)
const BBOX = "25,-25,72,60";
// Junk features tagged admin_level 2 that are really boundary lines, not countries
const SKIP_IDS = [2694422, 2694430];
const REGION_IDS = [2741460, 2856864]; // Pomeranian Voivodeship (≈ Polish Corridor), Reichsgau Sudetenland

async function overpass(query) {
  const res = await fetch(OVERPASS, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: "data=" + encodeURIComponent(query),
  });
  if (!res.ok) throw new Error(`Overpass ${res.status}: ${(await res.text()).slice(0, 300)}`);
  return res.json();
}

// OHM dates: earliest possible day for both ends; end_date is exclusive.
function toKey(s) {
  if (!s) return null;
  const m = s.trim().match(/^(-?)(\d{1,4})(?:-(\d{2}))?(?:-(\d{2}))?/);
  if (!m) return NaN;
  const y = parseInt(m[2], 10) * (m[1] ? -1 : 1);
  return y * 10000 + (m[3] ? +m[3] : 1) * 100 + (m[4] ? +m[4] : 1);
}
const key = (d) => toKey(d);
function currentAt(tags, date) {
  const s = toKey(tags.start_date);
  const e = toKey(tags.end_date);
  if (s === null || Number.isNaN(s) || Number.isNaN(e)) return false; // undated → skip
  return s <= key(date) && (e === null || e > key(date));
}

function polygonsOnly(fc) {
  fc.features = fc.features.filter((f) => /Polygon/.test(f.geometry?.type));
  return fc;
}

async function boundaries() {
  console.log("Fetching admin_level 2/3 relation tags in bbox…");
  const tagData = await overpass(
    `[out:json][timeout:300];rel[boundary=administrative][admin_level~"^(2|3)$"](${BBOX});out tags;`,
  );
  const current = tagData.elements.filter((e) => currentAt(e.tags || {}, TARGET));
  console.log(`  ${tagData.elements.length} relations, ${current.length} current on ${TARGET}`);
  const ids = current.map((e) => e.id).filter((id) => !SKIP_IDS.includes(id));
  return fetchGeometry([...ids, ...REGION_IDS]);
}

async function fetchGeometry(ids) {
  console.log(`Fetching geometry for ${ids.length} relations…`);
  const raw = await overpass(`[out:json][timeout:600];rel(id:${ids.join(",")});out body;>;out skel qt;`);
  const fc = polygonsOnly(osmtogeojson(raw));
  for (const f of fc.features) {
    const t = f.properties.tags || f.properties;
    const relId = Number(String(f.properties.id ?? f.id).replace(/\D/g, ""));
    f.properties = {
      id: relId,
      kind: classify(relId, t),
      dependent: t.admin_level === "3" ? 1 : 0,
      border_type: t.border_type || "",
      name_en: t["name:en"] || t.name,
      name_native: t.name,
      start: t.start_date || "",
      end: t.end_date || "",
      wikidata: t.wikidata || "",
      wikipedia: t.wikipedia || "",
    };
  }
  fc.features = fc.features.filter((f) => f.properties.kind !== "subdivision");
  // Controlling Country of a dependency: the level-2 Country containing a point inside it
  const tops = fc.features.filter((f) => f.properties.kind === "country" && !f.properties.dependent);
  for (const f of fc.features.filter((f) => f.properties.dependent)) {
    const pt = interiorPoint(f.geometry);
    const parent = tops.find((p) => containsPoint(p.geometry, pt));
    f.properties.controlled_by = parent?.properties.name_en || "";
  }
  return fc;
}

// OHM admin_level 3 mixes dependencies (the Protectorate) with internal subdivisions
// (Prussia, Ostmark, the Soviet republics). border_type separates most; the rest are listed by hand.
const DEPENDENCY_BORDER_TYPES = ["protectorate", "colony", "mandate", "dependency", "occupied_territory"];
const EXTRA_DEPENDENCY_IDS = [
  2860422, // Spanish protectorate in Morocco (untagged)
  2860428, // Saguia el-Hamra (Spanish colony, untagged)
  2860429, // Colony of the Rio de Oro (untagged)
  2964463, // Territory of Ifni (untagged)
];
function classify(id, t) {
  if (REGION_IDS.includes(id)) return "region";
  if (t.admin_level === "2") return "country";
  if (DEPENDENCY_BORDER_TYPES.includes(t.border_type) || EXTRA_DEPENDENCY_IDS.includes(id)) return "country";
  return "subdivision";
}

function rings(geom) {
  return geom.type === "Polygon" ? [geom.coordinates] : geom.coordinates;
}
function inRing(ring, [x, y]) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i], [xj, yj] = ring[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}
function containsPoint(geom, pt) {
  return rings(geom).some((poly) => inRing(poly[0], pt) && !poly.slice(1).some((hole) => inRing(hole, pt)));
}
// A vertex-midpoint scan: first midpoint between two outer-ring vertices that falls inside the polygon
function interiorPoint(geom) {
  const outer = rings(geom).sort((a, b) => b[0].length - a[0].length)[0][0];
  const xs = outer.map((c) => c[0]), ys = outer.map((c) => c[1]);
  const centre = [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2];
  if (containsPoint(geom, centre)) return centre;
  for (let i = 0; i < outer.length; i += Math.max(1, Math.floor(outer.length / 50))) {
    const p = [(outer[i][0] + centre[0]) / 2, (outer[i][1] + centre[1]) / 2];
    if (containsPoint(geom, p)) return p;
  }
  return outer[0];
}

async function cities() {
  console.log("Fetching place=city nodes in bbox…");
  const raw = await overpass(`[out:json][timeout:300];node[place=city](${BBOX});out body;`);
  const nodes = raw.elements.filter((n) => n.tags?.name);
  const then = nodes.filter((n) => currentAt(n.tags, TARGET));
  const now = nodes.filter((n) => {
    const e = toKey(n.tags.end_date);
    const s = toKey(n.tags.start_date);
    return !Number.isNaN(e) && !Number.isNaN(s) && (e === null || e > key(TODAY));
  });
  const km = (a, b) => {
    const dx = (a.lon - b.lon) * Math.cos(((a.lat + b.lat) / 2) * (Math.PI / 180));
    return Math.hypot(dx, a.lat - b.lat) * 111;
  };
  const features = then.map((n) => {
    let best = null;
    for (const m of now) {
      const d = km(n, m);
      if (d < 10 && (!best || d < best.d)) best = { d, m };
    }
    const modern = best?.m.tags.name || "";
    return {
      type: "Feature",
      geometry: { type: "Point", coordinates: [n.lon, n.lat] },
      properties: {
        historical: n.tags.name,
        modern: modern && modern !== n.tags.name ? modern : "",
        historical_en: n.tags["name:en"] || n.tags.name,
        modern_en: best?.m.tags["name:en"] || modern || "",
        alt_de: n.tags["name:de"] || "",
        capital: n.tags.capital === "yes" || n.tags.capital === "2" ? 1 : 0,
        population: Number(n.tags.population) || 0,
      },
    };
  });
  console.log(`  ${nodes.length} city nodes, ${then.length} current on ${TARGET}, ${features.filter((f) => f.properties.modern).length} renamed since`);
  return { type: "FeatureCollection", features };
}

mkdirSync(new URL("./data/", import.meta.url), { recursive: true });
if (process.env.ONLY !== "cities") {
  const b = await boundaries();
  writeFileSync(new URL("./data/boundaries-raw.geojson", import.meta.url), JSON.stringify(b));
}
const c = await cities();
writeFileSync(new URL("./data/cities.geojson", import.meta.url), JSON.stringify(c));
console.log("Done. Now run: pnpm simplify");
