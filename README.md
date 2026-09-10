# Run & Claim

**Familiar routes. A map that becomes yours.**

Run & Claim (跑马圈地) turns running GPS tracks into a personal map. Import GPX, FIT or TCX files from your watch, see your running routes and explored areas, and keep a local history of your runs.

**Status:** v0.5.0 — first playable, single-user Web/PWA. No account is required. Competitive ownership is not implemented.

![Run & Claim in English — Olympic Forest Park South and North loop, light theme](docs/design/preview-light.jpg)

_Public Olympic Forest Park path geometry with example activity data. [Route sources and attribution](docs/sample-route.md)._

<details><summary>Dark theme</summary>

![Run & Claim in English — dark theme](docs/design/preview-dark.jpg)

</details>

## First playable experience

1. Open the map and explore the clearly labeled sample runs.
2. Choose GPX, FIT or TCX files. A single file opens a map preview; multiple files open a review with names, dates and individual results.
3. Save it to your personal map. Sample activities remain separate.
4. Reopen the app, review your activity history, and export a JSON backup.

The interface supports Simplified Chinese and English, selected from the browser's ordered language preferences. A manual selection takes priority. Light, dark, and system themes change both the interface and basemap. Settings persist in the current browser.

## What v0.5 includes

- Responsive map and activity history for desktop and mobile browsers.
- City selection defaults to the latest run’s city, remembers your selection, and includes All cities. City suggestions are calculated locally and can be corrected before or after saving.
- Shared-boundary and crossing loops use the full route network of each activity. Small endpoint gaps up to about 30 m are repaired automatically; larger missing stretches are preserved.
- MapLibre vector basemap, pan/zoom, fit-to-track, and running-route and enclosed-area layers.
- GPX, FIT and TCX import with distance, explored area, and editable names/dates.
- Rename saved runs from the map or run details. New imports receive localized time-of-day names; custom and existing names remain unchanged.
- Batch imports with no file-count cap and a 50 MB combined limit (50 × 1024 × 1024 bytes). Mixed formats are accepted. Duplicates and unreadable files are skipped; valid runs can be saved together.
- Per-activity processing limits: 50,000 GPS points and 150 km. FIT/TCX files must contain one recorded running activity.
- Explored area counts overlapping places once; H3 resolution 11 is an internal implementation detail.
- Out-and-back routes, simple loops, repeated loops, and connected park loops with a shared return path.
- Segment/gap handling, malformed-file rejection, and duplicate detection.
- IndexedDB persistence, direct and city-filtered batch deletion, Recently deleted recovery, map recalculation, and backup export/merge restore.
- Installable PWA metadata, app icons, and cached application shell in production.
- Public-path Olympic Forest Park examples, isolated from saved personal activities.

The game does not record runs, read Apple Health, or automatically synchronize a watch. Multiplayer, dynamic control scores, 30-day decay, 90-day route titles, teams, and shoe brands remain future work.

## Run names

New imports use the first valid GPS timestamp, interpreted in the importing device’s local timezone. The chosen period is stored, so changing the device timezone later does not rename the run. Filenames and embedded watch titles do not override the default.

| Local start time   | English       | Simplified Chinese |
| ------------------ | ------------- | ------------------ |
| 05:00–11:59        | Morning Run   | 晨跑               |
| 12:00–16:59        | Afternoon Run | 午后跑             |
| 17:00–21:59        | Evening Run   | 夜跑               |
| 22:00–04:59        | Night Run     | 深夜跑             |
| No valid timestamp | Run           | 跑步               |

Automatic names follow the interface language. A manually edited name stays as entered and accepts 1–100 characters after trimming whitespace. Existing saved titles are preserved. Renaming does not change activity identity, recorded distance or explored area; names survive reload, backup and recovery. The current version uses the importing device timezone rather than looking up the route’s timezone.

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

The examples use public mapped paths and fictional activity times; they are **not navigational guidance**. Imported files are treated as user-supplied running data, without competitive verification. Backup restore accepts up to 50 MB and 1,000,000 points, with no activity-count cap. Larger archives need to be split.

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
- [Garmin FIT SDK](https://github.com/garmin/fit-javascript-sdk) decodes recorded FIT activities locally under its FIT Protocol License.
- [GeoNames](https://www.geonames.org/) supplies the local city catalog under CC BY 4.0. [Data derivation and limitations](docs/city-data.md).
- [JSTS](https://github.com/bjornharrtell/jsts) nodes route intersections and extracts enclosed faces.
- [H3](https://h3geo.org/docs/) supplies the spatial grid.
- [CARTO basemaps](https://docs.carto.com/faqs/carto-basemaps) use OpenStreetMap data. Attribution stays visible. The prototype uses the documented vector styles; review provider access and API-key requirements before broader distribution.
- [Phosphor Icons](https://phosphoricons.com/) supplies interface icons and the app's running symbol.
- DM Sans and Noto Sans SC are served through Google Fonts with system fallbacks.

Product documentation, release notes, and repository descriptions are maintained in English. The product interface is bilingual.
