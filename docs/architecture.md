# Architecture and data model

## Application boundary

A React/TypeScript application runs in the browser, built with Vite. MapLibre renders the online vector basemap and local GeoJSON layers. H3 indexes the grid; JSTS extracts planar faces; Turf supplies polygon area and candidate polygon decomposition. IndexedDB stores personal activities through `idb`.

No application server, activity API, login, or automatic third-party integration is present. An optional Sites worker serves the static bundle only.

## Modules

- `src/App.tsx`: primary flows, view state, theme/language preferences, import preview, and history.
- `src/MapView.tsx`: map lifecycle, online style loading, GeoJSON sources, fitting, and layer controls.
- `src/importer.ts`: GPX/TCX XML parsing, FIT SDK decoding, metadata, normalization, and activity identity.
- `src/batch-import.ts`: combined-size validation, sequential processing/progress, isolated errors and duplicate review.
- `src/engine.ts`: segmentation, distance, sampling, loop recognition, cell unions, and geometry conversion.
- `src/route-geometry.ts`: derived endpoint repair across activity sections, with a 30 m bound and preserved raw points.
- `src/planar-areas.ts`: route intersection noding, repeated-edge union and bounded face extraction.
- `src/cities.ts` and `src/CityField.tsx`: local city suggestions, city grouping/defaults and editable labels.
- `src/storage.ts`: IndexedDB, atomic rename/delete/recovery transactions, backup validation, reconstruction, and merge writes.
- `src/familiarity.ts`: calendar filtering and per-location route/enclosure/run counts derived from active records.
- `src/FamiliarityControls.tsx` and `src/FrequencyLegend.tsx`: period controls, numerical color legend and accessible location details.
- `src/activity-names.ts`: time-of-day categories, localized display names and custom-name validation.
- `src/i18n.ts`: complete English/Chinese message dictionaries and browser language matching.
- `src/samples.ts`: public-path example activity fixtures. Their statistics are calculated by the same engine.

- `src/competition.ts`: temporary per-participant contributions, ties, calendar replay and aggregate-only map GeoJSON.
- `src/CompetitionView.tsx` and `src/CompetitionLegend.tsx`: local experiment controls, summaries and contribution details.
- `src/participants.ts` and `src/ParticipantPicker.tsx`: three local profile identities and selection.
- `src/competition-samples.ts`: transient public-path 4-versus-20 scenario.

## Activity record

| Field                   | Meaning                                                                  |
| ----------------------- | ------------------------------------------------------------------------ |
| `userId`                | Optional `a`, `b` or `c`; legacy missing values resolve to `a`           |
| `id`                    | Local UUID                                                               |
| `fingerprint`           | Normalized geometry/time identity                                        |
| `name`, `date`          | User-visible metadata                                                    |
| `automaticName`         | Optional persisted time-of-day category; absent for legacy/custom titles |
| `nameEn`                | Optional English translation for curated sample or legacy titles         |
| `source`                | `gpx`, `fit`, `tcx` or transient `sample`                                |
| `activityType`          | `running` in v0.7A                                                       |
| `tracks`                | Separate arrays of WGS84 points and optional original timestamps         |
| `distanceKm`            | Calculated distance along retained segments                              |
| `visited`, `influenced` | Disjoint H3 cell ID sets                                                 |
| `loops`                 | Diagnostic loop/face count, not a territory score                        |
| `warnings`              | Data-quality and geometry messages                                       |
| `createdAt`             | Local import timestamp                                                   |
| `rulesVersion`          | `0.4`                                                                    |

The aggregate is derived from activity cell sets and is not stored as a second source of truth. Deleting an activity immediately changes derived coverage. A restore recalculates all geometry and fingerprints rather than trusting cell IDs or metrics in uploaded JSON.

City metadata stores a stable catalog/custom ID and bilingual display names. The initial default is the most recent run’s city (run date, then track time), with a remembered manual selection and an All cities option. A newly saved import opens its newest run’s city. See [city data](city-data.md) for attribution and inference limits.

## Familiarity aggregation

Filter the selected city’s active records by the stored activity date before aggregation. The default window includes today and the preceding 29 local calendar dates; All time includes dates through today. Date arithmetic uses UTC calendar boundaries to avoid DST duration errors, with the reference day derived from the device’s local calendar. Samples use the explicit sample reference date. Duplicate IDs and deleted/invalid/future-dated records are excluded by the period selector.

Each activity contributes at most one route visit and one enclosure visit per location. The original per-activity visited/interior sets remain disjoint. Across activities, a location can have both independent counters; the route footprint takes display precedence. A third run counter counts the union of both contributions once per activity and supplies revisited area. Last date is the latest included activity date. Counts are derived in memory and are never stored in backups as another source of truth.

Map GeoJSON carries a count property for numerical color steps at 2, 4 and 8. React renders spot details as text, with a visible selected-location marker. The feature does not infer named route identities, assign competitive weights, or form new enclosures across activities. Face caches now use geometry rules version 0.7A.2; the footprint/closure thresholds remain unchanged.

## Persistence and backup

Database: `run-claim`, schema version 1, `activities` object store with `id` as primary key. A `deletedAt` timestamp excludes soft-deleted records from active queries, map unions and backup export. Batch deletion and recovery use atomic transactions; recovery skips duplicate active records. Recently deleted remains available after reload and has no automatic purge.

Renaming reads and writes only the selected active record in one transaction, preserving its activity identity and geometry. Custom names clear automatic-name and translated-name metadata. Automatic categories are selected at import using the first valid track timestamp in the device timezone; display localization never recomputes that category. Backup validation accepts only known categories, and legacy names remain unchanged.

Theme/language/city selection use small localStorage values and remain usable if preference persistence fails.

A JSON backup has `format: "run-claim"`, `version: 1`, an export timestamp, and an activity array. Restore is limited to 50 MB and 1,000,000 points in total, without an activity-count cap. Valid records are shown for confirmation and merged in one database transaction. Exact identities are skipped.

Existing v0.1/v0.2/v0.3 records have derived geometry refreshed on load, preserving IDs, metadata and fingerprints. Missing cities are inferred locally; corrected cities survive backup and restore.

The first version is intended for one active app tab. Simultaneous imports in multiple tabs, database migrations across future rule versions, and large-history indexing need further work.

## Coordinate discipline

All stored points and game calculations stay in WGS84. MapLibre's basemap uses compatible geographic input. No GCJ-02 conversion is applied. If a later provider requires GCJ-02, implement a separate display adapter and never silently rewrite stored coordinates or H3 identities. GPX files exported in another coordinate system require explicit normalization before being supported.

## PWA

`vite-plugin-pwa` generates install metadata and a service worker for production. Application assets are precached; map tiles are not bulk-downloaded. Installation requires a supported browser and a secure origin (localhost is suitable for local testing). A LAN HTTP address is useful for layout review but should not be presented as a complete phone installation test.

## Security and scope

XML external entities and doctypes are rejected. Imported text is rendered by React rather than injected as HTML. Combined batch sizes, point counts, and geometry bounds are checked. These are prototype guardrails, not a competitive anti-cheat or a complete untrusted-geospatial-processing sandbox.

Browser clearing, storage eviction, or use of another origin can make local records unavailable. Backup export is the recovery path. Production hosting needs provider access review, device testing, and a decision about future private location storage before multiplayer is introduced.

## Local participant boundaries

The original IndexedDB store stays at version 1. Derived geometry is marked 0.7A.2. Profile selection filters personal history and maps before any aggregation; city filtering precedes period filtering. The map resolves an old All cities preference to the latest activity city, while history keeps its independent All cities preference. Imports assign a participant before batch duplicate checks. Backup reconstruction validates assignments, generates new record IDs and preserves identity, raw tracks, names and city metadata. Backups contain active records for all profiles; competition aggregates are never stored.

Competition maps receive no raw tracks. Fit bounds derive from aggregate polygon centers. Scores, session/day totals and leading areas rebuild on data/city/date changes. Replay dates are intentionally explicit; scenario dates move with the current local date. This is a local rule experiment, not a security boundary between real users. No backend or authentication dependency was added.

## Independent face scoring — v0.7A.2

`Analysis.faces` is a required array of `{ id, areaKm2, cells }`. `Activity.faces` is optional only to represent legacy persisted records. IDs are local deterministic labels, not global route identities. Geodesic polygon area is computed with holes before removing route cells; `visited` and `influenced` remain the same union representation for personal maps. Exact planar faces take priority. Near-return candidates contribute only newly covered cells, using their own polygon area, so approximate candidates cannot override exact faces. The legacy `loops` counter is retained and is not the number of unique face identities.

`activityContributions` derives one contribution per activity/location: maximum covering-face influence, then direct-passage override. Missing or old caches are analyzed from raw tracks, never converted into one union-sized face. `competition` accepts validated Claim parameters and returns the effective parameter values. `claim-scenarios.ts` provides deterministic synthetic track fixtures reused by the Lab and regression tests; synthetic activities never enter storage automatically.

Loads and recovery upgrade face caches while preserving v0.4 metadata and recorded distance. Backup JSON omits face caches and restores them from cleaned original tracks; supplied caches are ignored. No new database, authentication, backend or remote sharing is introduced.

### Shared contribution output — v0.7A.4

ControlSpot adds totalScore, participantCount and leaders. Each Contribution adds share (full-precision 0–1 fraction) and sharePercent (apportioned whole percentage). The winner field remains compatible with aggregate map coloring. All fields are derived after the existing date filtering and activity contribution pass, so imports, deletion, recovery, parameters and replay recompute them together. They never enter IndexedDB or backups. Personal familiarity, geometry caches and imported raw data are unchanged.
