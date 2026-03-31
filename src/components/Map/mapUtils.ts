import mapboxgl, { type ExpressionSpecification } from "mapbox-gl";
import type { Feature, FeatureCollection, Geometry } from "geojson";

const MIN_CATEGORY_VALUES = 2;
const MAX_CATEGORY_VALUES = 10;
const MIN_FIELD_COVERAGE = 0.5; // At least 50% of features must have the field
const MAX_TOOLTIP_ROWS = 5;

// Skip fields that aren't meaningful for coloring or tooltips
export const SKIP_FIELDS = new Set([
  "name", "latitude", "longitude", "ADDRESS", "CITY",
  "STATE", "ZIP", "COUNTY", "cosite", "year", "desc",
]);

const PREFERRED_CATEGORICAL = ["LEVEL_", "level", "type", "category", "status"];
const PREFERRED_NUMERIC = ["aadt", "Total", "ENROLLMENT"];

export const COLOR_RAMP = [
  { stop: 0, color: "#313695" },
  { stop: 0.15, color: "#4575b4" },
  { stop: 0.3, color: "#74add1" },
  { stop: 0.45, color: "#abd9e9" },
  { stop: 0.6, color: "#fee090" },
  { stop: 0.75, color: "#fdae61" },
  { stop: 0.9, color: "#f46d43" },
  { stop: 1, color: "#d73027" },
];

export const CATEGORY_COLORS = [
  "#3b82f6", "#ef4444", "#22c55e", "#f59e0b", "#a855f7",
  "#06b6d4", "#ec4899", "#84cc16", "#f97316", "#6366f1",
];

type Props = Record<string, unknown>;
type GeoFeature = Feature<Geometry, Props>;
type GeoFeatureCollection = FeatureCollection<Geometry, Props>;

/** Safely access feature properties, returning empty object if null */
function getProps(feature: GeoFeature): Props {
  return feature.properties ?? {};
}

/** Collect all unique keys across all features (not just the first) */
function collectAllKeys(features: GeoFeature[]): string[] {
  const keys = new Set<string>();
  for (const f of features) {
    for (const key of Object.keys(getProps(f))) keys.add(key);
  }
  return [...keys];
}

export function findCategoricalProperty(features: GeoFeature[]): string | null {
  if (!features.length) return null;
  const keys = collectAllKeys(features);
  const minCoverage = features.length * MIN_FIELD_COVERAGE;

  // Check preferred fields first...scan all features for coverage
  for (const field of PREFERRED_CATEGORICAL) {
    if (!keys.includes(field)) continue;
    let stringCount = 0;
    for (const f of features) {
      if (typeof getProps(f)[field] === "string") stringCount++;
    }
    if (stringCount >= minCoverage) return field;
  }

  // Fall back to any string field with good coverage and reasonable cardinality
  for (const key of keys) {
    if (SKIP_FIELDS.has(key)) continue;
    // Skip long Census-style hierarchical field names — never meaningful categories
    if (key.length > 60) continue;
    // Skip margin-of-error and percent fields
    if (key.toLowerCase().startsWith("margin") || key.toLowerCase().includes("percent")) continue;
    const unique = new Set<string>();
    let stringCount = 0;
    for (const f of features) {
      const val = getProps(f)[key];
      if (typeof val === "string" && val.length > 0) {
        unique.add(val);
        stringCount++;
      }
    }
    if (stringCount < minCoverage) continue;
    if (unique.size >= MIN_CATEGORY_VALUES && unique.size <= MAX_CATEGORY_VALUES) {
      // Skip fields where all values parse as numbers — treat them as numeric
      const allNumeric = [...unique].every((v) => !isNaN(Number(v)));
      if (!allNumeric) return key;
    }
  }

  return null;
}

export function findNumericProperty(features: GeoFeature[]): string | null {
  if (!features.length) return null;
  const keys = collectAllKeys(features);
  const minCoverage = features.length * MIN_FIELD_COVERAGE;

  // Score each numeric field by coverage across all features
  // Also count string-encoded numbers (e.g. "0.0", "12.7") as numeric
  const candidates: { key: string; count: number }[] = [];
  for (const key of keys) {
    if (SKIP_FIELDS.has(key)) continue;
    // Skip margin-of-error fields — not meaningful for visualization
    if (key.toLowerCase().startsWith("margin")) continue;
    let numCount = 0;
    for (const f of features) {
      const val = getProps(f)[key];
      if (typeof val === "number") {
        numCount++;
      } else if (typeof val === "string" && val.length > 0 && !isNaN(Number(val))) {
        numCount++;
      }
    }
    if (numCount >= minCoverage) candidates.push({ key, count: numCount });
  }

  // Prefer known meaningful fields
  for (const p of PREFERRED_NUMERIC) {
    if (candidates.some((c) => c.key === p)) return p;
  }

  const percentField = candidates.find((c) => c.key.toLowerCase().includes("percent"));
  if (percentField) return percentField.key;

  // For Census-style data, prefer the shortest key (top-level total, not a sub-category)
  // Fall back to highest coverage
  candidates.sort((a, b) => a.key.length - b.key.length || b.count - a.count);
  return candidates[0]?.key ?? null;
}

export function getUniqueCategories(features: GeoFeature[], property: string): string[] {
  const seen = new Set<string>();
  for (const f of features) {
    const val = getProps(f)[property];
    if (typeof val === "string" && val.length > 0) seen.add(val);
  }
  return [...seen].sort();
}

export function computeMinMax(features: GeoFeature[], property: string): [number, number] | null {
  let min = Infinity;
  let max = -Infinity;
  for (const f of features) {
    const raw = getProps(f)[property];
    const val = typeof raw === "number" ? raw : typeof raw === "string" ? Number(raw) : NaN;
    if (!isNaN(val)) {
      if (val < min) min = val;
      if (val > max) max = val;
    }
  }
  if (min === Infinity || max === -Infinity) return null;
  return [min, max];
}

export function buildNumericColorExpr(property: string, min: number, max: number): ExpressionSpecification {
  const stops: (string | number)[] = [];
  for (const { stop, color } of COLOR_RAMP) {
    stops.push(min + stop * (max - min), color);
  }
  return [
    "interpolate",
    ["linear"],
    ["coalesce", ["to-number", ["get", property], 0], min],
    ...stops,
  ];
}

export function buildCategoricalColorExpr(property: string, categories: string[]): ExpressionSpecification {
  const matches: (string | ExpressionSpecification)[] = [];
  for (let i = 0; i < categories.length; i++) {
    matches.push(categories[i], CATEGORY_COLORS[i % CATEGORY_COLORS.length]);
  }
  return ["match", ["get", property], ...matches, "#64748b"];
}

export function formatLegendLabel(property: string): string {
  if (property === "aadt") return "Annual Avg. Daily Traffic";
  if (property === "Total") return "Total Population";
  if (property === "ENROLLMENT") return "Enrollment";
  if (property === "LEVEL_") return "School Level";
  return property
    .replace(/_$/, "")
    .replace(/Estimate/g, " ")
    .replace(/Percent below poverty level/g, "Poverty %: ")
    .replace(/Total /g, "")
    .trim();
}

export function formatNumber(n: number): string {
  if (n >= 1000) return `${(n / 1000).toFixed(n >= 10000 ? 0 : 1)}k`;
  return n % 1 === 0 ? n.toString() : n.toFixed(1);
}

export function formatCategory(s: string): string {
  // Preserve all-caps words (acronyms like USDA, AADT)
  if (s === s.toUpperCase() && s.length <= 5) return s;
  return s.charAt(0).toUpperCase() + s.slice(1).toLowerCase();
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

// Show preferred/known fields first in tooltips, then remaining
const PREFERRED_TOOLTIP_KEYS = ["Total", "aadt", "ENROLLMENT", "LEVEL_"];

export function buildTooltipHtml(props: Record<string, unknown>): string {
  const rows: string[] = [];
  const allKeys = Object.keys(props);

  // Preferred keys first, then remaining in source order
  const orderedKeys = [
    ...PREFERRED_TOOLTIP_KEYS.filter((k) => k in props),
    ...allKeys.filter((k) => !PREFERRED_TOOLTIP_KEYS.includes(k)),
  ];

  for (const key of orderedKeys) {
    const val = props[key];
    if (SKIP_FIELDS.has(key) || val === null || val === undefined) continue;
    const label = escapeHtml(formatLegendLabel(key));
    const value = typeof val === "number"
      ? val.toLocaleString(undefined, { maximumFractionDigits: 1 })
      : escapeHtml(String(val));
    rows.push(`<tr><td>${label}</td><td>${value}</td></tr>`);
    if (rows.length >= MAX_TOOLTIP_ROWS) break;
  }
  const name = props.name ?? props.NAME ?? props.desc ?? "";
  const header = name ? `<div class="map-tooltip__title">${escapeHtml(String(name))}</div>` : "";
  return `${header}<table class="map-tooltip__table">${rows.join("")}</table>`;
}

export function fitMapToBounds(map: mapboxgl.Map, geojson: GeoFeatureCollection) {
  const bounds = new mapboxgl.LngLatBounds();
  for (const feature of geojson.features) {
    const geom = feature.geometry;
    if (!geom) continue;
    switch (geom.type) {
      case "Point":
        bounds.extend(geom.coordinates as mapboxgl.LngLatLike);
        break;
      case "MultiPoint":
        for (const coord of geom.coordinates) bounds.extend(coord as mapboxgl.LngLatLike);
        break;
      case "LineString":
        for (const coord of geom.coordinates) bounds.extend(coord as mapboxgl.LngLatLike);
        break;
      case "MultiLineString":
        for (const line of geom.coordinates) {
          for (const coord of line) bounds.extend(coord as mapboxgl.LngLatLike);
        }
        break;
      case "Polygon":
        for (const ring of geom.coordinates) {
          for (const coord of ring) bounds.extend(coord as mapboxgl.LngLatLike);
        }
        break;
      case "MultiPolygon":
        for (const poly of geom.coordinates) {
          for (const ring of poly) {
            for (const coord of ring) bounds.extend(coord as mapboxgl.LngLatLike);
          }
        }
        break;
      case "GeometryCollection":
        // Recurse into subgeometries would be ideal, but skip for now
        break;
    }
  }
  if (!bounds.isEmpty()) {
    map.fitBounds(bounds, { padding: 40, maxZoom: 13 });
  }
}