import { describe, it, expect } from "vitest";
import { competition, CONTROL_RULES } from "../src/competition";
import { canLead, territoryData, territoryUpdate } from "../src/territory";
import { samples } from "../src/samples";
import { GEOMETRY_VERSION } from "../src/engine";
import { latLngToCell } from "h3-js";
import type { Activity } from "../src/types";
const cell = latLngToCell(40, 116, 11),
  today = "2026-09-12";
const run = (
  id: string,
  userId: Activity["userId"],
  score: number,
): Activity => ({
  ...samples[0],
  id,
  userId,
  date: today,
  visited: [],
  influenced: [cell],
  rulesVersion: GEOMETRY_VERSION,
  faces: [{ id: "face", areaKm2: 3 / score, cells: [cell] }],
});
describe("ordinary territory experience", () => {
  it("mine includes non-leaders and excludes nonparticipants; all preserves the source", () => {
    const data = competition([run("a", "a", 3), run("b", "b", 1)], today);
    expect(territoryData(data, "b", "mine").cells.size).toBe(1);
    expect(territoryData(data, "c", "mine").cells.size).toBe(0);
    expect(territoryData(data, "c", "all").cells.size).toBe(1);
    expect(data.cells.size).toBe(1);
  });
  it("hints require participation, at least 20% and a strict lead after one new passage", () => {
    const data = competition(
        [run("a", "a", 3), run("b", "b", 1), run("c", "c", 0.01)],
        today,
      ),
      spot = data.cells.get(cell)!;
    expect(canLead(spot, "b", 10)).toBe(true);
    expect(canLead(spot, "c", 10)).toBe(false);
    expect(canLead(spot, "a", 10)).toBe(false);
    expect(canLead(spot, "b", 2)).toBe(false); // a tie is not a sole lead
    expect(territoryData(data, "b", "near").cells.size).toBe(1);
    expect(territoryData(data, "c", "near").cells.size).toBe(0);
  });
  it("upload feedback compares real aggregates and ignores duplicate, expired and other-user changes", () => {
    const a = run("a", "a", 3),
      b = run("b", "b", 1);
    const first = territoryUpdate([a], [b], "b", today);
    expect(first.joined).toBeGreaterThan(0);
    expect(first.leading).toBe(0);
    const next = { ...run("b2", "b", 1), visited: [cell] };
    const update = territoryUpdate([a, b], [next], "b", today);
    expect(update.joined).toBe(0);
    expect(update.increased).toBeGreaterThan(0);
    expect(update.leading).toBeGreaterThan(0);
    expect(territoryUpdate([a, b], [b], "b", today)).toEqual({
      strengthened: false,
      joined: 0,
      increased: 0,
      leading: 0,
    });
    expect(
      territoryUpdate([a], [{ ...b, date: "2025-01-01" }], "b", today),
    ).toEqual({ strengthened: false, joined: 0, increased: 0, leading: 0 });
    expect(territoryUpdate([a], [b], "c", today)).toEqual({
      strengthened: false,
      joined: 0,
      increased: 0,
      leading: 0,
    });
  });
});

import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { TerritoryDetails } from "../src/TerritoryView";
it("ordinary details keep participation visible without exposing Lab concepts", () => {
  const data = competition([run("a", "a", 3), run("b", "b", 0.1)], today),
    spot = data.cells.get(cell)!;
  const html = renderToStaticMarkup(
    createElement(TerritoryDetails, {
      spot,
      user: "b",
      locale: "en",
      direct: 10,
      onClose: () => {},
    }),
  );
  expect(html).toContain("You");
  expect(html).not.toContain("Your share here");
  expect(html).toContain("Alex");
  expect(html).not.toMatch(
    /Control Score|Claim|H3|Face|Reference Area|one more run/,
  );
  const absent = renderToStaticMarkup(
    createElement(TerritoryDetails, {
      spot,
      user: "c",
      locale: "zh",
      direct: 10,
      onClose: () => {},
    }),
  );
  expect(absent).toContain("你还没有跑过这里");
  expect(absent).not.toContain("预计可以领先");
});

import { RunFeedback, feedbackKind } from "../src/RunFeedback";
it("repeated sole participation strengthens even when its share remains 100%", () => {
  const before = run("one", "a", 3),
    after = run("two", "a", 3);
  const update = territoryUpdate([before], [after], "a", today);
  expect(update.joined).toBe(0);
  expect(update.leading).toBe(0);
  expect(update.increased).toBe(0);
  expect(feedbackKind(update)).toBe("strengthened");
});
it("feedback renders distinct expanded, strengthened and unchanged outcomes without share-area jargon", () => {
  for (const [update, expected, action] of [
    [
      { joined: 0.38, leading: 0.12, increased: 1, strengthened: true },
      "新参与",
      "查看我的领地",
    ],
    [
      { joined: 0, leading: 0, increased: 0, strengthened: true },
      "参与更强了",
      "查看我的领地",
    ],
    [
      { joined: 0, leading: 0, increased: 0, strengthened: false },
      "跑步记录已保存",
      "返回我的地图",
    ],
  ] as const) {
    const html = renderToStaticMarkup(
      createElement(RunFeedback, {
        update,
        locale: "zh",
        onView: () => {},
        onReturn: () => {},
        onDismiss: () => {},
      }),
    );
    expect(html).toContain(expected);
    expect(html).toContain(action);
    expect(html).not.toContain("份额提高");
  }
});
