import "./DataMap.css";
import mapboxgl, {
  type CircleLayerSpecification,
  type ExpressionSpecification,
  type FillLayerSpecification,
} from "mapbox-gl";
import "mapbox-gl/dist/mapbox-gl.css";
import { useEffect, useRef, useState } from "react";
import {
  buildCategoricalColorExpr,
  buildNumericColorExpr,
  buildTooltipHtml,
  CATEGORY_COLORS,
  COLOR_RAMP,
  computeMinMax,
  findCategoricalProperty,
  findNumericProperty,
  fitMapToBounds,
  formatCategory,
  formatLegendLabel,
  formatNumber,
  getUniqueCategories,
} from "./mapUtils";
import type { DataMapProps, LegendInfo } from "./DataMap.types";

const MAPBOX_TOKEN = import.meta.env.VITE_MAPBOX_TOKEN ?? "";
const JACKSONVILLE_CENTER: [number, number] = [-81.778, 30.233];
const DEFAULT_ZOOM = 9.4;

function isPointGeometry(type: string) {
  return type === "Point" || type === "MultiPoint";
}

function addLayers(
  map: mapboxgl.Map,
  geometryType: string,
  colorExpr: ExpressionSpecification | string,
) {
  if (isPointGeometry(geometryType)) {
    map.addLayer({
      id: "dataset-points",
      type: "circle",
      source: "dataset",
      paint: {
        "circle-radius": ["interpolate", ["linear"], ["zoom"], 8, 4, 12, 8],
        "circle-color": colorExpr,
        "circle-stroke-color": "#ffffff",
        "circle-stroke-width": 0.5,
        "circle-opacity": 0.85,
      } as CircleLayerSpecification["paint"],
    });
  } else {
    // Centroid dots first (below fill) so they don't intercept hover events
    map.addLayer({
      id: "dataset-centroids",
      type: "circle",
      source: "dataset",
      paint: {
        "circle-radius": ["interpolate", ["linear"], ["zoom"], 8, 4, 14, 2],
        "circle-color": colorExpr,
        "circle-opacity": ["interpolate", ["linear"], ["zoom"], 12, 0.9, 14, 0],
      } as CircleLayerSpecification["paint"],
    });
    map.addLayer({
      id: "dataset-fill",
      type: "fill",
      source: "dataset",
      paint: {
        "fill-color": colorExpr,
        "fill-opacity": 0.6,
      } as FillLayerSpecification["paint"],
    });
    map.addLayer({
      id: "dataset-outline",
      type: "line",
      source: "dataset",
      paint: { "line-color": "#94a3b8", "line-width": 0.5 },
    });
  }
}

function getMapStyle(): string {
  const theme = document.documentElement.getAttribute("data-theme");
  return theme === "light"
    ? "mapbox://styles/mapbox/light-v11"
    : "mapbox://styles/mapbox/dark-v11";
}

export default function DataMap({ dataUrl }: DataMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<mapboxgl.Map | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [legend, setLegend] = useState<LegendInfo | null>(null);

  useEffect(() => {
    if (!containerRef.current || !MAPBOX_TOKEN) {
      if (!MAPBOX_TOKEN) setStatus("error");
      return;
    }

    const abortController = new AbortController();

    const map = new mapboxgl.Map({
      container: containerRef.current,
      style: getMapStyle(),
      center: JACKSONVILLE_CENTER,
      zoom: DEFAULT_ZOOM,
      accessToken: MAPBOX_TOKEN,
      attributionControl: false,
    });

    map.addControl(new mapboxgl.NavigationControl(), "top-right");
    map.addControl(new mapboxgl.AttributionControl({ compact: true, customAttribution: "" }));
    mapRef.current = map;

    map.on("load", async () => {
      try {
        const res = await fetch(dataUrl, { signal: abortController.signal });
        if (!res.ok) throw new Error("Failed to fetch data");
        if (abortController.signal.aborted) return;
        const geojson = await res.json();

        map.addSource("dataset", { type: "geojson", data: geojson });

        const geometryType = geojson.features?.[0]?.geometry?.type ?? "";
        const catProp = findCategoricalProperty(geojson.features);
        const numProp = findNumericProperty(geojson.features);

        if (catProp) {
          const categories = getUniqueCategories(geojson.features, catProp);
          const colorExpr = buildCategoricalColorExpr(catProp, categories);
          setLegend({
            kind: "categorical",
            property: catProp,
            categories: categories.map((c, i) => ({
              label: c,
              color: CATEGORY_COLORS[i % CATEGORY_COLORS.length],
            })),
          });
          addLayers(map, geometryType, colorExpr);
        } else if (numProp) {
          const range = computeMinMax(geojson.features, numProp);
          if (range) {
            const [min, max] = range;
            const colorExpr = buildNumericColorExpr(numProp, min, max);
            setLegend({ kind: "numeric", property: numProp, min, max });
            addLayers(map, geometryType, colorExpr);
          } else {
            addLayers(map, geometryType, "#3b82f6");
          }
        } else {
          addLayers(map, geometryType, "#3b82f6");
        }

        // Tooltip on hover... centroids are visual only, tooltips go on the primary layer
        const interactiveLayers = isPointGeometry(geometryType)
          ? ["dataset-points"]
          : ["dataset-fill"];

        const popup = new mapboxgl.Popup({
          closeButton: false,
          closeOnClick: false,
          className: "map-tooltip",
          maxWidth: "300px",
          offset: 15,
        });

        for (const layerId of interactiveLayers) {
          map.on("mouseenter", layerId, () => {
            map.getCanvas().style.cursor = "pointer";
          });

          map.on("mousemove", layerId, (e) => {
            const feature = e.features?.[0];
            if (!feature) return;
            popup.setLngLat(e.lngLat).setHTML(buildTooltipHtml(feature.properties ?? {})).addTo(map);
          });

          map.on("mouseleave", layerId, () => {
            map.getCanvas().style.cursor = "";
            popup.remove();
          });
        }

        fitMapToBounds(map, geojson);
        setStatus("ready");
      } catch {
        setStatus("error");
      }
    });

    const resizeObserver = new ResizeObserver(() => map.resize());
    resizeObserver.observe(containerRef.current);

    return () => {
      abortController.abort();
      resizeObserver.disconnect();
      map.remove();
      mapRef.current = null;
      setLegend(null);
    };
  }, [dataUrl]);

  if (!MAPBOX_TOKEN) {
    return (
      <div className="data-map data-map--fallback">
        <p>
          Set <code>VITE_MAPBOX_TOKEN</code> in your <code>.env</code> file to enable map previews.
        </p>
      </div>
    );
  }

  return (
    <div className="data-map__wrapper">
      {status === "loading" && (
        <div className="data-map__status">Loading map data...</div>
      )}
      {status === "error" && (
        <div className="data-map__status data-map__status--error">Failed to load map data.</div>
      )}
      <div ref={containerRef} className="data-map" />
      {legend && status === "ready" && (
        <div className="map-legend" aria-label="Map legend">
          <div className="map-legend__title">{formatLegendLabel(legend.property)}</div>
          {legend.kind === "numeric" ? (
            <>
              <div className="map-legend__bar">
                {COLOR_RAMP.map(({ color }) => (
                  <div key={color} className="map-legend__segment" style={{ backgroundColor: color }} />
                ))}
              </div>
              <div className="map-legend__labels">
                <span>{formatNumber(legend.min)}</span>
                <span>{formatNumber((legend.min + legend.max) / 2)}</span>
                <span>{formatNumber(legend.max)}</span>
              </div>
            </>
          ) : (
            <div className="map-legend__categories">
              {legend.categories.map(({ label, color }) => (
                <div key={label} className="map-legend__category">
                  <span className="map-legend__swatch" style={{ backgroundColor: color }} />
                  <span>{formatCategory(label)}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
