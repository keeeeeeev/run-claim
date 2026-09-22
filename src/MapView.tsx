import { frequencyUnderlay } from "./frequencyUnderlay";
import { controlGeoJSON, type Competition } from "./competition";
import { TerritoryDetails, runnerName } from "./TerritoryView";
import type { TerritoryFilter } from "./territory";
import type { UserId } from "./participants";
import { participantColors } from "./participants";
import { CompetitionLegend, ControlDetails } from "./CompetitionLegend";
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
} from "@phosphor-icons/react";
import "maplibre-gl/dist/maplibre-gl.css";
import { cellsGeoJSON, tracksGeoJSON } from "./engine";
import { territoryGeoJSON } from "./territoryVisual";
import { activityAreaGeoJSON } from "./activityMap";
import { latLngToCell, cellToLatLng } from "h3-js";
import type { Familiarity } from "./familiarity";
import { FrequencyLegend, PlaceDetails } from "./FrequencyLegend";
import { copy } from "./i18n";
import type { Locale, Track } from "./types";
maplibregl.setWorkerUrl(workerUrl);

type Props = {
  tracks: Track[];
  fitTracks?: Track[];
  familiarity?: Familiarity;
  competition?: Competition;
  territory?: { user: UserId; filter: TerritoryFilter };
  periodLabel?: string;
  visited: string[];
  influenced: string[];
  dark: boolean;
  locale: Locale;
  label: string;
  sample: boolean;
  focusKey: string;
  inspection?: { cellId: string; request: number };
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
  const mode = props.territory
    ? "territory"
    : props.competition
      ? "lab"
      : props.familiarity
        ? "familiarity"
        : "activity";
  useEffect(() => {
    setLayers({ route: true, influence: true });
  }, [mode]);
  const [selection, setSelection] = useState<{
    id: string;
    coordinates?: [number, number];
  } | null>(null);
  const placeId = selection?.id ?? null;
  function setPlaceId(id: string | null) {
    setSelection(id ? { id } : null);
  }
  const place = placeId ? props.familiarity?.cells.get(placeId) : undefined;
  const controlSpot = placeId
    ? props.competition?.cells.get(placeId)
    : undefined;
  useEffect(() => {
    setSelection((previous) =>
      props.competition && previous && props.competition.cells.has(previous.id)
        ? previous
        : null,
    );
  }, [props.familiarity, props.competition]);
  useEffect(() => {
    setPlaceId(null);
  }, [props.focusKey]);
  useEffect(() => {
    const id = props.inspection?.cellId;
    if (!ready || !id || !latest.current.competition?.cells.has(id)) return;
    setPlaceId(id);
    const [lat, lon] = cellToLatLng(id);
    map.current?.easeTo({ center: [lon, lat], zoom: 16, duration: 400 });
    container.current?.parentElement?.scrollIntoView({
      behavior: "smooth",
      block: "center",
    });
  }, [props.inspection, ready]);
  useEffect(() => {
    if (
      !ready ||
      !map.current ||
      !props.territory ||
      !controlSpot ||
      !selection?.coordinates
    )
      return;
    const winner = controlSpot.winner;
    const self = winner === props.territory.user;
    const name =
      winner === "tie"
        ? ""
        : runnerName(winner, props.territory.user, props.locale);
    const element = document.createElement("div");
    element.className = "territory-leader-marker";
    element.setAttribute("role", "img");
    element.setAttribute(
      "aria-label",
      winner === "tie"
        ? props.locale === "zh"
          ? "这里目前并列领先"
          : "Shared lead here"
        : props.locale === "zh"
          ? `${name}目前在这里领先`
          : `${name} currently ${self ? "lead" : "leads"} here`,
    );
    element.textContent =
      winner === "tie"
        ? "="
        : self
          ? props.locale === "zh"
            ? "你"
            : "You"
          : name.slice(0, 1);
    element.style.backgroundColor = participantColors[winner];
    const marker = new maplibregl.Marker({ element, anchor: "center" })
      .setLngLat(selection.coordinates)
      .addTo(map.current);
    return () => {
      marker.remove();
    };
  }, [
    selection,
    controlSpot,
    props.territory,
    props.locale,
    props.dark,
    ready,
  ]);
  const t = (k: string) => copy(props.locale, k);
  function fit(animated = true) {
    const m = map.current,
      points = (latest.current.fitTracks ?? latest.current.tracks).flat();
    if (!m || !points.length) return;
    const bounds = new maplibregl.LngLatBounds();
    points.forEach((p) => bounds.extend([p.lon, p.lat]));
    m.fitBounds(bounds, {
      padding:
        latest.current.familiarity || latest.current.competition
          ? { top: 90, right: 55, bottom: 55, left: 55 }
          : {
              top: Math.min(90, m.getContainer().clientHeight * 0.22),
              right: Math.min(55, m.getContainer().clientWidth * 0.12),
              bottom: Math.min(55, m.getContainer().clientHeight * 0.15),
              left: Math.min(55, m.getContainer().clientWidth * 0.12),
            },
      maxZoom: 16,
      duration: animated ? 600 : 0,
    });
  }
  function updateData() {
    const m = map.current,
      p = latest.current;
    if (!m || !m.getSource("run-track")) return;
    (m.getSource("run-track") as GeoJSONSource).setData(
      tracksGeoJSON(p.territory ? [] : p.tracks),
    );
    const emptyFrequency = { type: "FeatureCollection" as const, features: [] };
    (m.getSource("run-visited") as GeoJSONSource).setData(
      p.familiarity ? emptyFrequency : cellsGeoJSON(p.visited),
    );
    (m.getSource("run-influence") as GeoJSONSource).setData(
      p.competition
        ? p.territory
          ? territoryGeoJSON(
              p.competition,
              p.territory.user,
              p.territory.filter,
            )
          : controlGeoJSON(p.competition)
        : p.familiarity
          ? emptyFrequency
          : activityAreaGeoJSON(p.influenced, p.tracks, p.visited),
    );
    m.setPaintProperty(
      "coverage-base",
      "fill-color",
      p.dark ? "#6398ed" : "#397ee6",
    );
    for (const id of ["influence-fill", "visited-fill"]) m.setFilter(id, null);
    const fill = p.competition
      ? [
          "match",
          ["get", "winner"],
          "a",
          participantColors.a,
          "b",
          participantColors.b,
          "c",
          participantColors.c,
          participantColors.tie,
        ]
      : p.dark
        ? "#6b9cff"
        : "#2870ef";
    for (const id of ["influence-fill", "visited-fill"]) {
      m.setPaintProperty(id, "fill-color", fill);
      m.setPaintProperty(
        id,
        "fill-opacity",
        p.competition
          ? p.territory
            ? ["get", "opacity"]
            : 0.68
          : p.familiarity
            ? 1
            : id === "visited-fill"
              ? 0
              : p.dark
                ? 0.16
                : 0.18,
      );
    }
    for (const id of ["influence-fill", "visited-fill"])
      m.setPaintProperty(id, "fill-antialias", !p.familiarity);
    m.setPaintProperty(
      "visited-fill",
      "fill-outline-color",
      p.familiarity ? "rgba(0,0,0,0)" : null,
    );
    m.setPaintProperty(
      "influence-fill",
      "fill-outline-color",
      p.territory || p.familiarity ? "rgba(0,0,0,0)" : null,
    );
    m.setPaintProperty("route-halo", "line-opacity", p.familiarity ? 0 : 0.8);
    m.setPaintProperty("route-line", "line-opacity", p.familiarity ? 0 : 1);
    m.setPaintProperty("route-line", "line-width", p.familiarity ? 1.5 : 3.2);
    m.setPaintProperty(
      "influence-border",
      "line-opacity",
      p.territory ? 0 : p.familiarity ? 0 : p.competition ? 0.38 : 0,
    );
    m.setPaintProperty(
      "visited-border",
      "line-opacity",
      p.territory ? 0 : p.familiarity ? 0 : p.competition ? 0.8 : 0,
    );
    const start = p.familiarity || p.territory ? undefined : p.tracks[0]?.[0];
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
    const source = map.current?.getSource("run-coverage") as
      GeoJSONSource | undefined;
    if (!source) return;
    source.setData(
      props.familiarity
        ? frequencyUnderlay(props.familiarity, layers.route, layers.influence)
        : { type: "FeatureCollection", features: [] },
    );
  }, [ready, props.familiarity, layers, props.dark, props.locale]);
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
    m.on("click", (event) => {
      if (!latest.current.familiarity && !latest.current.competition) return;
      const id = latLngToCell(event.lngLat.lat, event.lngLat.lng, 11);
      setSelection(
        latest.current.familiarity?.cells.has(id) ||
          latest.current.competition?.cells.has(id)
          ? { id, coordinates: [event.lngLat.lng, event.lngLat.lat] }
          : null,
      );
    });
    let stylePending = true;
    function overlay() {
      if (cancelled || m.getSource("run-track")) return;
      const empty = { type: "FeatureCollection" as const, features: [] };
      for (const id of [
        "run-track",
        "run-visited",
        "run-influence",
        "run-start",
        "run-picked",
        "run-coverage",
      ])
        m.addSource(id, {
          type: "geojson",
          data: empty,
          ...(id === "run-influence" || id === "run-visited"
            ? { tolerance: latest.current.familiarity ? 0.1 : 0 }
            : {}),
        });
      m.addLayer({
        id: "coverage-base",
        source: "run-coverage",
        type: "fill",
        paint: {
          "fill-color": "#b9d3fb",
          "fill-opacity": 0.9,
          "fill-antialias": false,
          "fill-outline-color": "rgba(0,0,0,0)",
        },
      });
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
        id: "picked-spot",
        source: "run-picked",
        type: "circle",
        paint: {
          "circle-radius": 8,
          "circle-color": "#2870ef",
          "circle-stroke-color": "#fff",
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
    }
  }, [
    props.focusKey,
    props.tracks,
    props.visited,
    props.influenced,
    props.familiarity,
    props.competition,
    props.territory,
    ready,
  ]);
  useEffect(() => {
    if (ready) fit();
  }, [props.focusKey, props.fitTracks ?? props.tracks, ready]);
  useEffect(() => {
    const m = map.current;
    if (!ready || !m) return;
    for (const [kind, ids] of Object.entries({
      route: [
        "route-halo",
        "route-line",
        "route-start",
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
            props.competition || layers[kind as keyof typeof layers]
              ? "visible"
              : "none",
          );
    }
  }, [layers, ready, props.competition]);
  useEffect(() => {
    const m = map.current;
    if (!ready || !m?.getSource("run-picked")) return;
    const point =
      !props.territory &&
      placeId &&
      (props.familiarity?.cells.has(placeId) ||
        props.competition?.cells.has(placeId))
        ? cellToLatLng(placeId)
        : null;
    (m.getSource("run-picked") as GeoJSONSource).setData({
      type: "FeatureCollection",
      features: point
        ? [
            {
              type: "Feature",
              properties: {},
              geometry: { type: "Point", coordinates: [point[1], point[0]] },
            },
          ]
        : [],
    });
  }, [placeId, props.familiarity, props.competition, props.territory, ready]);
  const content = (
    <section
      className={`map-surface ${props.familiarity || props.competition ? "frequency-map" : ""}`}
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
            {props.competition ? (
              props.territory ? (
                <span>
                  {props.locale === "zh"
                    ? "点击位置，查看你的参与"
                    : "Select a spot to see your share"}
                </span>
              ) : (
                <CompetitionLegend locale={props.locale} />
              )
            ) : props.familiarity ? null : (
              (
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
                  <span>
                    {t(
                      props.familiarity
                        ? key === "route"
                          ? "routeFrequency"
                          : "enclosureFrequency"
                        : label,
                    )}
                  </span>
                </button>
              ))
            )}
            {props.competition && (
              <button
                className="inline-link"
                disabled={!props.competition.cells.size}
                onClick={() => {
                  const entries = [...props.competition!.cells.entries()];
                  const id = (entries.find(
                    ([, s]) => Object.keys(s.contributions).length > 1,
                  ) ?? entries[0])?.[0];
                  if (!id) return;
                  setPlaceId(id);
                  const [lat, lon] = cellToLatLng(id);
                  map.current?.easeTo({
                    center: [lon, lat],
                    zoom: 16,
                    duration: 500,
                  });
                }}
              >
                {props.territory
                  ? props.locale === "zh"
                    ? "查看一个位置"
                    : "Explore a spot"
                  : t("inspectCompetition")}
              </button>
            )}
            {props.familiarity && (
              <FrequencyLegend
                locale={props.locale}
                dark={props.dark}
                layers={layers}
                onToggle={(key) =>
                  setLayers((previous) => ({
                    ...previous,
                    [key]: !previous[key],
                  }))
                }
                hasPlaces={!!props.familiarity.peak}
                onPeak={() => {
                  const id = props.familiarity?.peak;
                  if (!id) return;
                  setPlaceId(id);
                  const [lat, lon] = cellToLatLng(id);
                  map.current?.easeTo({
                    center: [lon, lat],
                    zoom: 16,
                    duration: 500,
                  });
                }}
              />
            )}
          </div>
          {controlSpot && !props.territory && (
            <ControlDetails
              parameters={props.competition!.parameters}
              spot={controlSpot}
              locale={props.locale}
              onClose={() => setPlaceId(null)}
            />
          )}
          {place && (
            <PlaceDetails
              locale={props.locale}
              stats={place}
              periodLabel={props.periodLabel ?? ""}
              onClose={() => setPlaceId(null)}
            />
          )}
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
            <button
              aria-label={
                props.territory
                  ? props.locale === "zh"
                    ? "查看整张地图"
                    : "Fit map"
                  : t("fit")
              }
              onClick={() => fit()}
            >
              <Crosshair />
            </button>
          </div>
          <div className="map-caption">
            {props.competition
              ? props.territory
                ? props.label
                : t("simulationTitle")
              : props.familiarity
                ? t("inspectPlace")
                : props.sample
                  ? t("sampleNote")
                  : props.label}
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
  return props.territory ? (
    <div className="territory-map-wrapper">
      {content}
      {controlSpot && (
        <TerritoryDetails
          spot={controlSpot}
          user={props.territory.user}
          locale={props.locale}
          direct={props.competition!.parameters.direct}
          onClose={() => setPlaceId(null)}
        />
      )}
    </div>
  ) : (
    content
  );
}
