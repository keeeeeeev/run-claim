# Current game rules

## Activity

An activity shows every recorded GPS section over a pale fill for the area enclosed by that activity. Real internal routes remain visible. Calculation boundaries and recording-break markers are not ordinary map content.

All sections within one activity may jointly enclose an area. Endpoint gaps up to approximately 30 m may be repaired in derived geometry. Longer gaps and separate activities must not create new enclosures. Preserve original cleaned tracks, identity and recorded distance. Accepted exact enclosures fill to their route boundaries; accepted near-return coverage remains available.

Geometry uses WGS84 and H3 resolution 11. Route sampling is at most 15 m apart. Minimum loop travel is 400 m, minimum area is 10,000 m² and maximum processed face area is 25 km². Interior membership uses cell centers; route cells are excluded from the per-activity interior set. Invalid or oversized geometry produces warnings rather than invented coverage.

## My Map

My Map answers “Where have I run?” with uniform blue coverage. Route and enclosure layers can be switched independently; both together show their coverage union, and neither shows no coverage. Genuine uncovered areas and separate islands remain distinguishable.

Each included activity counts once per location for route passage, enclosure and their combined run count. Repeated laps within one recording do not multiply visits. Across activities, route and enclosure counts remain independent; route coverage takes display precedence where both occur. Exact details show both counters.

Unique explored area uses the actual area of the covered cells, counted once. Revisited area and the most-revisited-place action use distinct run counts. Frequency bands remain 1 / 2–4 / 5–9 / 10+ internally; they are not a default color encoding or legend.

Counts and area rebuild after import, deletion, recovery, restore, city/period changes and date rollover. Display geometry never becomes a source of statistics; location clicks query original cells and do not invent counts for visually approximated positions.

## Territory

Territory answers “Who leads here now?” Color identifies the current leader. A/B/C use blue/orange/purple; ties use neutral gray. Each participant's color has uniform appearance, with no strength bands. The map shows current aggregate results rather than historical tracks or enclosure outlines.

Every effective contributor retains a score and share, even when not leading. Share is participant contribution divided by total contribution. Leaders are the highest contributors; ties use the existing comparison tolerance of 1e-9. Empty locations have no ownership result.

Display percentages use largest-remainder rounding, with participant ID resolving equal remainders. Leadership follows precise contributions, not rounded percentages. Positive shares that round to zero display as <1%.

## Claim contribution

Current experimental defaults are direct passage 10, enclosure maximum 3 and reference area 1 km². Inputs must be finite and positive; direct passage must exceed enclosure maximum.

For each independent face, enclosure contribution is:

`min(interiorMaximum, interiorMaximum * referenceAreaKm2 / faceAreaKm2)`

Face area is geodesic polygon area including hole subtraction, measured before removing route cells. Exact noded faces are authoritative. Near-return recovery adds only uncovered cells. Local face IDs are not route identities, and loop counts are not face identities.

Within one activity, overlapping faces contribute their maximum once per location; direct passage takes precedence. Separate activities accumulate. Never dilute all faces using one activity-wide area. There is no lap multiplier, active-day multiplier or within-window age multiplier.

## Time window

The default personal window includes today and 29 preceding local calendar dates. All time includes history through today. Samples use their labeled reference date. Future, invalid-date and deleted records are excluded.

Territory and Lab use the observation date and 29 preceding local calendar dates. Contributions expire outside that window. Claim parameters do not change the window.

## Filters

Maps show one city. Default to the most recent run's city and remember manual selection; resolve legacy all-city map preferences to that city. Activities has an independent All cities filter. Filter records by city before aggregation and keep sample/personal preferences separate.

Territory supports All, Mine and Within reach. Mine includes all locations with positive personal participation. Within reach requires at least 20% share and a strict projected lead after one new direct passage, holding other contributions fixed. Already-leading locations do not receive this hint.

Ordinary personal flows use identity A. Lab supports A/B/C with a separately persisted selection; legacy records resolve to A. Duplicate detection, history and recovery remain participant-scoped. Profiles are local simulation identities, not accounts.

## Interaction and details

Selecting Territory shows one circular current-leader badge at the clicked position alongside the existing details; clearing the selection removes both.

Place details show real passage/enclosure counts and the latest included date. Territory details show current leadership, shares, participation and a conditional one-more-run hint. Hide scores, weights, face IDs and grid terminology from ordinary views.

Successful imports report new participation/new lead areas or strengthened existing contribution. A saved/no-recent-change result links back to My Map. Do not present share-increase area or cell counts as named regions.

Single and batch deletion require a name/count review and move records to Recently deleted. Deleted records stop contributing immediately; recovery skips active duplicates. There is no automatic purge.

New imports receive a localized time-of-day title using the first valid track timestamp in the importing device's timezone: morning 05:00–11:59, afternoon 12:00–16:59, evening 17:00–21:59, otherwise night. Missing time falls back to Run. Preserve existing/custom names and automatic naming mode through backup and recovery.

## Import, storage and identity

GPX/FIT/TCX imports allow unlimited file count within a combined 50 MiB batch limit and 50,000 points per activity. Usable distance is 30 m–150 km; supported latitude is −85° to +85°. Invalid coordinates split sections; quality guards also split implausible spatial/time jumps. Format-specific errors and duplicates are reviewed before saving.

A fingerprint uses cleaned coordinates rounded to five decimal places and the first valid timestamp; without timestamps it uses the entered activity date. Renaming a file does not create a new identity. This detects normalized duplicates, not all re-exports or adversarial changes.

Active records stay in browser storage. Backups preserve original activity data and assignments, omit derived face caches and recompute geometry on restore. Restore accepts up to 50 MiB and 1,000,000 points without an activity-count cap. Clearing site data removes active and deleted records.

## Current boundaries and deferred features

Lab retains scenario selection, parameter apply/reset, date replay and exact contribution inspection. Guides explain what to inspect rather than declaring gameplay balance validated. Its public example uses four large-loop and twenty small-loop sessions; the ordinary Beijing Territory example adds two schematic park loops to the Olympic four/five-session example, using three participants and 22 sessions overall.

No online accounts, multiplayer backend, automatic watch sync, navigation, anti-cheat, permanent ownership, levels, defensive tasks or rankings are provided. The next step is a small external runner pilot focused on comprehension and willingness to import more runs.
