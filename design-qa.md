# Design QA — v0.7.0-alpha.6

Reviewed result: passed for Claim task 1. Further Lab presentation work remains task 2.

## v0.7A.2 core verification — 2026-09-12

- 76 tests pass across nine files, including the ten standard synthetic scenarios. Core acceptance: the small face of a mixed-size activity receives 3 points independently, while the large interior receives approximately 0.62. Browser clicks confirmed these exact displayed results in scenario 05.
- Applying 10 / 2 / 0.5 changed the same small interior to 2.00 points. Direct 1 with interior maximum 2 was rejected without applying invalid rules. Reset restored 10 / 3 / 1. Advancing scenario 10 by one day expired A's contribution and left B leading.
- Regression coverage includes per-face membership and area, exact overlap decomposition, maximum-once scoring, direct precedence, figure-eight, out-and-back plus loop, equal distance but different sessions/days, ties, day-31 expiry, short-gap repair, long gaps, no cross-activity enclosure, and unchanged footprint unions.
- Legacy load and recovery rebuild missing faces; v0.4 raw tracks, recorded distance, names and identities remain unchanged. Backup tests verify that face caches are omitted and forged caches are ignored on restore. GPX, FIT and TCX imports all produce face coverage matching their interior union. Earlier duplicate, naming, city and persistence regressions remain green.
- Basic Lab controls reuse existing layout styles. Chinese 390 × 844 layout has document/scroll widths of 390. No substantial visual redesign was attempted in task 1. Product screenshots below remain from v0.7A unless labeled otherwise.
- TypeScript, production build and four Sites packaging checks pass. Production preview confirmed v0.7A.2 after service-worker activation and opened scenario 05. The existing large-bundle warning remains. Experimental balance, noisy GPS edge cases and physical-device PWA behavior remain pilot work; this release does not add accounts or shared storage.

## Archived v0.7A verification

Reviewed result: passed for the tested local competition and navigation flows.

## v0.7A verification — 2026-09-11

- Compared English desktop My map screenshots at 1440 × 1100 with both selected references in one combined image. The list-left/map-right composition and light/dark themes remain. Profile/mode controls and real public South + North Park geometry are intentional functional additions. Updated English README screenshots and added the local competition scenario screenshot. No private GPS screenshots are committed.
- Scenario totals show A with 4 sessions / 4 active days and B with 20 / 20. A leads 1.10 km² and B 1.54 km². The accessible contested-spot action shows 40 direct-passage points for A versus 200 for B. Advancing 30 days clears all contributions and disables the detail action; returning to today restores them.
- Imported-data mode correctly included A and B while excluding future-dated runs. A GPX/TCX batch assigned to B reported one ready file and one within-batch duplicate, even though A already had the matching public route. Saving and reload retained B's record and selected identity. Deleting that QA record left A's eight existing QA records unchanged; the B record remains recoverable.
- Activities retained All cities. Opening a Shanghai QA record selected its city and showed Back to my map. That action restored the city aggregate. A participant without records showed an empty map and no-city state.
- Chinese mobile layout tested at 390 × 844: document width and scroll width both 390. Map appears before summaries. Contribution table, legend, zoom/fit and bottom navigation remain readable and usable without horizontal overflow.
- 66 automated tests pass. New tests cover direct/interior weights, area dilution, independent-session counts, active days, ties, calendar expiry, aggregate-only GeoJSON, legacy participant fallback, cross-participant duplicate scope, persistence/backup/recovery and map/history city selection.
- TypeScript and production build pass; all four Sites packaging checks pass. The production preview loaded v0.7A after service-worker activation and displayed the Chinese competition scenario. Existing bundle-size warning remains. Physical-device installation/offline behavior, watch-export variation and experimental score balance remain pilot checks. Profiles are local simulation identities, not authentication or access control; no online multiplayer is implied.

## Archived v0.6 verification

Reviewed result: passed for the tested Familiar map flows.

## v0.6 verification — 2026-09-11

- Compared the English 1440 × 1024 public Olympic Forest Park sample with both selected references in the same input: `artifacts/qa/v06-compare-light.png` and `v06-compare-dark.png`. Period controls, numerical frequency legend and stronger repeat fill are intentional additions to the existing Familiar routes composition. Header, list, map, footer and both park outlines fit. No new actionable P0/P1/P2 findings in these comparisons.
- Inspected light-to-deep and dim-to-bright frequency colors. Clicked South Park's interior and confirmed 0 route passages / 8 enclosures, then North Park's interior and confirmed 1 enclosure. This matches the visible contrast. Exact counts are available beyond the 8+ color band.
- Last 30 days shows 9 fictional runs and 48.83 km; All time shows 10 runs and 53.93 km. Unique explored area stays 2.65 km². The most-revisited route spot changes from 9 to 10 passages. Changing periods clears stale location details.
- Chinese mobile view tested at 390 × 844 with document and scroll widths both 390. The map appears before the activity list; period buttons, numerical legend and location details are usable without horizontal overflow. Evidence: `artifacts/qa/v06-mobile-dark.jpg`.
- 58 tests pass, including calendar boundaries, local-day calculation, deleted/future/duplicate-ID exclusion, city scope, empty results, separate route/enclosure counts, repeated-session area stability, soft deletion/recovery and backup reconstruction. Existing import, geometry and naming tests remain green.
- TypeScript and production build pass, with all four Sites packaging checks passing. The existing large-bundle warning remains. Verified the updated v0.6 production preview after service worker activation.
- Frequency aggregation, controls and spot/legend presentation are separate modules. No private GPS files were used for screenshots or committed. This release counts activities per location, not laps, named route identities or competitive control. Physical-device PWA behavior, real-watch export variation and GPS-related neighboring-location noise remain pilot checks.

## Archived v0.5 verification

Reviewed result: passed for the tested naming flows.

## v0.5 verification — 2026-09-11

- Renamed a synthetic saved record, verified blank-name validation, refreshed the page and confirmed the new title persisted. Switched English to Chinese and confirmed the custom title stayed verbatim. Restored the fixture's original title afterward; no real user activity was edited.
- Imported two synthetic GPX fixtures in one batch, starting at 06:30 and 18:30 in the device timezone. Chinese review showed 晨跑 and 夜跑. Saved both, switched to English, refreshed and confirmed Morning Run and Evening Run. Existing record titles remained unchanged.
- Reviewed the Chinese rename dialog at 390 × 844. Input, explanation and both actions fit; document and scroll widths both equal 390. Evidence: `artifacts/qa/v05-mobile-rename.png`.
- Compared the English public Olympic Forest Park South + North sample with both selected references in the same input, using `artifacts/qa/v05-compare-light.png` and `v05-compare-dark.png` at 1440 × 1024 per side. City selection, English copy and real route geometry remain intentional adaptations. List/map composition, footer visibility, complete route and both themes remain intact; no new actionable P0/P1/P2 visual findings.
- Updated both README screenshots using the English v0.5 interface and public sample data.
- 51 automated tests pass, covering naming boundaries, missing timestamps, GPX/FIT/TCX defaults, legacy/custom names, rename persistence, unchanged identity/geometry, deletion/recovery and backups, alongside existing import and geometry checks. TypeScript, production build and all four Sites packaging checks pass.
- Verified v0.5 on the production preview after the service worker update. The existing large-bundle warning remains. Time-of-day defaults use the importing device timezone, not a geographical lookup of the run's timezone; real watch exports and physical-device PWA behavior remain pilot checks.

## Archived v0.4 verification

Reviewed result: passed for the tested geometry and deletion flows. The original user activity was not available; screenshot-specific geometry is not claimed as verified.

## v0.4 verification — 2026-09-10

- User-directed change: remove recording-break markers, tolerate small gaps, count boundaries supplied by multiple file sections of one run, and add direct/batch deletion.
- Compared the English desktop sample against both selected references in the same input (`artifacts/qa/v04-compare-light.png` and `v04-compare-dark.png`). Captures are 1440 × 1024 and use the public Olympic Forest Park South + North route. City selection and everyday area labels remain intentional reference adaptations. The list/map composition, footer, theme colors and complete route remain intact; no new actionable P0/P1/P2 visual findings.
- Updated both README screenshots to v0.4. The existing segmented-rectangle fixture now displays 0.53 km² explored area, versus 0.12 km² in v0.3, with its interior filled and no recording-break markers. Recorded distance remains 2.82 km. Evidence: `artifacts/qa/v04-segmented-fill.jpg`. The preview was cancelled.
- Browser batch selection selected two named Beijing test runs, reviewed an explicit two-record confirmation, and moved them to Recently deleted. Beijing counts changed from five to three. After reload, both records remained recoverable; Restore all restored them and emptied the recovery list.
- Mobile bulk selection was reviewed at 390 × 844. Document and scroll widths both equal 390. Select all selected the five Beijing records; switching to Shanghai cleared selection and disabled deletion with zero selected. Evidence: `artifacts/qa/v04-mobile-bulk.jpg`. No real user records were removed.
- 45 tests pass, including 10 m repairs, unbridged 100 m gaps, boundaries covered by other recorded sections, unchanged raw geometry/distance/identity, v0.3 migration, batch deletion, recovery and duplicate-safe restore. TypeScript, production build and four Sites packaging checks pass.
- Remaining limits: approximate endpoint repair can differ from a runner's actual path; no map matching is claimed. Separate activities do not create new joint enclosures. Deleted records stay in local storage until site data is cleared; active backups exclude them. Real watch exports, physical-device PWA behavior and the user's original screenshot case remain pilot checks.

## Archived v0.3 verification

Reviewed result: passed for the tested desktop/mobile flows. The user's original activity was not available; its exact missing-fill cause is not confirmed from the screenshot alone.

## v0.3 verification — 2026-09-10

- Added the requested city selector while preserving the Familiar routes composition and semantic theme tokens. The city row is an intentional addition to the selected reference.
- Compared each reference and implementation together in `artifacts/qa/v03-compare-light.png` and `v03-compare-dark.png`, normalized to equal canvases. English desktop captures are 1440 × 1024; public Olympic Forest Park South + North remains the lead example. Initial comparison showed the footer outside the frame. Reduced desktop list/summary spacing and bounded the list height; final footer bottom is 1016.6 px and both themes fit. No remaining actionable P0/P1/P2 visual findings in these comparisons.
- Updated `docs/design/preview-light.jpg` and `preview-dark.jpg` from the working application. Mobile 390 × 844 checks found document and scroll widths both 390. Evidence: `artifacts/qa/v03-mobile-light.jpg` and `v03-mobile-dark.jpg`.
- Imported synthetic Beijing and Shanghai GPX files together. Both cities were suggested correctly; saving opened the later Shanghai activity's city. Beijing filtered five saved activities; All cities showed six in history. A manual Beijing selection survived reload, and changing Shanghai to a custom city survived reload. Selecting a record now preserves the current filter instead of unexpectedly narrowing All cities.
- The synthetic shared-boundary regression fills both adjacent interiors (1.06 km² combined explored area). Evidence: `artifacts/qa/v03-shared-boundary.jpg`. Tests also cover reverse traversal and segment isolation.
- A two-segment rectangle preview shows route coverage only, orange recording-break markers and an explanation; it does not invent an enclosure across the break. Evidence: `artifacts/qa/v03-recording-break.jpg`. The preview was cancelled.
- 38 automated tests pass, including all prior import/batch/persistence checks and new city/default/time-order/backup/geometry cases. TypeScript and production build pass; four Sites packaging tests pass. The main bundle still triggers Vite's size warning; city matching is local and adds catalog weight.
- No private activity files were used or committed. Actual GPS drift, the user's original track, physical phone installation and native backup downloads remain pilot validation items.

## Archived v0.2 verification

Final result: passed for the reviewed desktop and mobile UI.

## v0.2 verification — 2026-09-10

- User-directed changes: English GitHub screenshots; public Olympic Forest Park South and North route; everyday route/area labels; GPX/FIT/TCX support; unlimited file-count batches with a combined 50 MB limit. These intentionally supersede the reference image's labels, example geometry and illustrative cell counts.
- Compared the selected light and dark references alongside the new 1440 × 1024 implementation in `artifacts/qa/v02-compare-light.png` and `v02-compare-dark.png`. The original references were normalized from 1487 × 1058 to 1440 × 1024. Both sides show the first sample and no dialog; implementation copy is intentionally English.
- Preserved the list-left/map-right composition, header and footer alignment, selected row, typography hierarchy and light/dark tokens. Full route names fit the desktop list. The real two-park outline and calculated 10.76 km / 2.65 km² replace illustrative map content. No remaining actionable P0/P1/P2 visual findings in these comparisons.
- English screenshots: `docs/design/preview-light.jpg` and `preview-dark.jpg`. These were captured from the working UI, not generated mockups.
- Mobile 390 × 844 checked in both themes. Document and scroll widths both equal 390. Fixed route fitting when layout width changes; the complete two-park loop fits after a desktop/mobile transition. Evidence: `artifacts/qa/v02-mobile-light.jpg`, `v02-mobile-dark.jpg`.
- Mixed browser batch: FIT + duplicate GPX + a different-day TCX + broken TCX produced 2 ready / 1 duplicate / 1 unreadable. Saved the two valid records together, edited the FIT name, and verified both format labels and records after reload. Existing records remained intact.
- Mobile batch with an undated GPX and broken TCX displayed per-file warnings. Attempting to save without a date kept the dialog open and showed the required-date error inside the dialog. Cancelling made no persistence change. Evidence: `artifacts/qa/v02-mobile-batch.jpg`.
- `npm test`: 31 tests passed. Includes actual Garmin Encoder FIT bytes and CRC damage, TCX laps, pause boundaries, all-format backup reconstruction, 251 selected files, exact 50 MiB boundary and oversized-batch rejection before parsing, duplicate handling, undated records and legacy-geometry migration.
- TypeScript/production build and the four Sites packaging tests passed. FIT is loaded separately; Vite still reports a large main map bundle, an existing performance limitation.
- Production preview at `http://localhost:4188/` was updated from its previous cached release by leaving and reopening the origin after the new worker installed. The Chinese v0.2 interface and a binary FIT map preview were verified there.
- One aborted basemap request was logged during rapid language/theme changes in development; the final maps rendered. Physical phone installation, offline recovery, real watch exports and native backup download completion remain pilot checks described below. No personal activity files were used.

## Archived v0.1 verification

Final result: passed

This result covers the desktop implementation and responsive layout. It is not a claim that phone installation, offline recovery on physical devices, or real-world GPS accuracy has been validated.

## Visual truth and evidence

- Source: `docs/design/light-reference.png` and `docs/design/dark-reference.png` (1487 × 1058 pixels).
- Implementation: `http://localhost:4188/` (production build), with interaction testing on `http://localhost:4187/`.
- Desktop viewport: 1440 × 1024 CSS pixels. Captures: 1440 × 1024 pixels, normalized density 1:1.
- Source normalized to the same 1440 × 1024 canvas; the source's aspect ratio differs by less than 0.1%.
- State: Simplified Chinese, first synthetic forest run selected, separate light and dark themes, no modal.
- Final browser screenshots: `artifacts/qa/desktop-light-final.jpg`, `artifacts/qa/desktop-dark-final.jpg`.
- Combined same-input comparisons, reference on the left: `artifacts/qa/compare-light-final.png`, `artifacts/qa/compare-dark-final.png`.
- Additional evidence: `artifacts/qa/mobile-light.jpg`, `artifacts/qa/mobile-dark.jpg`, `artifacts/qa/import-dialog.jpg`, and `artifacts/qa/history.jpg`.
- Mobile viewport: 390 × 844 CSS pixels; captures at the same pixel dimensions. No horizontal overflow (document width and scroll width both 390).
- Evidence lives locally in the ignored `artifacts/qa` directory. Only synthetic activity data was used. The README screenshot is a copy of the final light capture.

## Comparison history

1. Initial light comparison (`artifacts/qa/compare-light.png`) found P2 drift: the route list was too narrow, type hierarchy was undersized, the footer fell below the intended frame, and the basemap water/park colors were too gray. Result at that point: blocked.
2. Widened the sidebar to 408 px, adjusted heading and route type sizes, reduced vertical space and map height, and applied corresponding light/dark water, land, and building colors to real vector layers.
3. Re-captured and inspected both final combined comparisons. The main proportions, header/list/map hierarchy, selected-row anatomy, spacing, theme contrast, and footer now preserve the selected direction. No remaining actionable P0/P1/P2 visual findings.

The earlier blank-map issue was separately fixed by using an explicit MapLibre worker asset and rebuilding the dependency cache; it is runtime troubleshooting, not counted as a visual QA iteration.

## Required fidelity surfaces

| Surface                 | Assessment                                                                                                                                                                                                                                                                                                           |
| ----------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Typography              | DM Sans and Noto Sans SC with system fallbacks maintain the selected sans-serif hierarchy. Chinese title wraps to two lines on mobile; desktop title stays on one line. Long record names truncate in the list and remain available in details. Exact generated letterforms and antialiasing remain a P3 difference. |
| Spacing and layout      | Desktop uses the chosen list-left/map-right arrangement. Header, selection accent, statistics divider, map legend, and footer are present. Mobile places the map first and exposes a persistent bottom navigation.                                                                                                   |
| Colors and tokens       | White/blue light theme and navy/blue dark theme share semantic tokens. Actual map water and land colors change with the app. Deep visited cells and lighter loop influence remain distinct.                                                                                                                          |
| Image and asset quality | A live vector basemap and computed H3 geometry replace the mock's illustrative map. Phosphor supplies icons. No screenshot is used as interactive UI. Geometry is intentionally synthetic and clearly labeled.                                                                                                       |
| Copy and content        | Core headings and route names follow the selected direction. Distances and cells are calculated (5.02 km, 131 visited, 729 influenced), replacing the mock's illustrative numbers. Account-free/local-storage explanations and working settings are product-required additions.                                      |

The reference's exact lake outline, route silhouette, map labels, and cell count cannot be ground truth for the geometry engine. Actual provider geography, zoom-dependent label density, and H3 resolution determine these details. This is an explicit functional adaptation, not a pixel-identical map claim. Full-view combined comparisons were sufficient; the reviewed issues were composition and map treatment rather than unresolved detail defects.

## Functional verification

- GPX file chooser → preview → save succeeded using `public/samples/forest-loop.gpx` (4.02 km, 117 visited cells, 729 influence cells).
- Reload preserved the saved record; sample data remained separate.
- Re-importing the same file displayed the duplicate warning.
- Backup restore preview identified one new activity and merged it while preserving the original activity.
- History navigation and deletion confirmation/cancel worked. Actual database deletion and resulting map union were verified in an IndexedDB test.
- Language and theme selectors, map layer toggle, fit control, route selection, out-and-back metrics, rules modal, and mobile navigation were exercised.
- A fresh production origin selected Chinese automatically and followed the system's dark appearance; explicit light selection changed the app and map together.
- Production map rendered without console warnings or errors in the inspected log.
- `npm test`: 22 tests passed, including geometry, parsing, identity, backup recomputation, and persistent storage lifecycle.
- `npm run build`: passed, including TypeScript and generated PWA assets.
- `npm run test:sites`: 4 tests passed.

## Remaining release checks

- Export invokes a browser download, but the in-app browser did not deliver its download event or a verifiable saved file. Serialization is unit tested; verify the actual downloaded file in Safari/Chrome before relying on backups for a pilot.
- Test installation, service-worker activation, offline reopening, and storage pressure on actual iOS/Android devices over HTTPS. Manifest, icons, worker bundling, and app-shell precache were build-verified only.
- Test real watch-exported GPX and network access from intended users' locations. Current geometry is a documented loop heuristic.
- GitHub authentication and push status are reported separately; they do not determine visual acceptance.

## v0.7A.3 interaction verification — 2026-09-12

- Browser verified scenario guide navigation and representative-location inspection. Changing the interior maximum from 3 to 2 updates the same open location to 2.00; reset restores default values.
- At 390 × 844, the document has no horizontal overflow; contribution details scroll within the map and bottom navigation remains available.
- 78 automated tests pass, including parameter draft/apply/reset validation and inspection target coverage for all ten synthetic scenarios.

## v0.7A.4 shared contribution verification — 2026-09-12

- 82 tests pass, covering all seven shared-contribution acceptance criteria alongside geometry, import, persistence, duplicate and backup regressions. TypeScript, production build and four Sites packaging checks pass.
- Browser verified the public Olympic overlap: B remains leader at 83%, A retains 17%. English Lab details expose shares without changing map coloring.
- At 390 × 844, both page and contribution card have no horizontal overflow. The contribution table uses compact headings; rounding details remain expandable. The English Olympic Lab screenshot is updated.
- Core task only: ordinary Territory navigation, filters and near-lead hints remain task 2. No online sharing or storage migration.

## v0.7A.5 ordinary Territory verification — 2026-09-12

- 86 automated tests pass, including participation filters, conservative near-lead hints, real before/after import feedback, duplicate/expired records and ordinary details without Lab terms. Production build and four Sites packaging checks pass.
- Browser verified English and Chinese territory navigation, Mine, Within reach, accessible spot inspection and a 44% / 56% conditional hint using the public Olympic example. The original low-share 4/20 example produced an empty Within reach view as expected.
- 390 × 844 mobile view has no horizontal overflow. Dark-mode Chinese details show leader, shares and conditional hint within a scrollable card above bottom navigation. Desktop view keeps the map dominant and omits Lab controls.
- Updated the English public Olympic territory screenshot. Individual and batch save handlers feed the tested before/after aggregator; no private records were uploaded, modified or removed during this UI QA.

## v0.7A.6 UX cleanup verification — 2026-09-13

- 89 automated tests pass, including App-level ordinary/Lab picker isolation, three feedback outcomes, repeated solo contribution at 100% share, ordinary details and the existing import/storage/geometry suites. Production build and four Sites packaging checks pass.
- Browser verified 760px navigation with no in-page switch, ordinary import without participant selection, Lab B import retaining ownership selection, and return to ordinary import without that selector. No user records were uploaded or reassigned.
- English Olympic location details show Jamie / You shares once, followed by the conditional hint and a subdued runner count. Updated the English screenshot; checked Chinese dark-mode mobile layout.
- Ordinary identity remains the existing A data. B/C assignments stay intact and accessible through Lab record management. This release makes no claim that new users have passed the proposed ten-second comprehension test; that needs the external runner pilot.

## v0.7A.7-T1 — Activity map visual cleanup

- Display-only change: dissolve enclosed H3 cells into a MultiPolygon, hide activity cell borders and footprint shading, retain all GPS sections above the fill. Claim faces and source activity data are unchanged.
- Automated coverage: simple loop, real interior route, multiple faces, and out-and-back plus loop; verify original analysis remains unchanged and all GPS coordinates survive display conversion. Neighboring cells dissolve without internal rings.
- Browser checks: public Olympic Forest south + north activity in Chinese/light/desktop and English/dark/390px mobile. Continuous pale fill, clear route and full activity fit verified. No private activity data used.
- Validation: 94 tests passed; production build and 4 Sites packaging tests passed.

## v0.7A.7-T2 — My Map frequency cleanup

- Shared band thresholds now map 1 / 2–4 / 5–9 / 10+ to all legend and map colors. Exact counts remain unchanged. The earlier v0.6 band screenshots and notes above are historical.
- Default legend shows only the color message, scale and one closed Layers & details disclosure. Route/area checkboxes, the explanation and most-revisited action live inside it. Detailed route and enclosure counts remain in spot details.
- Low-zoom outlines and fill antialias seams are hidden; faint outlines appear only on close inspection. Resolution, unique/revisited area and frequency aggregation are unchanged.
- Browser verified layer off/on, most-revisited navigation, English light desktop and English dark mobile (390px). The compact legend stays inside the viewport. Bilingual legend/exact-detail rendering is covered by tests.
- Screenshots: [Light desktop](docs/design/my-map-light-desktop-alpha8.jpg), [Dark mobile](docs/design/my-map-dark-mobile-alpha8.jpg).
- Validation: 97 tests, production build and 4 Sites packaging tests passed.

## v0.7A.7-T3 — Territory aggregate result visuals

- Existing totalScore drives a fixed bounded opacity curve; existing winner determines hue. This consumes aggregation without modifying competition.ts, Claim rules, shares or canLead. Mine keeps non-leading participation at reduced opacity; filtering does not rescale accumulation.
- No GPS/start overlays in ordinary Territory. Adjacent cells have no low-zoom antialias seams or borders, with faint borders only at high zoom. Lab and Activity styles retain their previous behavior.
- Automated scenarios cover the same runner's large/frequent small loops, A/B leaders, ties, filtering, immutable source contributions and bounded opacity. Aggregate feature count depends on locations, not historical activity count.
- Browser checks: All/Mine/Within reach; near-lead details retain 56%/44% and the one-more-run hint. Light desktop and dark 390px mobile show clear continuous colored areas.
- Screenshots: [Light desktop](docs/design/territory-result-light-alpha9.jpg), [Dark mobile](docs/design/territory-result-dark-mobile-alpha9.jpg).
- Validation: 100 tests, production build and 4 Sites packaging tests passed.

## v0.7.0-alpha.7 integration — before external pilot

Scope: integration QA of T1/T2/T3; no new gameplay or Claim changes. Package version is consolidated to alpha.7. Historical alpha.7 (T1), alpha.8 (T2), alpha.9 (T3) tags remain unchanged; integrated source uses alpha.7-integration.

| Requested cases | Verification and outcome |
| --- | --- |
| 1–4: simple loop, out/back + loop, real interior route, multiple faces | Activity display fixtures preserve every recorded coordinate and unchanged analysis; dissolved cell display has no internal shared-cell outline. Public Olympic activity visually checked in T1 and integration. Synthetic cases are automated geometry/display checks, not external runner observation. |
| 5–8: 1, 2–4, 5–9, 10+ visits | All threshold values tested through the same GeoJSON band consumed by map color steps; exact counts retained. Compact legend verified in both languages. |
| 9–10: same-user nested loops; A/B nested loops | Public synthetic contribution scenarios verify local opacity differences, correct hues and immutable aggregation. Public A/B map checked in browser. |
| 11–12: Mine / Within reach | Non-leading participation retained; near-lead conditions and 56%/44% details verified. App-level transition regression checks all three map modes and both filters. |
| 13–18: desktop, 390×844, light/dark, Chinese/English | T1–T3 browser screenshots cover desktop/mobile and both themes. Bilingual component tests plus Chinese integration spot-check. No primary-view technical score terminology introduced. |

Integration finding: route/area toggles could carry from My Map into an Activity. Fixed by restoring default visible layers on map-type changes. Browser regression: turn off My Map route, open an activity, verify route toggle is pressed and the route is visible.

Validation: 100 tests passed, production build passed, all 4 Sites packaging tests passed. Existing import/backup/recovery, geometry, period and city tests remain green. No changes to competition.ts or territory.ts.

Engineering QA is complete; first-time comprehension is still a pilot hypothesis, not a usability-study result. Next run a small external runner pilot: observe unaided map explanation, first-file import, reaction to the resulting map and voluntary subsequent imports. Record confusion and failures before adding features. No further gameplay work is included.

## v0.7A.8 — Smooth Layered Territory

- Display-only aggregation groups current winners and fixed totalScore/direct bands: <1, 1–<3, >=3. Opacity is 0.28/0.50/0.76 (Mine still subdues non-leading participation). Adjacent cells dissolve into MultiPolygons; disconnected islands and holes remain distinct geometry.
- Shared boundary nodes are subdivided and relaxed together, with pinned junctions and an 8 m displacement cap. Geometry validation retains the last valid shared pass; narrow/degenerate geometry is not forcibly filled or deleted. Identical shared boundaries prevent independent smoothing cracks.
- Ordinary Territory never draws cell outlines, at any zoom. The display layer is cached per aggregate snapshot. Raw H3 click lookup, current leaders, shares, canLead, Claim aggregation, H3 resolution, Activity and My Map remain unchanged.
- Tests cover threshold edges (0.999/1/2.999/3), same-user large/small loops, A/B winners, ties, filtered bands, unchanged source aggregates, group reduction, shared hole boundaries, independent islands and input ordering. 102 tests passed, production build and all 4 Sites packaging checks passed.
- Browser: Chinese desktop; English light desktop and 390×844 dark mobile; All/Mine/Within reach; a close zoom view and the original 56%/44% near-lead details. No hex boundaries reappear on zoom. Real first-time runner comprehension still needs the external pilot.
- English screenshots: [Light](docs/design/smooth-territory-light.jpg), [Dark mobile](docs/design/smooth-territory-dark-mobile.jpg), [Close zoom](docs/design/smooth-closeup.jpg).
- Boundary position is cartographically approximate (up to 8 m); exact interaction continues to use the original cells, not the displaced contour. No new user-facing strength labels or gameplay were added.

## Rounded contour refinement

- Replaced pointwise displacement clipping (which retained angular joins) with stronger shared relaxation and final corner rounding. Stop a shared relaxation pass before displacement exceeds 30 m; preserve small isolated rings before rounding. Validity checks and pinned junctions remain.
- Added a corner-angle regression (largest contour turn below one quarter of the raw outline) and verified the ordinary 4-large/5-small-session demo, in addition to same-user repeated loops and hole/shared-edge tests.
- Desktop browser comparison confirms the outer contour is now curved rather than stair-stepped. Three-band fill and current-leader colors remain. [Updated English screenshot](docs/design/rounded-territory-contours.jpg).
- This supersedes the earlier 8 m display cap. Computation, coverage, shares and original H3 hit testing remain unchanged.

## Activity enclosure fill regression

- Exact simple loops, internal GPS crossings, multiple faces and out-and-back plus loop fixtures must fill to their actual outer boundary without internal holes or grid insets. Original analysis and GPS sections remain unchanged.
- A GPS loop without accepted enclosure coverage must not create a display enclosure. Accepted near-return coverage retains the existing cell fallback when exact faces cannot be reconstructed; this fallback can still have cell-shaped edges.
- Visually checked the English dark Olympic south + north example in the production preview: continuous pale fill meets the GPS route. The screenshot supplied by the user was not replayed from its private source track.

## My Map smooth solid fill (0.7A.8.2)

- Automated fixtures cover all four adjacent bands, one feature per band, separate route/enclosure output, retained holes and disconnected islands, and unchanged exact source counts. Existing period/city/recovery and shared geometry regressions remain in the suite.
- The display uses the existing bounded cartographic approximation; it does not add recorded coverage or alter click lookup. Polygon edges may differ slightly from raw query cells.
- Browser checks: English light desktop and dark 390 × 844 layouts, All time switching, enclosure toggle and most-revisited shortcut. Multi-city isolation is covered by the existing automated fixture; the public browser sample has one city.

## Shared My Map topology (0.7A.8.3-T1)

- Root cause: route and enclosure previously invoked the smoother separately. Both now share a single preparation pass, independent of layer visibility.
- Regressions compare shared ring coordinates and validate a single hole-free union with no extra overlap area for two/four-band partitions and a route/enclosure partition. Partially overlapping semantic layers retain a solid union. Existing hole/island and immutable-source tests remain active.
- No buffering, strokes, blur or small-hole filling is used. Territory keeps the same helper implementation through a compatibility re-export.

## Small gaps and real FIT (0.7A.8.3-T2)

- Automated: tiny closed holes, narrow closed slivers, above-threshold holes, exterior-connected gaps, conservative lower-band patches, immutable input and missing-cell exact lookup. Existing disconnected-island tests retained.
- All six specified FIT files were found locally and parsed successfully. Browser imports used 2, then 4, then 6 records; light/dark desktop, 390×844, both periods and route/enclosure toggles were exercised. Private screenshots remain under ignored output/playwright and are not repository assets.
- The real six-run map triggered excessive tessellation vertex warnings with zero GeoJSON tolerance. A 0.1 rendering tolerance removed those warnings in the checked view. Remaining open gaps or above-threshold holes are intentionally preserved; the cleanup is not a blanket promise of a hole-free map.
- Optional private check: set FIT_REGRESSION_DIR to the directory holding the six filenames and run npm test -- tests/real-fit-display.test.ts. Without that variable it is skipped.

## Coverage underlay (0.7A.8.4)

- The base is derived once per visible combination from raw coverage, rather than unioning already approximated bands and inheriting their seams. Cache lifetime follows the Familiarity object; theme, viewport and repeat toggles reuse geometry.
- Automated: four toggle combinations, cache identity, unchanged exact data, genuine hole and disconnected island preservation. Private FIT regression now includes three and six runs.
- Browser: three and six FIT records, light/dark desktop, 390×844, both periods, Route only, Enclosure only, both and neither. Both off leaves only basemap; single-layer views do not reveal hidden coverage. Frequency seams reveal the lowest-band blue. Private screenshots stay outside committed assets.

## Simplified map semantics (0.7A.9)

- My Map now renders only uniform blue visible coverage; no frequency overlays, scale or frequency explanation appear in the default controls. Exact route/enclosure counts remain in PlaceDetails.
- Real private FIT browser checks: three and six records, light/dark desktop, 390×844, 30-day/all-time and route/enclosure switches. The peak shortcut still displayed six route visits and zero enclosure visits for the inspected location.
- Territory groups only by winner with fixed opacity. Browser checks exercised Mine, Within reach and the Olympic example; Jamie 56% / You 44% and the one-more-run hint remained visible. Automated tests cover single-winner uniformity, A/B, ties and unchanged contribution/share data.
- Activity and Claim Lab rendering remain unchanged. Private screenshots stay in ignored local output. Earlier frequency/strength QA sections document historical behavior superseded by this iteration.
