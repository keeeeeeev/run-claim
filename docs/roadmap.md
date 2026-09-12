# Roadmap

## v0.1 — first playable personal map

Goal: import a real running track and understand what it changes.

Deliverables: GPX preview, map layers, unique cells, local history, backup, bilingual UI, matching light/dark themes, and a PWA shell.

Release gate: geometry tests pass, the primary browser flow works, desktop/mobile layouts have been inspected, and known limitations are documented.

## v0.2 — validate geometry with real runs

Use consented tracks from the creator and a small pilot. Collect examples of a straight return, a park loop, nested loops, a figure-eight, a stadium session, and missing-GPS sections. Review precision, simplify error explanations, and tune the grid and loop thresholds. FIT and TCX support shipped in v0.2, including mixed-format batches. Validate additional real watch exports during the pilot.

Keep competitive weights explicitly experimental until geometry cases and pilot behavior are explainable on the map.

## v0.3–v0.5 — personal record management (shipped)

City filtering, segmented/shared-boundary enclosures, recoverable batch deletion, saved-run renaming and localized time-of-day default titles.

## v0.6 — familiar routes (shipped)

Validate whether repeated familiar runs make the personal map more meaningful. Show independent passage/enclosure frequencies in the last 30 days or all history, with numerical color bands, exact spot details and stable unique area. Keep the original activity model as the source of truth. Named route matching and cumulative distance assigned to specific road segments need a separate model and are not claimed by this release.

## v0.7A — local competition lab (alpha)

Three local participants, import assignment, participant-scoped records, single-city competitive maps, a 30-day replay window, explicit ties and experimental direct/interior contributions. Validate the large-loop four-session versus small-loop twenty-session scenario before investing in backend infrastructure. Inspect contributions rather than assuming the colors prove good balance.

## v0.7A.2 — Claim core (task 1)

Independent face areas/cells, maximum-once overlap scoring, validated experimental parameters, ten synthetic regression scenarios and safe legacy/backup reconstruction. Basic scenario and apply/reset controls are available for verification; task 2 can refine Lab explanations and presentation. The acceptance gate is that a small loop in a mixed-size activity keeps its independent influence.

## v0.7B — small online pilot (next)

Add accounts, a hosted activity database and authenticated file processing only after reviewing the simulation. Each runner uploads and manages their own records. Define access rules, location privacy, aggregate visibility, deletion and backup behavior before sharing any data. A backend such as Supabase is a candidate, not a current integration. Real multi-device testing and service costs must be established before launch.

## Later — retain and connect

- Small teams with meaningful individual contributions.
- Route titles and place-based training recognition.
- Watch/platform synchronization after validating current API policies and access.
- Shoe-brand projections and opt-in events.
- Separate or normalized support for other sports.

An attractive mock, an installed PWA, or a large area count alone does not justify any of these expansions.
