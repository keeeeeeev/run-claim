# Run & Claim

**Your runs become your map.** · 跑马圈地

[Explore three sample routes](https://keeeeeeev.github.io/run-claim/) · [Contribute](CONTRIBUTING.md) · [MIT license](LICENSE)

Run & Claim turns running records into a map you can return to after each run.
Import GPX, FIT or TCX files to see where you have run and the areas your routes
surround. This is a bilingual Web/PWA prototype.

Current version: **v0.7.0-alpha.9**.

![Run & Claim — English My Map with Olympic Forest Park South and North Park sample coverage](docs/design/product-overview.png)

_Public Beijing Olympic Forest Park paths with example running records. [Route sources and attribution](docs/sample-route.md)._

## Core experience

- **Activity — How did I run this time?** See the recorded route and the area it enclosed.
- **My Map — Where have I run?** One continuous blue map shows your personal coverage. Select a place for visit counts.
- **Territory — Who leads here now?** Different colors identify current leaders. Select a place for participation shares and relevant next-run hints.

## Try it

The online route explorer uses public geometry only. To import files or try the full app, follow [Development](#development), then:

1. Explore the labeled sample map or open your personal map.
2. Choose one or more running files and review the import.
3. Save valid runs and see your map change.
4. Return after another run, or export a backup of your records.

Sample runs stay separate from your personal records.

## Current capabilities

- GPX, FIT and TCX import with previews and clear error messages.
- Single and batch imports, with no file-count cap and a combined 50 MiB limit.
- Duplicate detection before saving records.
- Activity, My Map and Territory views.
- City selection, plus Last 30 days and All time for My Map.
- Exact visit counts and territory participation details on demand.
- Renaming, single or batch deletion, and Recently deleted recovery.
- Browser-local storage and JSON backup export/restore.
- Simplified Chinese and English, with remembered language preferences.
- Light, dark and system themes across the interface and map.
- Responsive desktop/mobile layouts and an installable PWA on supported browsers.

## Current stage

This is a local browser prototype preparing for a **small external runner pilot**.
There are no online accounts, shared activity storage or cross-device synchronization.
Territory examples and the experimental Claim Lab use local simulated participants;
they are not a live multiplayer service.

The next step is to observe whether runners understand the maps, import a first
run, enjoy the result and choose to import more activities.

## Privacy and storage

Running files are processed locally. The app does not automatically upload workouts
and includes no analytics service. Saved records belong to the current browser
and site address; they do not follow you to another device or browser.

Clearing site data or browser storage can delete your records. Export a JSON backup
before clearing data or moving to another device.

Basemap and font requests use external services. The production PWA caches the app
shell, but the online basemap may be unavailable offline. Example routes illustrate
the product and are not navigation guidance.

## How the map works

- [Import](src/importer.ts) normalizes GPS tracks while preserving separate recorded sections.
- [Geometry](src/planar-areas.ts) identifies enclosed areas. [Coverage](src/engine.ts) uses H3 resolution 11 to count visits without counting a single run twice in the same cell.
- [Display geometry](src/displayGeometry.ts) smooths the visible boundaries independently of coverage statistics. The [rules](docs/game-rules.md) explain how gaps, overlaps and separate loops are handled.

## Development

Use Node.js 24 and npm. Review the [third-party terms](THIRD_PARTY.md), including the Garmin FIT SDK license, before installing.

Clone the project and start the app. Open the local URL printed by Vite.

```bash
git clone https://github.com/keeeeeeev/run-claim.git
cd run-claim
```

```bash
npm ci
npm run dev -- --host 127.0.0.1
```

Run the checks in a second terminal from the repository root.

```bash
npm test
npm run test:sites
npm run build
```

## Repository docs

- [Product brief](docs/product-brief.md) — audience, experience and pilot questions.
- [Game rules](docs/game-rules.md) — current effective rules.
- [Architecture](docs/architecture.md) — modules and data boundaries.
- [Roadmap](docs/roadmap.md) — next validation stage.
- [Changelog](CHANGELOG.md) — user-visible milestones.
- [Current QA](design-qa.md) — verified behavior and current limitations.
- [Deployment](docs/deployment.md) — hosting and PWA requirements.

## Contributing

See the [contribution guide](CONTRIBUTING.md) for reporting issues with synthetic routes, adding tests and submitting pull requests.

## Sources and licenses

Original application code is available under the [MIT License](LICENSE). Data, maps, icons and dependencies retain their [separate terms](THIRD_PARTY.md).

- [MapLibre GL JS](https://maplibre.org/maplibre-gl-js/docs/) renders the map.
- [CARTO basemaps](https://docs.carto.com/faqs/carto-basemaps) use OpenStreetMap data; map attribution remains visible. Review provider access requirements before broader distribution.
- [Garmin FIT SDK](https://github.com/garmin/fit-javascript-sdk) decodes FIT files under the FIT Protocol License.
- [GeoNames](https://www.geonames.org/) supplies city data under CC BY 4.0; see [city attribution](docs/city-data.md).
- [Geometry dependencies](docs/architecture.md#dependencies-and-attribution) retain their upstream licenses.
- [Phosphor Icons](https://phosphoricons.com/) supplies interface icons and the running symbol.
- DM Sans and Noto Sans SC are served through Google Fonts with system fallbacks.
- Public Beijing Olympic Forest Park examples use mapped South and North Park paths; see [route sources](docs/sample-route.md).

Repository documentation and release notes use English. The product interface supports Chinese and English.
