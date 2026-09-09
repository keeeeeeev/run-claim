# Run & Claim

**Familiar routes. A map that becomes yours.**

Run & Claim (跑马圈地) turns running GPS tracks into a personal map. Import a GPX file from your watch, see the cells you visited and the area influenced by a loop, and keep a local history of your runs.

**Status:** v0.1.0 — first playable, single-user Web/PWA. No account is required. Competitive ownership is not implemented.

![Run & Claim light theme](docs/design/preview-light.jpg)

## First playable experience

1. Open the map and explore the clearly labeled sample runs.
2. Import a running GPX file, inspect its track and loop influence, and edit its name/date.
3. Save it to your personal map. Sample activities remain separate.
4. Reopen the app, review your activity history, and export a JSON backup.

The interface supports Simplified Chinese and English, selected from the browser's ordered language preferences. A manual selection takes priority. Light, dark, and system themes change both the interface and basemap. Settings persist in the current browser.

## What v0.1 includes

- Responsive map and activity history for desktop and mobile browsers.
- MapLibre vector basemap, pan/zoom, fit-to-track, and independent track/cell layers.
- GPX import with preview, distance, visited cells, loop influence, and before-save deltas.
- H3 resolution 11 cells; unique cells rather than repeated area totals.
- Straight out-and-back routes, simple loops, and a loop with an out-and-back stem.
- Segment/gap handling, malformed-file rejection, and duplicate detection.
- IndexedDB persistence, record deletion/recalculation, and backup export/merge restore.
- Installable PWA metadata, app icons, and cached application shell in production.
- Synthetic sample runs, isolated from saved personal activities.

The game does not record runs, read Apple Health, or automatically synchronize a watch. Multiplayer, dynamic control scores, 30-day decay, 90-day route titles, teams, and shoe brands remain future work.

## Run locally

Use Node.js 22.12+ or a current supported LTS release.

```sh
npm ci
npm run dev -- --host 0.0.0.0 --port 4187
```

Open the address printed by Vite. For a production build:

```sh
npm run typecheck
npm test
npm run build
npm run preview -- --host 0.0.0.0 --port 4188
```

The static app is emitted to `dist/client`. The starter also preserves a Sites-compatible worker in `dist/server`; that worker is unrelated to the PWA service worker.

## Data and offline behavior

Activity files are processed on the device. Saved activity data stays in IndexedDB for the current browser and origin. Clearing site data removes it; changing browser, device, domain, or port does not carry it across. Export a backup before moving or clearing data.

After a successful production visit, the PWA caches the application shell. Saved records can be opened offline. The online basemap is not bulk-cached and may be unavailable offline; imported track geometry is kept locally. Google Fonts requests and ordinary CARTO/OpenStreetMap basemap requests leave the device. No analytics or activity-upload backend is included.

The sample routes are synthetic and are **not navigational guidance**. GPX is treated as user-supplied running data, without competitive verification.

## Repository guide

| File                                   | Purpose                                             |
| -------------------------------------- | --------------------------------------------------- |
| [Product brief](docs/product-brief.md) | Users, scope, flows, and acceptance criteria        |
| [Game rules](docs/game-rules.md)       | Current geometry rules and deferred competition     |
| [Architecture](docs/architecture.md)   | Data model, persistence, rendering, and coordinates |
| [Roadmap](docs/roadmap.md)             | Validation milestones and subsequent releases       |
| [Deployment](docs/deployment.md)       | Build, hosting, and PWA behavior                    |
| [Changelog](CHANGELOG.md)              | Version history                                     |
| [Design QA](design-qa.md)              | Browser verification and visual comparisons         |

## Map and asset sources

- [MapLibre GL JS](https://maplibre.org/maplibre-gl-js/docs/) renders the map.
- [H3](https://h3geo.org/docs/) supplies the spatial grid.
- [CARTO basemaps](https://docs.carto.com/faqs/carto-basemaps) use OpenStreetMap data. Attribution stays visible. The prototype uses the documented vector styles; review provider access and API-key requirements before broader distribution.
- [Phosphor Icons](https://phosphoricons.com/) supplies interface icons and the app's running symbol.
- DM Sans and Noto Sans SC are served through Google Fonts with system fallbacks.

Product documentation, release notes, and repository descriptions are maintained in English. The product interface is bilingual.
