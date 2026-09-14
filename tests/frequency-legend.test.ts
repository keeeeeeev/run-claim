import { createElement } from "react";
import { describe, it, expect } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { FrequencyLegend, PlaceDetails } from "../src/FrequencyLegend";

describe("compact frequency legend", () => {
  for (const locale of ["en", "zh"] as const) {
    it(`keeps controls collapsed and exact details available in ${locale}`, () => {
      const markup = renderToStaticMarkup(
        createElement(FrequencyLegend, {
          locale,
          dark: false,
          hasPlaces: true,
          layers: { route: true, influence: true },
          onPeak: () => {},
          onToggle: () => {},
        }),
      );
      const root = document.createElement("div");
      root.innerHTML = markup;
      expect(root.querySelector("details")?.open).toBe(false);
      expect(
        root.querySelectorAll('details input[type="checkbox"]'),
      ).toHaveLength(2);
      expect(root.querySelector("details button")).not.toBeNull();
      expect(root.querySelector(".frequency-scale")?.textContent).toBe(
        "12–45–910+",
      );
      const detail = renderToStaticMarkup(
        createElement(PlaceDetails, {
          locale,
          stats: { route: 24, enclosure: 17, runs: 41, lastDate: "2026-09-14" },
          periodLabel: "30",
          onClose: () => {},
        }),
      );
      expect(detail).toContain("24</dd>");
      expect(detail).toContain("17</dd>");
    });
  }
});
