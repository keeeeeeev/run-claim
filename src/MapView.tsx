import { useEffect, useRef, useState } from "react";
import * as maplibregl from "maplibre-gl";
import type { GeoJSONSource, StyleSpecification } from "maplibre-gl";
import workerUrl from "maplibre-gl/dist/maplibre-gl-csp-worker.js?url";
import {
  Plus,
  Minus,
  Crosshair,
  Hexagon,
  Path,
  ArrowClockwise,
  PauseCircle,
} from "@phosphor-icons/react";
import "maplibre-gl/dist/maplibre-gl.css";
import { cellsGeoJSON, tracksGeoJSON } from "./engine";
import { copy } from "./i18n";
import type { Locale, Point, Track } from "./types";
maplibregl.setWorkerUrl(workerUrl);

type Props = {
  tracks: Track[];
  breaks: Point[];
  visited: string[];
  influenced: string[];
  dark: boolean;
  locale: Locale;
  label: string;
  sample: boolean;
  focusKey: string;
};
export function MapView(props: Props) {
  const container = useRef<HTMLDivElement>(null),
    map = useRef<maplibregl.Map | null>(null),
    latest = useRef(props);
  latest.current = props;
  const [failed, setFailed] = useState(false),
    [unsupported, setUnsupported] = useState(false),
    [ready, setReady] = useState(false),
    [retry, setRetry] = useState(0);
  const [layers, setLayers] = useState({
    route: true,
    influence: true,
  });
  const t = (k: string) => copy(props.locale, k);
  function fit(animated = true) {
    const m = map.current,
      points = latest.current.tracks.flat();
    if (!m || !points.length) return;
    const bounds = new maplibregl.LngLatBounds();
    points.forEach((p) => bounds.extend([p.lon, p.lat]));
    m.fitBounds(bounds, {
      padding: { top: 90, right: 55, bottom: 55, left: 55 },
      maxZoom: 16,
      duration: animated ? 600 : 0,
    });
  }
  function updateData() {
    const m = map.current,
      p = latest.current;
    if (!m || !m.getSource("run-track")) return;
    (m.getSource("run-track") as GeoJSONSource).setData(
      tracksGeoJSON(p.tracks),
    );
    (m.getSource("run-visited") as GeoJSONSource).setData(
      cellsGeoJSON(p.visited),
    );
    (m.getSource("run-influence") as GeoJSONSource).setData(
      cellsGeoJSON(p.influenced),
    );
    (m.getSource("run-breaks") as GeoJSONSource).setData({
      type: "FeatureCollection",
      features: p.breaks.map((point) => ({
        type: "Feature",
        properties: {},
        geometry: { type: "Point", coordinates: [point.lon, point.lat] },
      })),
    });
    const start = p.tracks[0]?.[0];
    (m.getSource("run-start") as GeoJSONSource).setData({
      type: "FeatureCollection",
      features: start
        ? [
            {
              type: "Feature",
              properties: {},
              geometry: { type: "Point", coordinates: [start.lon, start.lat] },
            },
          ]
        : [],
    });
  }
  useEffect(() => {
    if (!container.current) return;
    let cancelled = false;
    const controller = new AbortController();
    setReady(false);
    setFailed(false);
    setUnsupported(false);
    const blank: StyleSpecification = {
      version: 8,
      sources: {},
      layers: [
        {
          id: "background",
          type: "background",
          paint: { "background-color": props.dark ? "#142031" : "#eaf0f4" },
        },
      ],
    };
    let m: maplibregl.Map;
    try {
      m = new maplibregl.Map({
        container: container.current,
        style: blank,
        center: [116.39, 40.014],
        zoom: 13.9,
        maxZoom: 18,
        attributionControl: { compact: true },
        canvasContextAttributes: { preserveDrawingBuffer: true },
        dragRotate: false,
        pitchWithRotate: false,
      });
      map.current = m;
    } catch {
      setUnsupported(true);
      return;
    }
    m.addControl(
      new maplibregl.ScaleControl({ maxWidth: 110, unit: "metric" }),
      "bottom-left",
    );
    let stylePending = true;
    function overlay() {
      if (cancelled || m.getSource("run-track")) return;
      const empty = { type: "FeatureCollection" as const, features: [] };
      for (const id of [
        "run-track",
        "run-visited",
        "run-influence",
        "run-start",
        "run-breaks",
      ])
        m.addSource(id, { type: "geojson", data: empty });
      const blue = latest.current.dark ? "#6b9cff" : "#2870ef";
      m.addLayer({
        id: "influence-fill",
        source: "run-influence",
        type: "fill",
        paint: {
          "fill-color": blue,
          "fill-opacity": latest.current.dark ? 0.16 : 0.18,
        },
      });
      m.addLayer({
        id: "influence-border",
        source: "run-influence",
        type: "line",
        paint: {
          "line-color": latest.current.dark ? "#90b0ed" : "#fff",
          "line-opacity": 0.38,
          "line-width": 0.6,
        },
      });
      m.addLayer({
        id: "visited-fill",
        source: "run-visited",
        type: "fill",
        paint: { "fill-color": blue, "fill-opacity": 0.49 },
      });
      m.addLayer({
        id: "visited-border",
        source: "run-visited",
        type: "line",
        paint: {
          "line-color": latest.current.dark ? "#b0c8ff" : "#fff",
          "line-opacity": 0.8,
          "line-width": 0.8,
        },
      });
      m.addLayer({
        id: "route-halo",
        source: "run-track",
        type: "line",
        layout: { "line-join": "round", "line-cap": "round" },
        paint: {
          "line-color": latest.current.dark ? "#c7d8ff" : "#fff",
          "line-width": 5.5,
          "line-opacity": 0.8,
        },
      });
      m.addLayer({
        id: "route-line",
        source: "run-track",
        type: "line",
        layout: { "line-join": "round", "line-cap": "round" },
        paint: { "line-color": blue, "line-width": 3.2 },
      });
      m.addLayer({
        id: "route-start",
        source: "run-start",
        type: "circle",
        paint: {
          "circle-radius": 7,
          "circle-color": blue,
          "circle-stroke-color": "#fff",
          "circle-stroke-width": 2.5,
        },
      });
      m.addLayer({
        id: "route-breaks",
        source: "run-breaks",
        type: "circle",
        paint: {
          "circle-radius": 6,
          "circle-color": latest.current.dark ? "#152130" : "#ffffff",
          "circle-stroke-color": "#db8a28",
          "circle-stroke-width": 3,
        },
      });
      updateData();
      fit(false);
      setReady(true);
    }
    m.on("load", () => {
      if (!stylePending) overlay();
    });
    m.on("error", (event) => {
      if (!cancelled) {
        setFailed(true);
        console.warn("Map resource:", event.error?.message);
      }
    });
    const timer = setTimeout(() => controller.abort(), 12000);
    fetch(
      `https://basemaps.cartocdn.com/gl/${props.dark ? "dark-matter" : "positron"}-gl-style/style.json`,
      { signal: controller.signal },
    )
      .then((r) => {
        if (!r.ok) throw Error("style");
        return r.json();
      })
      .then((style: StyleSpecification) => {
        if (cancelled) return;
        for (const layer of style.layers) {
          if (layer.type === "symbol" && layer.layout?.["text-field"])
            layer.layout["text-field"] = [
              "coalesce",
              ["get", props.locale === "zh" ? "name:zh" : "name:en"],
              ["get", props.locale === "zh" ? "name_zh" : "name_en"],
              ["get", "name"],
            ];
          if (layer.type === "background")
            layer.paint = {
              ...layer.paint,
              "background-color": props.dark ? "#142031" : "#f2f5f8",
            };
          if (layer.type === "fill" && layer.paint) {
            if (/^(park|landcover|landuse)/.test(layer.id))
              layer.paint["fill-color"] = props.dark ? "#193237" : "#daebde";
            if (layer.id === "water")
              layer.paint["fill-color"] = props.dark ? "#203f54" : "#bfdfef";
            if (layer.id.startsWith("building"))
              layer.paint["fill-color"] = props.dark ? "#253347" : "#e4e9ef";
          }
          if (props.dark && layer.type === "symbol" && layer.paint) {
            layer.paint["text-color"] = "#aab9cd";
            layer.paint["text-halo-color"] = "#142031";
          }
        }
        m.once("style.load", overlay);
        m.setStyle(style, { diff: false });
      })
      .catch(() => {
        if (!cancelled) {
          setFailed(true);
          if (m.isStyleLoaded()) overlay();
          else m.once("style.load", overlay);
        }
      })
      .finally(() => {
        stylePending = false;
        clearTimeout(timer);
      });
    let previousWidth = container.current.clientWidth;
    const resize = new ResizeObserver(() => {
      m.resize();
      const width = container.current?.clientWidth ?? previousWidth;
      if (width !== previousWidth) {
        previousWidth = width;
        fit(false);
      }
    });
    resize.observe(container.current);
    return () => {
      cancelled = true;
      controller.abort();
      clearTimeout(timer);
      resize.disconnect();
      m.remove();
      map.current = null;
    };
  }, [props.dark, props.locale, retry]);
  useEffect(() => {
    if (ready) {
      updateData();
      fit();
    }
  }, [props.focusKey, props.tracks, props.visited, props.influenced, ready]);
  useEffect(() => {
    const m = map.current;
    if (!ready || !m) return;
    for (const [kind, ids] of Object.entries({
      route: [
        "route-halo",
        "route-line",
        "route-start",
        "route-breaks",
        "visited-fill",
        "visited-border",
      ],
      influence: ["influence-fill", "influence-border"],
    })) {
      for (const id of ids)
        if (m.getLayer(id))
          m.setLayoutProperty(
            id,
            "visibility",
            layers[kind as keyof typeof layers] ? "visible" : "none",
          );
    }
  }, [layers, ready]);
  return (
    <section
      className="map-surface"
      aria-label={props.locale === "zh" ? "跑步轨迹地图" : "Running track map"}
    >
      <div className="map-canvas" ref={container} />
      {unsupported ? (
        <div className="map-state">{t("mapUnsupported")}</div>
      ) : (
        <>
          <div
            className="map-legend"
            aria-label={props.locale === "zh" ? "地图图层" : "Map layers"}
          >
            {(
              [
                ["route", "line", Path],

                ["influence", "influenceLayer", Hexagon],
              ] as const
            ).map(([key, label, Icon]) => (
              <button
                key={key}
                className={`legend-item ${key} ${layers[key] ? "" : "muted-layer"}`}
                aria-pressed={layers[key]}
                onClick={() => setLayers((s) => ({ ...s, [key]: !s[key] }))}
              >
                <Icon size={23} weight={key === "route" ? "bold" : "fill"} />
                <span>{t(label)}</span>
              </button>
            ))}
            {props.breaks.length > 0 && (
              <div
                className="legend-item break-key"
                title={t("recordingBreaks")}
              >
                <PauseCircle size={23} />
                <span>{t("trackBreak")}</span>
              </div>
            )}
          </div>
          <div className="map-controls">
            <button
              aria-label={t("zoomIn")}
              onClick={() => map.current?.zoomIn()}
            >
              <Plus />
            </button>
            <button
              aria-label={t("zoomOut")}
              onClick={() => map.current?.zoomOut()}
            >
              <Minus />
            </button>
            <button aria-label={t("fit")} onClick={() => fit()}>
              <Crosshair />
            </button>
          </div>
          <div className="map-caption">
            {props.sample ? t("sampleNote") : props.label}
          </div>
          {!ready && !failed && (
            <div className="map-loading">
              <span className="spinner" />
              {t("loading")}
            </div>
          )}
          {failed && (
            <div className="map-warning">
              {t("mapError")}
              <button
                onClick={() => setRetry((n) => n + 1)}
                aria-label={t("retry")}
              >
                <ArrowClockwise size={16} />
                {t("retry")}
              </button>
            </div>
          )}
        </>
      )}
    </section>
  );
}
