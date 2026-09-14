import { it, expect, vi } from "vitest";
import { createElement, act } from "react";
import { createRoot } from "react-dom/client";
const { mapProps } = vi.hoisted(() => ({
  mapProps: { current: {} as Record<string, any> },
}));
vi.mock("../src/MapView", () => ({
  MapView: (props: Record<string, any>) => {
    mapProps.current = props;
    return null;
  },
}));
vi.mock("../src/storage", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../src/storage")>()),
  loadActivities: async () => [],
  loadDeletedActivities: async () => [],
}));
import { App } from "../src/App";
(
  globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT: boolean }
).IS_REACT_ACT_ENVIRONMENT = true;
it("keeps persisted Lab identity and ownership pickers out of ordinary navigation and imports", async () => {
  vi.stubGlobal("matchMedia", () => ({
    matches: false,
    addEventListener: () => {},
    removeEventListener: () => {},
  }));
  Object.defineProperty(HTMLDialogElement.prototype, "showModal", {
    configurable: true,
    value: function () {
      this.open = true;
    },
  });
  Object.defineProperty(HTMLDialogElement.prototype, "close", {
    configurable: true,
    value: function () {
      this.open = false;
    },
  });
  localStorage.setItem("rc-user", "b");
  localStorage.setItem("rc-language", "en");
  const host = document.createElement("div");
  document.body.append(host);
  const root = createRoot(host);
  const click = (label: string) => {
    const b = [...host.querySelectorAll("button")].find(
      (b) =>
        b.textContent?.trim() === label ||
        b.getAttribute("aria-label") === label ||
        [...b.querySelectorAll("span")].some((s) => s.textContent === label),
    );
    expect(b).toBeTruthy();
    act(() => b!.click());
  };
  try {
    await act(async () => {
      root.render(createElement(App));
    });
    expect(host.querySelector(".map-kind-switch")).toBeNull();
    expect(host.querySelector("main")!.textContent).not.toContain("Viewing as");
    expect(mapProps.current.familiarity).toBeTruthy();
    const activity = [...host.querySelectorAll("button")].find((b) =>
      b.textContent?.includes("Olympic Forest · South + North"),
    );
    expect(activity).toBeTruthy();
    act(() => activity!.click());
    expect(mapProps.current.familiarity).toBeUndefined();
    expect(mapProps.current.competition).toBeUndefined();
    expect(mapProps.current.tracks.length).toBeGreaterThan(0);
    click("My Map");
    expect(mapProps.current.familiarity).toBeTruthy();
    click("Territory");
    expect(mapProps.current.territory).toBeTruthy();
    expect(mapProps.current.tracks).toEqual([]);
    expect(mapProps.current.familiarity).toBeUndefined();
    click("Mine");
    expect(mapProps.current.territory.filter).toBe("mine");
    click("Within reach");
    expect(mapProps.current.territory.filter).toBe("near");
    click("My Map");
    expect(mapProps.current.territory).toBeUndefined();
    expect(mapProps.current.familiarity).toBeTruthy();
    click("Import a run");
    expect(host.querySelector("dialog")!.textContent).not.toContain(
      "Run belongs to",
    );
    expect(host.querySelector("dialog select")).toBeNull();
    click("Close / 关闭");
    click("Language");
    click("Local competition lab");
    expect(host.querySelector("main")!.textContent).toContain("Viewing as");
    click("Import a run");
    expect(host.querySelector("dialog select")).not.toBeNull();
    click("Close / 关闭");
    click("My Map");
    expect(host.querySelector("main")!.textContent).not.toContain("Viewing as");
    click("Activities");
    expect(host.querySelector("main")!.textContent).not.toContain("Viewing as");
    click("Import a run");
    expect(host.querySelector("dialog select")).toBeNull();
  } finally {
    act(() => root.unmount());
    host.remove();
    localStorage.clear();
    vi.unstubAllGlobals();
  }
});
