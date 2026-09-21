# Architecture

## Application boundary

Run & Claim is a React/TypeScript browser application built with Vite. MapLibre renders an online basemap and local display layers. No activity API, login or application backend is present. The optional Sites worker serves the static build.

## Data flow

Running file → local parsing and validation → import review → saved activity → city/period selection → derived personal or territory results → display geometry → map.

The original activity is the source of truth. Derived statistics and display polygons are separate; display approximations never write back into activities or contribution results.

## Major modules

| Responsibility | Modules |
| --- | --- |
| Application flows and preferences | `App.tsx`, `i18n.ts` |
| Map lifecycle and sources | `MapView.tsx` |
| File decoding and batch review | `importer.ts`, `batch-import.ts` |
| Activity analysis | `engine.ts`, `route-geometry.ts`, `planar-areas.ts` |
| Local storage and backups | `storage.ts` |
| Names and cities | `activity-names.ts`, `cities.ts`, `CityField.tsx` |
| Personal statistics and controls | `familiarity.ts`, `FamiliarityControls.tsx`, `FrequencyLegend.tsx` |
| Claim contribution and participation | `competition.ts`, `participants.ts` |
| Territory display | `territoryVisual.ts` |
| Personal coverage display | `frequencyUnderlay.ts` |
| Shared display geometry | `displayGeometry.ts` |
| Activity display | `activityMap.ts` |
| Internal experiments | `CompetitionView.tsx`, `CompetitionLegend.tsx`, `claim-scenarios.ts` |

Module paths are relative to `src/`. The historical `FrequencyLegend` component name does not imply a default frequency scale.

## Import and persistence

GPX/TCX XML and FIT records are decoded locally, normalized and checked before review. Batch processing isolates failures and duplicates. The selected participant is assigned before duplicate detection. Ordinary flows use the personal identity; Lab selection is separate.

IndexedDB stores activities with original tracks, metadata, naming mode, city, participant assignment and derived geometry caches. Soft deletion excludes records from active results and backups while allowing recovery. Rename, delete and recovery operations preserve activity identity.

Backups contain active original records across local participants. Restore validates inputs, reconstructs geometry and merges unique activities. Derived face caches and aggregate results are not trusted backup inputs. Obsolete caches rebuild on load/recovery without changing raw data or recorded distance.

Small localStorage preferences retain theme, language, city and Lab selection. Samples and personal records/preferences remain separate. Local storage is scoped to the browser and origin; concurrent multi-tab editing is not a validated synchronization mechanism.

## Computation boundaries

- **Activity analysis** produces route coverage, accepted enclosures and independently scored face metadata from one activity. It does not join different activities into new enclosures.
- **Familiarity** selects active records and derives exact passage, enclosure and run counts. It does not calculate competitive leadership.
- **Claim** derives per-activity contributions and aggregates participant totals, shares, leaders and ties within the current window.
- **Territory interaction** consumes those results for Mine/Within reach and conditional hints.
- **Display preparation** produces map geometry from existing results. It owns no statistical or scoring decisions.

See [game rules](game-rules.md) for current parameters and behavioral invariants.

## Map rendering

Activity draws actual GPS routes above a pale enclosed fill. My Map renders cached visible route/enclosure coverage in one blue color. Territory combines adjacent locations by current leader and uses a uniform participant color. Ordinary maps hide grid and calculation boundaries; Lab retains technical inspection.

Place selection queries original spatial cells. Display smoothing, holes, islands and approximation do not change exact counts or area. Internal frequency display utilities remain available for tests but are not the ordinary My Map rendering path.

All stored coordinates remain WGS84. A future provider requiring another coordinate system must use an explicit display adapter rather than rewriting stored data.

## PWA and hosting

The production service worker caches the application shell; basemap tiles are not bulk-cached. Installation depends on browser support and a secure origin. The Sites-compatible static worker is separate from the PWA service worker. See [deployment](deployment.md).

## Privacy and limits

No workout upload or analytics service is included. Basemap and font requests leave the browser. Local simulated participants are not a security boundary. Imported XML rejects external entities/doctypes; file, point and geometry limits are prototype guardrails, not anti-cheat guarantees.

Browser clearing or eviction can remove records. Backups are the recovery path. Physical-device behavior, large histories and future multi-user privacy require separate validation.

## Dependencies and attribution

Geometry processing uses [H3](https://h3geo.org/) (Apache-2.0), [JSTS](https://github.com/bjornharrtell/jsts) (EDL-1.0/EPL-1.0) and [Turf](https://turfjs.org/) (MIT). Preserve their upstream license notices. Other map, city, route, icon, font and FIT SDK sources are listed in the [README](../README.md#sources-and-licenses).
