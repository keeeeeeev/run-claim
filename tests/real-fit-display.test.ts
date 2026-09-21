import { readFileSync } from "node:fs";
import { it, expect } from "vitest";
import { frequencyUnderlay } from "../src/frequencyUnderlay";
import { parseFIT } from "../src/importer";
import { familiarity, frequencyDisplayLayers } from "../src/familiarity";
const names = [
  "480036345866125411",
  "480082892572099263",
  "480105073127489542",
  "480139289521324631",
  "480198652946579462",
  "480221782152872139",
];
it.skipIf(!process.env.FIT_REGRESSION_DIR)(
  "imports the six opt-in private FIT fixtures and preserves stats for 2/4/6 runs",
  async () => {
    const runs = [];
    for (const name of names)
      runs.push(
        await parseFIT(
          new Uint8Array(
            readFileSync(`${process.env.FIT_REGRESSION_DIR}/${name}.fit`),
          ).buffer,
          `${name}.fit`,
        ),
      );
    for (const count of [2, 3, 4, 6]) {
      const model = familiarity(runs.slice(0, count)),
        before = JSON.stringify([...model.cells]);
      const display = frequencyDisplayLayers(
        model.visited,
        model.influenced,
        model,
      );
      for (const [route, enclosure] of [
        [true, false],
        [false, true],
        [true, true],
        [false, false],
      ]) {
        const base = frequencyUnderlay(model, route, enclosure);
        expect(base.features.length).toBe(route || enclosure ? 1 : 0);
      }
      expect(display.route.features.length).toBeGreaterThan(0);
      expect(JSON.stringify([...model.cells])).toBe(before);
      console.log(
        `FIT display regression: ${count} imports passed; ${display.route.features.length + display.enclosure.features.length} display groups`,
      );
    }
  },
  120000,
);
