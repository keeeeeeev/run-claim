# Run & Claim

**Familiar routes. A map that becomes yours.**

Run & Claim (跑马圈地) turns running GPS tracks into a personal map. Import GPX, FIT or TCX files from your watch, see your running routes and explored areas, and keep a local history of your runs.

**Status:** v0.7.0-alpha.8 — Smooth Layered Territory before external pilot. Personal Web/PWA with a local competition lab. Three simulated participants share this browser; there are no accounts or cross-device synchronization.

![Run & Claim in English — Olympic Forest Park South and North loop, light theme](docs/design/my-map-light-desktop-alpha8.jpg)

_Public Olympic Forest Park path geometry with example activity data. [Route sources and attribution](docs/sample-route.md)._

<details><summary>Dark theme</summary>

![Run & Claim in English — dark theme](docs/design/my-map-dark-mobile-alpha8.jpg)

</details>

## Three maps, three questions

- **Activity:** the recorded GPS route over a pale enclosed area. Real internal routes remain visible; calculation boundaries do not.
- **My Map:** deeper (light theme) or brighter (dark theme) blue means more runs, using 1 / 2–4 / 5–9 / 10+ bands.
- **Territory:** hue identifies the current leader; three fixed shades reflect local accumulated contributions; shared boundaries are dissolved and smoothed. Filters and shares remain unchanged.

Next: a small external runner pilot focused on understanding the map, importing a first run, enjoying the result, and returning with more activities. No new gameplay is planned before this pilot.

Earlier incremental tags remain historical. The integrated alpha.7 build is tagged `v0.7.0-alpha.7-integration`; this Smooth Layered Territory build is tagged `v0.7.0-alpha.8-smooth`.

## First playable experience

1. Open the map and explore the clearly labeled sample runs.
2. Choose GPX, FIT or TCX files. A single file opens a map preview; multiple files open a review with names, dates and individual results.
3. Save it to your personal map. Sample activities remain separate.
4. Reopen the app, review your activity history, and export a JSON backup.

The interface supports Simplified Chinese and English, selected from the browser's ordered language preferences. A manual selection takes priority. Light, dark, and system themes change both the interface and basemap. Settings persist in the current browser.

## What this version includes

- Responsive map and activity history for desktop and mobile browsers.
- My map with separate route/area frequencies, 30-day and all-time views, numerical color bands and exact place counts.
- City selection defaults to the latest run’s city, remembers your selection, and shows one city at a time. Activities retains a separate All cities filter. City suggestions are calculated locally and can be corrected before or after saving.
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

The game does not record runs, read Apple Health, or automatically synchronize a watch. Online multiplayer, continuous score decay, 90-day route titles, teams, and shoe brands remain future work.

## Repeated runs on My map

The map opens in a frequency view for the last 30 local calendar dates: today and the preceding 29 days. Switch to All time for history through today. City filtering applies before counting; individual run selection and import previews retain their original route/area view.

- Each saved run contributes once per location. Repeated laps within one recording do not multiply the count, and recognized duplicate imports add nothing.
- Routes count runs that passed through a location; enclosed areas count runs that surrounded it. Actual passage takes visual precedence where these overlap. Tap the map to see both exact counts and the latest included date; the legend also offers a keyboard-accessible most-revisited spot.
- The four bands are **1**, **2–4**, **5–9**, and **10+** runs. Light mode uses increasingly deep blues; dark mode uses increasingly bright blues. Exact counts remain visible above ten.
- Unique explored area never multiplies with repeated runs. Revisited area is the union of locations covered by at least two included activities, whether passed through or enclosed.
- Deletion, recovery, imports and backup restore automatically rebuild counts. The app refreshes its date window on focus and once per minute. Future-dated records are excluded until their activity date arrives.

The English screenshots use ten fictional sessions on the public Olympic Forest Park routes. Nine fall inside the labeled sample period; repeated South Park loops make the south stronger than the north. This is personal running frequency, not a control score or ownership claim. Named shared routes and automatic route matching remain future work; the separate competition lab uses explicitly experimental weights.

## Territory — a lighter map experience

Open **Territory** from navigation. Choose a city and one of three filters: **All**, **Mine**, or **Within reach**. Mine includes every location you contribute to, with stronger color where you lead and lighter color where another runner leads. Location details show the current leader, your share and up to three contributing local runners.

Within reach only includes existing participation of at least 20% where one additional independent direct passage would produce a strict lead at current contributions. This conservative experimental hint assumes other contributions and the date window remain unchanged; it is not a guarantee or a route recommendation. Low shares get no chase target.

Saving a run or batch shows newly participated and newly leading area. Strengthening existing places uses a short sentence; unchanged recent territory shows a saved confirmation and Back to My Map. View my territory opens the Mine filter. Old records still save to history even when they do not change the current 30-day map. Figures describe area, not user-visible H3 counts.

The ordinary public Olympic example uses four large-loop sessions and five small-loop sessions so visitors can try all three filters. It is transient and labeled as simulated. Lab keeps its original four-versus-twenty example and is accessible from Preferences. This remains browser-local; no online users, social roles, defensive reminders or additional scoring rules are introduced.

![Territory in English — Olympic Forest Park](docs/design/smooth-territory-light.jpg)

## Local competition lab — v0.7A.6

Switch from **My map** to **Local competition lab** to compare temporary influence.

- Start with the public-path **large loop ×4 / small loop ×20** scenario, or choose imported participant runs.
- Import GPX/FIT/TCX for test user A, B or C. Existing records belong to A. Duplicate checks apply within each participant; the same file can be assigned to different participants for testing.
- My map, Activities, renaming, deletion and recovery follow the selected participant. Every single-run view has a visible **Back to my map** action. Backups include all participants and preserve assignments.
- Choose one city and an observation date. Contributions cover that date plus its previous 29 calendar dates. Advance by one or 30 days, or return to today.
- Blue, orange and purple identify A/B/C; gray indicates an exact tie. Click a colored location or use **Inspect a contested spot** for points, passages, enclosures and active days.
- A direct passage contributes **10** points per activity per spot. Interior contribution is **min(3, 3 / individual face area in km²)**, so larger loops dilute local influence. Independent sessions add; repeated laps within one session do not. Highest total leads. Unique explored area remains unchanged on My map.

Each face retains its own geodesic area and interior cells. A small loop in the same recording as a large loop is no longer diluted by their combined area. Overlapping faces contribute the strongest value once per recording per spot, with direct passage taking precedence. Exact noded faces are authoritative; short-gap recovery only supplies otherwise uncovered cells.

The Lab includes ten deterministic scenarios: one large/small session each, four versus twenty sessions, twenty laps versus twenty active days, direct passage versus enclosure, mixed loop sizes in one run, partial overlap, figure-eight, out-and-back plus loop, tie, and day-31 expiry. The original public Olympic Forest Park example remains available. Each scenario includes an observation guide and accessible buttons that inspect representative locations. Previous/next navigation makes comparison quick. Parameter controls distinguish unapplied edits from active values, show contribution examples, and reset to defaults; the 30-day window stays fixed. Parameters are transient and do not modify activity data.

Older local records and recovery entries rebuild their face caches from raw tracks. Backups omit face caches and reconstruct them on import. Selected locations stay open when applied parameters change, with updated contribution totals. Details explain single-participant influence, leads and ties, and expose a per-participant calculation breakdown.

Each location now retains its total contribution, participant count, all current leaders and every contributor’s exact fraction (`score / totalScore`). The Lab displays whole contribution percentages, including non-leaders. A largest-remainder allocation makes rounded values total 100; tiny positive shares display as <1%. Display rounding never determines who leads. Shares are derived on every aggregation and are not saved as historical ownership. The ordinary Territory view now presents these contributions without Lab terminology.

These constants are a testable starting point, not validated game balance. Profiles are **not accounts or access controls**: anyone using this browser can switch between them. The competition map renders aggregate areas rather than raw GPS tracks or start timestamps, but all original records remain in the local database and backups. No data is published to other runners.

![Local competition lab in English — public Olympic Forest Park scenario](docs/design/preview-competition.jpg)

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

### v0.7A.6 UX cleanup

Ordinary navigation is My Map / Territory / Activities, with one responsive navigation surface and no in-page mode switch. Ordinary activity views and imports use the existing personal identity A without showing test identity controls. The persisted Lab selection is separate and never changes this identity. Lab retains participant imports and a clearly labeled participant activity-management entry; existing B/C records and backup assignments are preserved. Ordinary runner labels use display aliases, not A/B/C testing terminology.

Territory cards avoid repeating your share above the participant list. Nonparticipation uses one sentence; conditional hints remain unchanged. This is UX cleanup before the first external runner pilot, not a new scoring or online multiplayer release.
