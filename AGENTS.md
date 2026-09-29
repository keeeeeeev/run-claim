# Coding agent instructions

## Product principles

- Running is input; map change is the product. Keep ordinary user experience simple.
- Hide algorithmic concepts from primary UI. Do not introduce gameplay concepts without confirmed product discussion.
- Use Simplified Chinese and English. Select the first supported browser language and remember manual choices.
- Support light, dark and system themes; map and interface must switch together.
- Use the selected layout references in `docs/design/light-reference.png` and `docs/design/dark-reference.png`, subject to current map semantics below.
- Before substantial visual changes, consult the Product Design context workflow if the visual source is unclear. A selected generated mock governs its layout, spacing, typography and hierarchy.
- Record durable decisions in the relevant existing section, not as version-history appendices.

## Current map semantics

- Activity: actual GPS route, including internal sections, above a pale continuous enclosed fill. No scoring-face or grid boundaries. Fit every recorded section with mobile-safe padding.
- My Map: one blue continuous coverage map. Route and enclosure switches remain independent; both off means no fill. Counts are available in place details, without a default frequency scale or mode button.
- Territory: color identifies the current leader, with uniform appearance for each participant across filters. No strength bands, historical routes or grid outlines.
- Territory shows a single non-interactive leader badge only at the actual clicked position; it shares selection and dismissal with details, without moving the camera.
- Territory filters are All, Mine and Within reach. Mine includes every positive contribution; details retain shares and eligible near-lead hints.
- Provide one responsive My Map / Territory / Activities navigation and a clear Back to my map action.
- Ordinary views/imports use personal identity A. Lab identity and participant controls remain separate. Lab is experimental, not an online multiplayer product.

## Data / geometry invariants

- Follow [current game rules](docs/game-rules.md). Preserve raw GPS, recorded distance, stable activity identity, names, city metadata and participant assignments.
- Keep WGS84 storage and H3 resolution 11. Display approximation must never change statistics, coverage cells, scoring or exact location lookup.
- Preserve genuine holes and disconnected areas. Keep display utilities outside the Claim/statistics engines.
- Evaluate all recorded sections within one activity; approximately 30 m endpoint repair is allowed. Never invent longer connections or cross-activity enclosures.
- Preserve independent face scoring, maximum-once overlap contributions and direct-passage precedence. Never substitute total activity area for an individual face area.
- Rebuild obsolete derived caches from original tracks. Backups omit derived face caches and restore by recomputation.
- Preserve exact familiarity counts and internal frequency thresholds 1 / 2–4 / 5–9 / 10+, even though the default map does not visualize them.
- Support GPX/FIT/TCX batches without a file-count cap, with a combined 50 MiB limit and review of failures/duplicates before saving valid records.
- Preserve participant-scoped duplicate checks, recoverable deletion, naming mode and backup assignments. Keep sample data and preferences separate from personal records.

## Privacy

- Never commit private GPX/FIT/TCX files, private screenshots, fixture filenames or local private paths to repository documentation.
- Use English UI and public Olympic Forest Park South + North Park geometry for product screenshots; retain source attribution.
- Local profiles are not authentication or access control. Do not imply online sharing, synchronization or permanent property rights.
- Keep map and asset attribution visible. Describe external basemap/font requests accurately.

## Engineering

- Build UI in `src/` with React, TypeScript, Vite and MapLibre.
- Run the local server and open the available browser preview yourself when previewing changes. Include a working prototype preview link in the final response after every modification.
- Preserve `.openai/hosting.json`, `worker/index.js`, `scripts/prepare-sites-build.mjs` and `tests/sites-worker.test.mjs`.
- Run checks appropriate to changes. Core data changes require geometry, duplicate, persistence and backup regressions. Before Sites handoff, run build and Sites tests; preserve `dist/client/index.html`, `dist/server/index.js` and `dist/.openai/hosting.json`.
- Repository documentation, descriptions, release notes and commits use English.
- README explains the product in roughly 100–150 lines or fewer. CHANGELOG records milestones with 2–4 user-visible bullets. Game rules contain current rules; QA contains current verification and limitations. Git history preserves development history.
- Use SemVer prereleases consistently: package version without `v`, displayed/documented versions with `v`. Never move historical tags. If a canonical tag is already occupied, report the conflict rather than replacing it or inventing a suffix.
- Commit subjects describe outcomes: `feat:`, `fix:`, `docs:`, `test:`, `refactor:` or `chore:`. Avoid implementation-mechanism narratives.

## Do not change without product confirmation

- Claim scoring and contribution rules.
- The 30-local-calendar-date window.
- User-visible concepts or gameplay.
- Multiplayer, account, backend or privacy architecture.

The next product stage is a small external runner pilot; do not proactively add gameplay.
