# Changelog

## 0.7A.9 — Simplify map visual language

- My Map uses a single blue coverage fill and compact layer controls. Remove frequency overlays and the default frequency legend; exact place counts remain available.
- Ordinary Territory dissolves by winner only with uniform opacity. Preserve shares, ties, Mine, Within reach and Claim Lab.
- Keep Activity rendering, underlying frequency bands, statistics and all Claim rules unchanged.

## 0.7A.8.4 — My Map coverage underlay

- Add a lowest-band coverage base beneath frequency overlays, following all four route/enclosure visibility combinations.
- Cache dissolved raw coverage per visibility combination to avoid carrying band-composition seams into the base. No per-cell display features or per-render union.
- Omit band-0 overlays and use solid higher-band colors. Preserve raw counts, real coverage holes and existing cleanup thresholds.

## 0.7A.8.3-T2 — Small gap cleanup and FIT regression

- Clean only small enclosed display holes/slivers, bounded by geographic area and span; preserve open gaps and large holes. Use the lowest neighboring frequency band.
- Retain raw H3 counts, coverage and click lookup. Limit excessive render tessellation with a small GeoJSON tolerance.
- Validate the six user-specified private FIT files in 2/4/6-run batches; fixtures remain local and the regression is opt-in via FIT_REGRESSION_DIR.

## 0.7A.8.3-T1 — My Map shared display topology

- Prepare route and enclosure frequency bands together in one shared node graph, then return separate toggleable layers.
- Extract the unchanged Territory smoothing helper into displayGeometry.ts; no new overlay engine or scoring changes.
- Add shared-coordinate and union-area regressions for adjacent bands, cross-layer seams and overlapping layers. Preserve holes, islands and exact data; no small-hole cleanup.

## 0.7A.8.2 — My Map smooth solid fill

- Dissolve each route/enclosure frequency band into continuous display polygons and smooth shared band boundaries together using the existing Territory display helper.
- Use uniform 90% fill opacity with the existing four frequency colors. Remove grid outlines and historical GPS strokes from My Map.
- Keep exact H3 lookup, frequency thresholds, periods, layer controls and all Claim calculations unchanged.

## 0.7A.8 — Continuous activity enclosure fill

- Fill accepted exact GPS enclosures to their actual route boundaries, removing cell-shaped insets and gaps along internal tracks.
- Dissolve adjacent display faces into a uniform pale fill while retaining every real GPS section above it.
- Preserve accepted near-return fallback coverage, recorded distance, explored area and Claim scoring.

## 0.7A.8 — Rounded contour refinement

- Remove remaining hex-scale stair steps with stronger shared contour smoothing and rounded joins.
- Preserve small isolated rings, shared boundaries, holes and three-band fills.
- Add a corner-angle regression and verify the ordinary 4/5 Olympic example. Claim scoring and source coverage remain unchanged.

## 0.7.0-alpha.8 — Smooth Layered Territory

- Group existing aggregate results by leader and three fixed display bands (total/direct <1, 1–<3, >=3).
- Dissolve adjacent cells into continuous polygons and smooth shared boundaries with bounded displacement, preserving holes and islands.
- Remove all ordinary Territory cell outlines at every zoom. Keep raw H3 hit testing, shares, Claim, Lab and filters unchanged.
- Publish as `v0.7.0-alpha.8-smooth` to preserve the earlier alpha.8 T2 release.

## 0.7.0-alpha.7 — Integrated map visual language cleanup

Map visual language cleanup before external pilot. Consolidates T1, T2 and T3; the earlier incremental tags below are preserved. The integrated source is tagged `v0.7.0-alpha.7-integration` because the original alpha.7 tag already identifies T1.

- Verify Activity routes and pale enclosures, My Map frequency bands, and Territory leader/accumulation visuals together.
- Restore visible route and area layers when switching map types, preventing a hidden My Map layer from carrying into an activity.
- Keep Claim aggregation, geometry, shares and filtering unchanged.
- Next step: a small external runner pilot, with no additional gameplay scope.

## 0.7.0-alpha.9 — Territory result map cleanup

- Show current leader colors with local accumulation expressed through a bounded opacity curve.
- Render aggregate cells without historical GPS overlays or low-zoom grid seams.
- Preserve participating locations in Mine, existing Within reach logic, shares and Claim Lab.
- Consume existing aggregate values without changing Claim data structures or scoring.

## 0.7.0-alpha.8 — My Map legend and frequency cleanup

- Use shared frequency bands of 1, 2–4, 5–9 and 10+ with exact counts retained in spot details.
- Keep a compact scale on the map; put layer checkboxes, explanations and the most-revisited action in one disclosure.
- Hide low-zoom cell outlines and retain faint outlines at close zoom.
- Preserve activity rendering, Claim rules and personal aggregation.

## 0.7.0-alpha.7 — Activity map visual cleanup

- Preserve every recorded GPS route above a pale, dissolved enclosed-area fill.
- Remove activity-only cell borders and route-footprint shading without changing coverage or Claim scoring.
- Keep all recorded sections in view with responsive single-activity fit padding.


## [0.7.0-alpha.6] — 2026-09-13

### UX cleanup before first external runner pilot

- Remove the duplicate in-page map-mode switch and unify primary navigation as My Map / Territory / Activities, including tablet widths.
- Keep ordinary pages and imports on the existing personal identity. Restrict participant selection, ownership labels and participant record management to Lab flows without changing stored assignments.
- Simplify territory cards: one share list, conditional hint, then a subdued runner count. Nonparticipants receive a single sentence. Keep the existing Mine and Within reach rules.
- Replace share-increase area feedback with three clear outcomes: new participation/leads, strengthened familiar places, or saved with no recent territory change. Repeated solo contributions count as strengthened even while the share remains 100%.
- Preserve geometry, scoring, import formats, backup/recovery and local simulation. No new game systems or online services.

## [0.7.0-alpha.5] — 2026-09-12

### Ordinary Territory experience — task 2

- Add a dedicated Territory navigation entry with All, Mine and Within reach filters. Retain every participant's places in Mine and distinguish own leads with stronger fill.
- Replace Lab tables with simple leader, share and participant cards. Keep experimental controls accessible from Preferences.
- Show conditional one-more-run hints only for meaningful existing participation and a strict projected lead; no defensive tasks or low-share chase prompts.
- Show lightweight area-based feedback after single and batch imports, linking directly to Mine. Keep historical imports and personal My map behavior intact.
- Add bilingual, responsive light/dark layouts and a clearly labeled Olympic 4/5-session example; keep Lab's 4/20 scenario unchanged.

## [0.7.0-alpha.4] — 2026-09-12

### Shared territory contribution model — task 1

- Derive total contribution, participant count, current leaders and every participant’s exact share at each location. Non-leaders retain their full contribution and share.
- Recompute shares from effective records in the existing 30-calendar-day window. Keep per-face weights, direct precedence, per-record deduplication and My map unchanged.
- Add a bilingual share column to Lab location details. Whole percentages use largest-remainder rounding to total 100; positive shares rounded to zero display as <1%. Exact contributions determine ties, independent of displayed percentages.
- Cover three-way shares, ties, rounding, expiry, removal/restoration, empty results, small shares and duplicate laps with regression tests. No database migration or online multiplayer is introduced.

## [0.7.0-alpha.3] — 2026-09-12

### Lab interaction — task 2

- Add bilingual scenario guides, previous/next navigation and accessible representative-location inspection.
- Distinguish pending parameter edits from applied values, validate before applying, show contribution examples and provide reset feedback.
- Preserve the selected location and map view while applying parameters; refresh its contribution details immediately.
- Explain leads, ties and single-participant contributions, with an expandable calculation breakdown.
- Improve mobile guide, controls and scrollable location details. Claim geometry and scoring rules are unchanged.
- Validate with 78 automated tests, including parameter interaction and scenario inspection targets.

## [0.7.0-alpha.2] — 2026-09-12

### Claim core — task 1

- Retain per-face areas and interior cells instead of diluting every enclosure by the activity-wide union area. A small loop keeps its contribution alongside a large loop in the same recording.
- Score the strongest covering face once per activity/location, with direct passage taking precedence. Exact planar faces are authoritative; short-gap recovery supplies uncovered cells only.
- Add validated experimental parameter input and ten deterministic geometry scenarios, with basic Lab scenario/apply/reset controls. The 30-calendar-day window remains fixed.
- Upgrade legacy face caches on load and recovery without changing v0.4 raw tracks, identity, names, participant, city or recorded distance. Omit face caches from backups and reconstruct them during restore.
- Preserve the personal footprint and explored-area model, import duplicate scope and aggregate-only competition map. No accounts or backend added.

## [0.7.0-alpha.1] — 2026-09-11

### Added

- Local competition lab with three test participants, per-participant GPX/FIT/TCX imports, duplicate checks, activity management and backup assignments. Legacy records resolve to participant A.
- Public Olympic Forest Park large-loop ×4 / small-loop ×20 scenario, imported-data mode, single-city aggregation and observation-date replay.
- Experimental direct/interior contributions in a rolling 30-calendar-day window, explicit ties, participant colors, exact contribution tables and an accessible contested-place action.

### Changed

- Renamed Familiar map to My map and added a visible Back to my map action on single-run views.
- Maps now show one city; Activities retains All cities independently.
- Competition GeoJSON contains aggregate areas only, without individual raw tracks or start timestamps.

### Validation and limits

- 66 automated tests cover core geometry/import/persistence behavior and the new scoring, date boundaries, ownership assignment, duplicate scope, backup/recovery and city rules.
- This is a browser-local simulation. No accounts, cross-device sharing, public rankings or validated anti-cheat are provided. The 10-point passage and area-diluted interior weights remain experimental.

## [0.6.0] — 2026-09-11

### Added

- Familiar map as the initial view, showing repeated route passages and enclosures through four numerical color bands.
- Last 30 days and All time views, filtered by city and activity date. The sample period has an explicit fixed reference date.
- Clickable spot details with independent route/enclosure counts and latest included date, plus a keyboard-accessible most-revisited spot.
- Revisited-area summary while retaining unique explored area.
- Fictional repeated South Park sessions on public Olympic Forest Park geometry, with English light/dark screenshots.

### Behavior

- Count each run once per location, including repeated laps in the same recording. Recognized duplicate imports add nothing.
- Rebuild counts from active records after import, deletion, recovery and backup restore; refresh the calendar window on focus and once per minute.
- Single-run and import previews retain ordinary route and area rendering. Geometry rules remain at 0.4.
- Isolate frequency aggregation, period controls and legend/details in dedicated modules. No competitive scores or new cross-activity enclosures are introduced.

### Validation

- 58 automated tests cover period boundaries, deleted and future records, repeat counts, independent route/area contributions, stable unique area, recovery, backups and existing import/geometry behavior.
- Desktop/mobile browser checks for frequency views, exact spot counts, language/theme switching and time-period changes.

## [0.5.0] — 2026-09-11

### Added

- Rename saved runs from the selected map activity or run details, with whitespace trimming and 1–100 character validation.
- Localized Morning Run, Afternoon Run, Evening Run and Night Run defaults for new GPX/FIT/TCX imports, including batch review. Missing timestamps use Run.
- Preserve automatic-name categories and custom titles through backups and Recently deleted recovery.

### Behavior

- Use the first valid GPS timestamp in the importing device’s local timezone, and persist its time-of-day category.
- Automatic titles follow the UI language; custom and previously saved titles retain their text.
- Renaming preserves IDs, timestamps, duplicate identity, raw routes and derived geometry. Geometry rules remain at version 0.4.

### Validation

- Automated coverage for period boundaries, missing timestamps, localization, all import formats, rename persistence, duplicate identity, recovery and backup compatibility.
- Browser checks for validation, refresh persistence, language switching, mobile layout and batch default titles.

## [0.4.0] — 2026-09-10

### Changed

- Evaluate enclosed areas across all recorded sections of one activity instead of treating every file segment as a separate run. Existing shared edges can complete a boundary.
- Automatically connect endpoint gaps up to approximately 30 m to nearby recorded sections, without changing raw GPS, timestamps, recorded distance or duplicate identity. Larger missing stretches remain unconnected.
- Remove recording-break markers from the primary map and keep useful recording-quality explanations in details.
- Recalculate earlier saved geometry on load.

### Added

- Direct deletion from a selected run on the map.
- City-scoped multi-selection and batch deletion with a count/name confirmation.
- Persistent Recently deleted recovery, with map recalculation and duplicate-safe restore.

### Validation

- Regression coverage for short gaps, large gaps, boundaries supplied by other sections, original-point preservation, old-record migration, batch deletion, recovery and duplicates.
- Desktop/mobile browser checks and production packaging validation.

## [0.3.0] — 2026-09-10

### Added

- City filtering across the map, activity list and statistics. Start in the latest run’s city, remember manual choices, and offer All cities.
- Offline GeoNames city suggestions and editable city labels during import and in saved activity details, preserved in backups.
- Orange recording-break markers and clearer explanations of enclosed-area fill.

### Fixed

- Adjacent loops sharing a boundary could lose one interior after a smaller loop consumed part of the traversal chain. Extract all bounded faces from each complete continuous track before the near-return pass.
- Recalculate older saved activities with v0.3 geometry without changing IDs or import fingerprints.

### Validation

- 38 automated tests cover city defaults, same-day run ordering, correction/backup, shared-boundary loops in both directions, segment isolation, imports, persistence and batch limits.
- TypeScript, production build and four Sites packaging tests pass.

## 0.2.0 — 2026-09-10

### Added

- GPX/FIT/TCX batch import with unlimited file count and a 50 MB combined size limit.
- Per-file progress and review, editable names/dates, duplicate skipping, and isolated format errors. Valid runs save in one transaction.
- FIT activity decoding, checksum validation and pause handling; TCX lap/track support.
- Persistence, deletion and backup restoration for all three formats.
- Public-path Beijing Olympic Forest Park South and North example route and reproducible sample files.
- English light/dark product screenshots and route provenance.

### Changed

- Primary statistics now show distance and explored area; map controls use everyday running terms.
- Connected loops and exact retraced connector paths preserve both park interiors without multiplying overlap.
- Duplicate comparison tolerates FIT coordinate encoding precision for identical timestamped point sequences.
- Existing v0.1 records retain their IDs and metadata while derived geometry is refreshed on load.
- Backup restore allows 50 MB and 1,000,000 points, without an activity-count cap.

### Known limits

- Personal local-only prototype; no watch sync or multiplayer.
- Each activity is limited to 50,000 points and 150 km; a FIT/TCX file must represent a single recorded run.
- Differently resampled exports can still require manual duplicate review.
- Real watch exports and phone installation/offline behavior still need pilot testing.

## 0.1.0 — 2026-09-09

First playable personal running map for Web/PWA.

### Added

- Responsive map and run history using the selected Familiar routes design.
- Simplified Chinese/English with browser-language detection and manual override.
- Light, dark, and system themes across both interface and map.
- Synthetic sample activities, separate from personal records.
- GPX import, preview, editable name/date, and local save.
- Visited and loop-influence H3 layers with disjoint unique cell counts.
- Track-gap handling and exact normalized activity deduplication.
- Local record deletion, JSON backup export, and validated merge restore.
- PWA metadata, icons, and production application-shell caching.
- English product brief, rules, architecture, roadmap, and deployment notes.

### Known limits

- Personal, local-only prototype; no multiplayer scores or watch sync.
- GPX only, up to 10 MB / 50,000 points / 150 km per activity.
- Loop detection is heuristic and needs validation with real running records.
- Offline activity access requires a prior production visit; the online basemap requires network access.
- Real phone installation and long-term storage behavior need pilot validation.
