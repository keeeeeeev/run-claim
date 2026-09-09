# Changelog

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
