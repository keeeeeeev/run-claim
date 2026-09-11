# Roadmap

## v0.1 — first playable personal map

Goal: import a real running track and understand what it changes.

Deliverables: GPX preview, map layers, unique cells, local history, backup, bilingual UI, matching light/dark themes, and a PWA shell.

Release gate: geometry tests pass, the primary browser flow works, desktop/mobile layouts have been inspected, and known limitations are documented.

## v0.2 — validate geometry with real runs

Use consented tracks from the creator and a small pilot. Collect examples of a straight return, a park loop, nested loops, a figure-eight, a stadium session, and missing-GPS sections. Review precision, simplify error explanations, and tune the grid and loop thresholds. FIT and TCX support shipped in v0.2, including mixed-format batches. Validate additional real watch exports during the pilot.

Do not choose competitive score weights until these cases are explainable on the map.

## v0.3–v0.5 — personal record management (shipped)

City filtering, segmented/shared-boundary enclosures, recoverable batch deletion, saved-run renaming and localized time-of-day default titles.

## v0.6 — familiar routes (shipped)

Validate whether repeated familiar runs make the personal map more meaningful. Show independent passage/enclosure frequencies in the last 30 days or all history, with numerical color bands, exact spot details and stable unique area. Keep the original activity model as the source of truth. Named route matching and cumulative distance assigned to specific road segments need a separate model and are not claimed by this release.

## v0.7 — limited shared control experiment

Introduce accounts and a server only when runners value the personal map. Prototype cell-level control budgets, direct/indirect contribution, and rolling recency in a small test area. Test the large-loop/small-loop scenario explicitly. Agree on location visibility and deletion before enabling other users to see tracks.

## Later — retain and connect

- Small teams with meaningful individual contributions.
- Route titles and place-based training recognition.
- Watch/platform synchronization after validating current API policies and access.
- Shoe-brand projections and opt-in events.
- Separate or normalized support for other sports.

An attractive mock, an installed PWA, or a large area count alone does not justify any of these expansions.
