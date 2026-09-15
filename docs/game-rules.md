# Game rules — v0.7A.2 local competition / geometry 0.7A.2

## Meaning of the layers

1. **GPS track:** the imported path, shown as a continuous line within each valid segment.
2. **Visited cells:** H3 cells traversed by the sampled path, shown with a stronger fill.
3. **Loop influence:** cells inside a recognized loop, shown with a weaker fill. These are not permanent ownership or a competitive score.

Visited and influenced sets are disjoint within both an activity and the personal aggregate. Actual passage takes visual precedence over indirect influence. Area uses the actual H3 cell area, not a hard-coded area-per-cell approximation.

## Current algorithm

- Internal coordinates are WGS84 longitude/latitude.
- Grid resolution: H3 11.
- Segments are densified to intervals no greater than 15 m for footprint approximation.
- Loop return tolerance: 30 m.
- Minimum loop travel distance: 400 m.
- Minimum loop area: 10,000 m² (0.01 km²).
- Maximum processed face area: 25 km²; oversized faces are skipped with a warning.
- Loop interior membership uses H3 cell centers.
- Visited cells are removed from the interior set.
- Repeated loops are recognized separately but their cell sets are unioned.
- All sections within one activity are noded at intersections and retraced edges are dissolved before all bounded faces are extracted. Shared boundaries remain available to adjacent loops.
- A supplementary near-return pass allows GPS closure gaps up to 30 m; its traversal chain resets after an accepted loop.

JSTS UnaryUnionOp and Polygonizer extract exact planar faces from the complete recorded line network of one activity. A spatial-bucket near-return heuristic supplements this for imperfect GPS closure, with Turf decomposing candidate rings. File sections may jointly enclose an area. Endpoint gaps up to approximately 30 m may connect to another recorded section; existing edges supply the remaining boundary. Different activities are never combined to invent a new enclosure. Tiny, oversized or numerically invalid faces remain excluded. Noisy hairpins and nearly collinear GPS drift still need real-world validation; a visible shape in a screenshot alone does not establish a continuous recorded boundary.

In a single-run view, the user-facing rule is: **areas surrounded by the routes within one activity receive a lighter fill**. Small gaps are handled automatically, and the primary map has no recording-break markers. The route footprint can remain visible even when an interior cannot be filled. Existing saved activities are recalculated with these rules on load.

## Data quality limits

- GPX/FIT/TCX imports: no file-count cap, 50 MB combined per batch, 50,000 points per activity.
- Usable distance: 30 m to 150 km.
- Supported latitude range: −85° to +85°.
- Original file segments remain unchanged in storage. Display and enclosure geometry may add endpoint connectors up to approximately 30 m within one activity; recorded distance and identity still use original cleaned points.
- Missing/invalid coordinates split a segment.
- Jumps greater than 500 m split a segment.
- A time gap greater than 120 seconds with displacement over 100 m splits a segment.
- A timed jump over 50 m at more than 15 m/s splits a segment.

These thresholds prevent common false polygons. They are not proof that an activity is authentic running. Sparse valid tracks can lose sections under these conservative rules and must display a warning. GPX dates use the importing device's local calendar date; original timestamps remain in the track.

## Identity and repeat runs

A SHA-256 fingerprint uses normalized cleaned track coordinates (five decimal places) and the first valid track timestamp. Renaming the file does not change its identity. Running the same route at another time yields another activity. When timestamps are absent, the user-entered date becomes the identity's time component.

This detects exact normalized duplicates, not every cross-platform re-export or every adversarial file edit. There is no public competitive outcome in this version.

## Local competition experiment — v0.7A.2

This separate view uses one city and one observation date. It includes the observation date and its previous 29 calendar dates. Future, expired and deleted records are excluded. Contributions are recomputed from active activities, never persisted as ownership.

At each H3 location, an activity contributes either 10 points for direct passage or `min(3, 3 / A)` for enclosure, where A is the individual face's geodesic polygon area in square kilometres, including hole subtraction and measured before removing route-footprint cells. Each exact noded face has its own local ID, area and cells. Short-gap recovery adds only cells not already explained by exact faces. Multiple covering faces contribute their maximum once per activity; direct passage takes precedence within an activity. Unique sets prevent repeated laps from adding points. Summed points determine the leading participant; equal maxima produce a neutral tie. Parameters can be applied/reset in the Lab; finite positive inputs and direct > interior maximum are required. The window remains fixed at 30 calendar dates. There is no within-window age multiplier or active-day multiplier. Distance, sessions and active days remain separate observations.

The public scenario contains four full South + North Park sessions for A and twenty South Park sessions for B, on fictional dates relative to today. More frequent local sessions can lead inside the overlapping region while A retains its exclusive exterior. Advancing 30 days removes all of these sessions.

Participants A/B/C are local testing identities, not accounts. Legacy records belong to A. Duplicate identity is checked within each participant, including imports, backup merges and recovery. A shared file can be used under different participants for simulation. Competitive map layers expose aggregate polygons and winners only; no raw route lines or precise activity start timestamps are displayed there. This UI boundary is not database access control.

Weights are provisional, not validated competitive balance. Budget caps, anti-cheat, continuous decay, accounts and 90-day route titles require later work. Separate activities still never create a new enclosure together.

## Familiar map in v0.6

Count the distinct included activities at each location, separately for route passage and enclosure. A repeated lap within one recording still contributes once; a separate valid run contributes again. The most-revisited location and revisited area use the union of these contributions, counted once per activity. Counts follow the selected city and time period. Actual passage takes visual precedence if both counters exist at a location, but spot details show both.

Last 30 days means today and 29 previous local calendar dates, based on the stored activity date. All time includes history through today. Future-dated, deleted and invalid-date records are excluded. Sample data uses its labeled reference date. Counts update on import, deletion, recovery, backup restore and date rollover; they are derived rather than persisted. Unique explored area still counts each location only once.

Colors use four bands: 1, 2–4, 5–9 and 10+. Higher counts use deeper blue in light mode and brighter blue in dark mode, with exact counts in location details. This measures frequency, not competitive strength. A large enclosing loop and a smaller frequent loop can create different local counts, but no area-diluted score or owner is assigned.

## User-facing terminology

The main UI shows Distance and Area explored. In a single activity, Running route controls the recorded GPS line; the footprint grid is hidden. In My Map, route counts remain a separate optional layer; Enclosed area controls the loop fill. Explored area uses the unique union of both sets, expressed in square kilometers. H3 cells stay internal. Exact repeated vertices are decomposed before polygonization so a shared connector does not hide an outer loop or create area from a retraced edge.

## Recovery

Single and batch deletion move records to Recently deleted in the same browser. They stop contributing to map coverage and active backups immediately. Recovery preserves raw tracks and skips activities already present. There is no automatic purge; clearing site data removes both active and deleted records.

## Shared contribution model — v0.7A.4

Every effective contributor remains a participant. At each location, totalScore is the sum of participant scores, and each share is score / totalScore (a precise fraction from 0 to 1). Current leaders are all participants tied for the highest contribution under the existing 1e-9 comparison tolerance. The compatible winner field remains a participant ID or tie for map coloring. Non-leaders are never zeroed. Empty locations have no participant or ownership result.

Whole display percentages use the largest-remainder method, with participant ID breaking equal remainder ties; this can display 34/33/33 for a true three-way tie. Leadership always follows exact scores. A positive share rounded to zero displays as <1%, while absent contributions display 0%. These are explanatory proportions, not permanent property rights. No additional laps multiplier, new contribution weights or cross-activity enclosure is introduced.

## Integrated map visuals — v0.7.0-alpha.7

Activity shows the recorded route above a pale enclosed fill, without face or cell boundaries. My Map uses 1 / 2–4 / 5–9 / 10+ frequency bands and a compact expandable legend. Territory shows only aggregate leader colors with bounded opacity from existing total contributions; it does not draw historical routes. Mine includes positive participation even without a lead. The opacity is a display choice, not a new score or rule. Switching map types restores visible route/area layers.

Proceed to a small external runner pilot to evaluate comprehension, first import, enjoyment of the resulting map and willingness to import again.

## Smooth Layered Territory — v0.7A.8

Only the ordinary Territory display changes. Existing totalScore/direct selects one of three internal bands: below 1, from 1 up to 3, and 3 or more. Opacity is fixed at 0.28, 0.50 and 0.76; these are visual choices, not new scores or user levels. Shapes are dissolved by winner/band, then shared boundaries are smoothed with shared relaxation bounded to 30 m followed by corner rounding. Validity checks preserve holes and islands. No hex borders appear at any zoom. Clicking still queries the original H3 aggregate, so near a smoothed edge the visual contour is approximate. Mine retains its subdued non-leading participation. Claim and Lab are unchanged.

Contour refinement removes residual stair-step joins. Small isolated rings skip the shrinking relaxation and receive corner rounding only. The contours are display approximations; scores, ownership and area statistics use the original cells.
