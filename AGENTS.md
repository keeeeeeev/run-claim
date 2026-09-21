# Prototype Instructions

Run the local server yourself and open the preview in the browser available to this environment. Do not give the user server-start instructions when you can run it.

Before making substantial visual changes, use the Product Design plugin's `get-context` skill when the visual source is unclear or no longer matches the current goal. When the user gives durable prototype-specific design feedback, preferences, or decisions, record them in `AGENTS.md`.

When implementing from a selected generated mock, treat that image as the source of truth for layout, component anatomy, density, spacing, color, typography, visible content, and hierarchy.

Build app UI in `src/`. Keep `.openai/hosting.json`, `worker/index.js`, `scripts/prepare-sites-build.mjs`, and `tests/sites-worker.test.mjs` intact so the same local prototype can be handed to Sites. Before a Sites handoff, run `npm run build` and `npm run test:sites`; the build must leave `dist/client/index.html`, `dist/server/index.js`, and `dist/.openai/hosting.json`.

## Run & Claim decisions

- Use the selected Familiar routes layout, with `docs/design/light-reference.png` and `docs/design/dark-reference.png` as visual references.
- Product UI: Simplified Chinese and English. Default to the first supported browser language; remember manual choices.
- Theme: light, dark, or system (default). Both the map and interface must switch together.
- All repository documentation, descriptions, release notes, and commit messages use English.
- v0.1 is a personal GPX/FIT/TCX-powered map. Do not imply multiplayer control, scores, automatic watch sync, or permanent property ownership.
- Keep sample data separate from personal records. Never commit private GPX/FIT/TCX files.
- Validate geometry, duplicate import, persistence, and backup behavior when changing core data logic.

- GitHub product screenshots must show the English UI. Use the Beijing Olympic Forest Park south + north park classic route, based on public path geometry, for the lead screenshot.
- Keep H3/cell-count terminology out of the primary UI. Explain running routes and explored areas in everyday language.
- Support GPX, FIT, and TCX imports, including persistence, deletion, backups, and clear format-specific errors.

- Allow multi-file GPX/FIT/TCX import with no file-count cap and a 50 MiB (50 × 1024 × 1024 bytes) combined limit per batch. Review individual failures and duplicates before saving valid runs.

- City filtering applies to the map, visible totals and activity history. Default to the most recent run's city; remember manual city/all-city selection. Keep sample and personal preferences separate. Infer cities locally from public data, allow correction, and preserve city metadata in backups.
- Enclosed areas are evaluated from all recorded sections within one activity, including shared boundaries and crossings. File segmentation alone must not exclude an already enclosed area. Automatically bridge endpoint gaps up to approximately 30 m within that activity; do not invent longer missing stretches or new enclosures between separate activities. Preserve raw GPS and recorded distance. Recompute derived geometry on version upgrades.
- Keep technical recording-break markers off the primary map. Put useful quality explanations in import/detail views.
- Provide direct single-run deletion and city-scoped multi-select deletion with an explicit count/name review. Keep deletions recoverable in Recently deleted; recalculate coverage and skip duplicate restores.

- Saved personal runs can be renamed. New GPX/FIT/TCX imports default to a bilingual time-of-day title from the first valid track timestamp in the importing device’s local time zone (05:00–11:59 morning, 12:00–16:59 afternoon, 17:00–21:59 evening, otherwise night). Missing time falls back to Run. Persist the automatic title category; manual names and all existing names are preserved. Backups and recovery retain naming mode.

- v0.6 makes repeated runs visible on the Familiar map. Default to the last 30 local calendar dates (today plus 29 days), with an All time option through today; sample data uses its labeled reference date. Filter by city before aggregation. Count each active run once per location, with independent route-passage and enclosed-area counts; repeated laps in one recording and duplicate imports do not multiply visits. Keep unique explored area unchanged.
- Use four frequency bands (1, 2–3, 4–7, 8+) with light-to-deep blues in light mode and dim-to-bright blues in dark mode. Include a numerical legend, clickable place details and a keyboard-accessible most-revisited-place action. Single-run and import previews retain ordinary route/area rendering. No competitive score, ownership, automatic route matching or cross-activity enclosure is implied. Recompute aggregates from active records after import, deletion, recovery, city/period changes and local date rollover; backups store original activity data only.

- v0.7A adds a separately labeled local competition lab with test participants A/B/C. These are not accounts, authentication or cross-device synchronization. Existing records resolve to A. Imports choose a participant before duplicate detection; duplicate checks, personal maps, history and recovery are participant-scoped. Backups preserve all participant assignments and original active records.
- Rename Familiar map to My map and provide a prominent Back to my map action on single-run views. Superseding the earlier all-city map decision: maps show one city; Activities retains an independent All cities filter. Old all-city map preferences resolve to the most recent run city.
- The competition lab, unlike the personal frequency map, shows experimental contributions and leading participants. Use blue/orange/purple for A/B/C and neutral gray for ties. Aggregate within one city and the observation date plus 29 preceding calendar dates. Each run contributes at most once per location: direct passage 10 points; enclosure min(3, 3 / total enclosed area in square kilometres). Highest total leads, exact ties remain neutral. These constants are provisional and do not imply permanent ownership, anti-cheat or a validated ranking.
- Provide a transient public Olympic Forest Park large-loop 4-session / small-loop 20-session scenario, imported-record mode, observation-date replay and accessible exact contribution details. Competitive map rendering uses aggregate areas only, without raw route lines or precise start timestamps. This is a UI boundary, not access control between local profiles. Preserve the personal frequency map and all existing geometry rules. Online accounts and backend work remain v0.7B.

- v0.7A.2 Claim core supersedes activity-wide enclosure dilution. Analysis exposes independently scored faces with local IDs, geodesic polygon area in km² and interior cells. Exact noded faces are authoritative, including holes; near-return recovery adds only uncovered cells. Face area is measured before removing route-footprint cells. Within one activity, overlapping faces contribute the maximum once per location, and direct passage takes precedence. Legacy loop counts are not face identities.
- Claim parameters are validated experimental input (default direct 10, interior maximum 3, reference area 1 km²), with direct strictly above interior maximum. Keep the 30-local-calendar-date window fixed for this task. Provide ten deterministic synthetic scenarios plus the public Olympic example, and a minimal Lab-only apply/reset interface; further Lab UX belongs to task 2.
- Recompute missing/older face caches from raw tracks on load and recovery. Preserve v0.4 activity identity, raw GPS, naming, participant, city and recorded distance. Backups omit face caches and recompute them on restore. Never use an activity-wide area as a fallback denominator for Claim scoring.

- v0.7A.3 Lab interaction: provide bilingual observation guides and accessible representative-location shortcuts for synthetic scenarios. Clearly distinguish unapplied parameter edits from active values; preserve the selected location on parameter changes and explain leads, ties and contribution totals. Guides describe what to inspect, not automatic pass/fail results. Keep core Claim geometry and scoring unchanged for this UI iteration.

- v0.7A.4 shared contribution model: retain every effective participant’s score and precise share at each location; the highest contributor is only the current leader, and exact ties remain ties. Preserve existing Claim weights, per-activity counting and 30-day window. Display simple whole percentages without hiding tiny positive participation. Task 1 exposes the model and Lab validation; ordinary Territory UX, conditional near-lead hints and filters belong to task 2. Do not add accounts, social roles, levels or defensive reminders.

- v0.7A.5 ordinary Territory UX: use My map / Territory / Activities navigation and only All / Mine / Within reach territory filters. Mine includes all positive participation; own leads are stronger, others are subdued. Hide scores, weights, H3 and scenarios from this view; Lab remains in Preferences. Details show current lead, share and up to three local participants. Only show a one-more-run hint with at least 20% share and a strict projected lead after one new direct passage, holding other contributions fixed. No defensive alerts, roles, levels, rankings or online sharing.
- Successful imports show recent territory changes as areas (new participation, increased share, new leads) and link to Mine; never count H3 cells as named regions. Ordinary Olympic demo uses four large and five small sessions to demonstrate near leads; Lab's original 4/20 scenario is unchanged.

- v0.7A.6 UX cleanup: exactly one responsive primary navigation (我的地图 / 领地 / 活动; My Map / Territory / Activities), no in-page mode switch. Ordinary views/imports always use the existing personal A identity; persisted Lab identity remains separate. Participant pickers and ownership labels only appear in Lab flows; preserve all existing assignments and Lab record management.
- Territory cards show the share list once, with optional canLead hint and runner count at the bottom; absent participation gets only a short sentence. Upload feedback shows new participation/new lead areas, a sentence for strengthened existing contribution (including unchanged 100% shares), or a saved/no-recent-change state linked back to My Map. Never display share-increase area to ordinary users. Do not add gameplay after this cleanup; proceed to user testing.

- v0.7A.7-T1 activity map: preserve all recorded GPS sections, including internal routes, above a uniform pale enclosed-area fill. Dissolve display cell edges and hide activity footprint grids; never render scoring-face borders. Keep Claim, coverage, frequency and Territory semantics unchanged. Single-activity fit bounds include every recorded section and use narrow-screen-safe padding.

- v0.7A.7-T2 My Map supersedes the earlier frequency bands: use 1, 2–4, 5–9, 10+ from shared thresholds for map colors and legend. Keep exact counts and aggregation unchanged. Default to a compact color scale and one Layers & details disclosure containing route/area checkboxes, explanations and the most-revisited action. Hide low-zoom cell borders; allow only faint high-zoom borders. Activity and Territory rendering remain independent.

- v0.7A.7-T3 Territory display consumes existing totalScore only: leader color plus bounded opacity (0.22 + 0.6 × total / (total + direct)). This is display-only, stable across filters and viewport changes; Mine retains subdued non-leading participation. Hide historical route/start overlays and low-zoom cell seams; retain faint close-zoom borders. Do not change Claim aggregation, shares, filters or Lab rendering.

- v0.7A.7-T4 integration: consolidate package version to 0.7.0-alpha.7, preserve historical incremental release tags, and identify the integrated source with v0.7.0-alpha.7-integration. Restore default visible layers when switching map types. No new gameplay after integration; prioritize a small external runner pilot for comprehension and repeat importing.

- v0.7A.8 Smooth Layered Territory supersedes continuous opacity: display bands use totalScore/direct <1, 1–<3, >=3, with fixed opacity 0.28/0.50/0.76. Group by winner and band, dissolve adjacent H3 cells, and smooth shared display boundaries with an 8 m displacement cap and geometry validity checks. Preserve holes, islands, raw H3 click lookup and Claim data. Never show Territory cell borders at any zoom; Lab remains unchanged. Preserve existing alpha.8 historical tag; publish this build as alpha.8-smooth.

- Contour refinement: ordinary Territory must have visibly rounded outer edges, not merely hidden hex borders. Use stronger shared contour relaxation without per-point clipping, then round residual joins. Keep tiny isolated rings at scale, preserve topology and three display bands. This supersedes the earlier 8 m cap: shared relaxation stops before a pass exceeds 30 m, with final corner rounding. Raw Claim and click lookup remain unchanged.

- Activity fill refinement: render accepted exact GPS enclosures continuously to their route boundaries, including beneath internal real tracks. Dissolve adjacent faces without outlines; do not use the scoring interior cell inset as the visual boundary. Preserve accepted near-return fallback coverage, raw GPS and all area/Claim calculations.

- v0.7A.8.2 My Map: group route and enclosure separately by unchanged frequency bands, dissolve cells and reuse shared boundary smoothing per layer. Use uniform 0.90 fill opacity and existing frequency colors; never show grid/band outlines or historical route strokes on the frequency map. Original cells remain authoritative for exact lookup, counts and coverage.

- v0.7A.8.3-T1: prepare all My Map route/enclosure bands jointly in one shared display graph before splitting output into independently toggleable layers. Reuse displayGeometry.ts for Territory and My Map; toggles never change preparation. Preserve raw counts, real holes and islands. Do not add small-hole cleanup or masking strokes.

- v0.7A.8.3-T2: only fill enclosed gaps in the union of My Map display layers below 0.75 of the average resolution-11 cell area and a 150 m diagonal span. Assign each patch to the lowest adjacent band, retaining its semantic layer. Keep open gaps, larger holes and islands; do not change raw coverage or exact lookup. A 0.1 GeoJSON rendering tolerance avoids excessive tessellation vertices; this is separate from geographic cleanup thresholds. Private FIT regression inputs and screenshots stay local.

- v0.7A.8.4 My Map: render a cached dissolved/smoothed underlay from the union of currently visible raw route/enclosure coverage. Both switches off yields no base. Use the existing band-0 color at 0.9 opacity; omit band-0 overlays and render higher bands opaquely for stable colors. Preserve holes, islands and original counts; do not expand cleanup thresholds.

- v0.7A.9 supersedes ordinary frequency/strength visuals: My Map uses only unified blue visible coverage and compact layer controls; frequency counts stay in place details, with no scale or frequency-mode button. Territory groups only by winner, at uniform opacity across all filters. Preserve exact counts, Claim, shares, canLead, ties and Lab. Activity is unchanged.
