import { createElement, act, useState } from "react";
import { createRoot } from "react-dom/client";
import { describe, it, expect, afterEach } from "vitest";
import { ClaimParameterControls } from "../src/ClaimParameterControls";
import { ScenarioGuide, scenarioGuides } from "../src/ScenarioGuide";
import { CONTROL_RULES, competition } from "../src/competition";
import { buildClaimScenario, claimPoint } from "../src/claim-scenarios";
import { latLngToCell } from "h3-js";
(
  globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT: boolean }
).IS_REACT_ACT_ENVIRONMENT = true;
const host = document.createElement("div");
document.body.append(host);
let root = createRoot(host);
afterEach(() => {
  act(() => root.unmount());
  root = createRoot(host);
});
function click(label: string) {
  const b = [...host.querySelectorAll("button")].find(
    (b) => b.textContent === label,
  )!;
  act(() => b.click());
}
function fill(index: number, value: string) {
  const input = host.querySelectorAll("input")[index];
  act(() => {
    Object.getOwnPropertyDescriptor(
      HTMLInputElement.prototype,
      "value",
    )!.set!.call(input, value);
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });
}
describe("Lab interactions", () => {
  it("keeps unapplied drafts out of calculations, rejects invalid rules, then applies and resets", () => {
    function Harness() {
      const [value, set] = useState({ ...CONTROL_RULES });
      return createElement(ClaimParameterControls, {
        value,
        onChange: set,
        locale: "en",
      });
    }
    act(() => root.render(createElement(Harness)));
    expect(
      host.querySelector('button[type="submit"]')?.hasAttribute("disabled"),
    ).toBe(true);
    fill(1, "2");
    expect(host.textContent).toContain("Unapplied changes");
    expect(host.textContent).toContain("0.2 km² → 3.00");
    fill(0, "1");
    click("Apply parameters");
    expect(host.querySelector('[role="alert"]')?.textContent).toContain(
      "direct passage must exceed",
    );
    fill(0, "10");
    click("Apply parameters");
    expect(host.textContent).toContain("Parameters applied");
    expect(host.textContent).toContain("0.2 km² → 2.00");
    click("Reset defaults");
    expect(host.textContent).toContain("Default parameters restored");
    expect(host.textContent).toContain("0.2 km² → 3.00");
  });
  it("offers only valid scenario inspection points and disables expired locations", () => {
    for (const id of Object.keys(
      scenarioGuides,
    ) as (keyof typeof scenarioGuides)[]) {
      const data = competition(
        buildClaimScenario(id, "2026-09-12"),
        "2026-09-12",
      );
      for (const [x, y] of scenarioGuides[id].points) {
        const p = claimPoint(x, y);
        expect(data.cells.has(latLngToCell(p.lat, p.lon, 11))).toBe(true);
      }
    }
    const inspected: string[] = [];
    const data = competition(
      buildClaimScenario("mixed-loops", "2026-09-12"),
      "2026-09-12",
    );
    const props = {
      id: "mixed-loops" as const,
      locale: "en" as const,
      onInspect: (id: string) => inspected.push(id),
      onStep: () => {},
      index: 5,
      total: 11,
    };
    act(() =>
      root.render(
        createElement(ScenarioGuide, {
          ...props,
          available: new Set(data.cells.keys()),
        }),
      ),
    );
    click("Inspect small-loop interior ↗");
    expect(inspected).toHaveLength(1);
    act(() =>
      root.render(
        createElement(ScenarioGuide, { ...props, available: new Set() }),
      ),
    );
    expect(
      [...host.querySelectorAll(".scenario-probes button")].every((b) =>
        b.hasAttribute("disabled"),
      ),
    ).toBe(true);
  });
});
