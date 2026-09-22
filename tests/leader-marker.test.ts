import { act, createElement } from "react";
import { createRoot } from "react-dom/client";
import { it, expect, vi } from "vitest";
import { latLngToCell } from "h3-js";
import { competition } from "../src/competition";
import { territoryData } from "../src/territory";
import { GEOMETRY_VERSION } from "../src/engine";
import { samples } from "../src/samples";
import { MapView } from "../src/MapView";
const state = vi.hoisted(() => ({ click: null as any, camera: vi.fn() }));
vi.mock("maplibre-gl", () => ({
  setWorkerUrl() {},
  ScaleControl: class {},
  Map: class {
    sources = new Map();
    listeners: any = {};
    container: HTMLElement;
    constructor(p: any) {
      this.container = p.container;
    }
    on(n: string, f: any) {
      if (n === "click") state.click = f;
    }
    once(n: string, f: any) {
      this.listeners[n] = f;
    }
    setStyle() {
      this.listeners["style.load"]?.();
    }
    addControl() {}
    addLayer() {}
    getLayer() {
      return true;
    }
    setPaintProperty() {}
    setFilter() {}
    setLayoutProperty() {}
    addSource(id: string) {
      this.sources.set(id, { setData() {} });
    }
    getSource(id: string) {
      return this.sources.get(id);
    }
    isStyleLoaded() {
      return true;
    }
    resize() {}
    remove() {}
    fitBounds = state.camera;
    easeTo = state.camera;
  },
  Marker: class {
    element: HTMLElement;
    constructor(p: any) {
      this.element = p.element;
    }
    setLngLat(c: number[]) {
      this.element.dataset.coordinates = JSON.stringify(c);
      return this;
    }
    addTo(m: any) {
      m.container.append(this.element);
      return this;
    }
    remove() {
      this.element.remove();
    }
  },
}));
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
it("binds one actual-click leader badge and details to the same selection across filters, contexts and dismissal", async () => {
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      disconnect() {}
    },
  );
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => ({ ok: true, json: async () => ({ layers: [] }) })),
  );
  const host = document.createElement("div");
  document.body.append(host);
  const root = createRoot(host);
  const points = [
    [116.4, 40],
    [116.41, 40],
    [116.42, 40],
  ];
  const cells = points.map(([lng, lat]) => latLngToCell(lat, lng, 11));
  const activities = [
    ["a", cells[0]],
    ["b", cells[1]],
    ["a", cells[1]],
    ["a", cells[2]],
    ["b", cells[2]],
  ].map(([userId, cell], i) => ({
    ...samples[0],
    id: String(i),
    rulesVersion: GEOMETRY_VERSION,
    userId: userId as "a" | "b",
    date: "2026-09-22",
    visited: i === 2 ? [] : [cell],
    influenced: i === 2 ? [cell] : [],
    faces: i === 2 ? [{ id: "f", areaKm2: 1, cells: [cell] }] : [],
  }));
  const data = competition(activities, "2026-09-22");
  const before = JSON.stringify([...data.cells]);
  let props = {
    tracks: [],
    visited: [],
    influenced: [],
    dark: false,
    locale: "en" as "en" | "zh",
    label: "",
    sample: true,
    focusKey: "city",
    competition: data,
    territory: { user: "a" as const, filter: "all" as "all" | "mine" | "near" },
  };
  const render = async () => {
    await act(async () => root.render(createElement(MapView, props)));
  };
  const click = (i: number) =>
    act(() =>
      state.click({ lngLat: { lng: points[i][0], lat: points[i][1] } }),
    );
  const badge = () => host.querySelector(".territory-leader-marker")!;
  try {
    await render();
    expect(badge()).toBeNull();
    state.camera.mockClear();
    click(0);
    expect(badge().textContent).toBe("You");
    expect(badge().getAttribute("aria-label")).toBe("You currently lead here");
    click(1);
    expect(host.querySelectorAll(".territory-leader-marker")).toHaveLength(1);
    expect(badge().textContent).toBe("J");
    expect(badge().getAttribute("aria-label")).toContain("Jamie");
    expect(JSON.parse((badge() as HTMLElement).dataset.coordinates!)).toEqual(
      points[1],
    );
    expect(state.camera).not.toHaveBeenCalled();
    expect(host.textContent).toContain("one more run");
    for (const filter of ["mine", "near"] as const) {
      props = {
        ...props,
        focusKey: filter,
        competition: territoryData(data, "a", filter),
        territory: { user: "a", filter },
      };
      await render();
      expect(badge()).toBeNull();
      click(1);
      expect(badge().textContent).toBe("J");
    }
    act(() =>
      host
        .querySelector<HTMLButtonElement>('[aria-label="Close spot details"]')!
        .click(),
    );
    expect(badge()).toBeNull();
    props = {
      ...props,
      competition: data,
      focusKey: "all",
      territory: { user: "a", filter: "all" },
      locale: "zh",
      dark: true,
    };
    await render();
    click(0);
    expect(badge().textContent).toBe("你");
    click(2);
    expect(badge().textContent).toBe("=");
    expect(badge().getAttribute("aria-label")).toBe("这里目前并列领先");
    props = { ...props, focusKey: "another-city" };
    await render();
    expect(badge()).toBeNull();
    click(1);
    await act(async () => root.unmount());
    expect(host.querySelector(".territory-leader-marker")).toBeNull();
    expect(JSON.stringify([...data.cells])).toBe(before);
  } finally {
    host.remove();
    vi.unstubAllGlobals();
  }
});
