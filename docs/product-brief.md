# Product brief — v0.2

## Product promise

Make a familiar run feel meaningful on a personal map. A runner should understand what their normal training contributed without being asked to fill every blank street or change their training plan.

The target is a small first-playable pilot for the creator and a few runners who can export watch GPX files. This version validates the value of the post-run map, not a competitive network or a watch integration.

## Accepted design direction

The selected concept is the light blue, editorial **Familiar routes** layout: activity list and impact summary on the left, a dominant map on the right. A matching dark theme keeps the same hierarchy. The supplied reference images are in `docs/design/`.

The app supports:

- Simplified Chinese and English. The first supported browser language wins; unsupported preferences fall back to English. A saved manual selection overrides automatic detection.
- Light, dark, and system themes. System is the default; manual choices persist.
- Desktop and mobile Web/PWA. On mobile, the map comes first, followed by the activity list and impact details, with persistent bottom navigation.

All repository descriptions, product documents, and version notes use English.

## Primary flow

### Explore

A new visitor sees labeled public-path example runs and a working map. The visitor can select a run, change layers, view the aggregate, or return to an empty personal map. Sample data is never saved as personal activity unless the user explicitly downloads and imports its GPX.

### Import and preview

The import dialog accepts GPX, FIT and TCX files from a multi-file picker or drag/drop. There is no file-count cap; combined file size is limited to 50 MB. A batch review isolates unreadable files and duplicates and saves valid activities together. The app validates it, separates broken segments, calculates geometry, and opens a map preview. A user can edit the run name and date. Missing timestamps require an actual run date. The preview displays distance, explored area and newly explored area relative to personal data. Primary UI does not require understanding cells.

Saving adds the activity to the personal map. Cancelling makes no persistence change. Importing a matching activity again reports a duplicate.

### Revisit and manage

The map remembers saved activity records. History opens a run on the map. Deleting a run requires a clear in-app confirmation and recomputes coverage from the remaining records. Backups export all personal activity data. Restore validates and recalculates input, previews the count, and merges unique activities without overwriting existing records.

## Core acceptance criteria

1. A synthetic out-and-back track produces visited cells and zero loop influence.
2. A simple loop and a loop with a stem produce route and loop layers.
3. Repeating a loop or importing overlapping runs never multiplies unique area.
4. GPX track segment boundaries and detected GPS gaps cannot create artificial rings.
5. A renamed copy of the same timestamped GPX is detected as a duplicate.
6. The same route on separate dates remains separate activity history.
7. Saved records survive a refresh and can be exported/restored.
8. Deleting one activity preserves coverage supplied by another activity.
9. English and Chinese cover the complete primary flow, errors, and rules.
10. Both themes keep the track, footprint, and loop influence visually distinguishable.
11. Mobile controls remain reachable without horizontal page overflow.
12. The production build has a manifest, icons, service worker, and an offline app shell.

## Out of scope

No sign-in, server-side storage, live run recording, private messaging, public sharing, leaderboard, watch authorization, competitive anti-cheat, routing/navigation, or commercial reward system.

The default scene illustrates Beijing Olympic Forest Park, but imported GPX data is not restricted to this park. A basemap outage must be visible to the user.

## Pilot questions

Ask the creator and 5–10 invited runners to import three normal runs. Record feedback manually; no analytics are installed.

- Can a runner understand the running route, enclosed area and explored-area total without learning grid terminology?
- Does repeating a familiar route still feel worthwhile?
- Does the result match what happened on their actual run?
- Do users voluntarily reopen the map after another run?
- Is GPX export the main source of friction, or is the map itself uninteresting?

Use these observations to choose the next milestone. Do not treat sample activity or interface engagement as proof of retention.

## v0.7A iteration

Keep the personal map and add a clearly labeled local competition lab. Users can select A/B/C, assign imported runs, compare aggregate influence in one city and replay the 30-day window. Existing records remain under A; profiles do not imply login or privacy isolation. The personal map retains frequency intensity; the competition lab uses participant colors and exact contribution details. A prominent Back to my map action resolves the single-run navigation trap. Maps no longer offer All cities, while Activities keeps a separate all-city filter. Real online participants belong to the subsequent v0.7B pilot.
