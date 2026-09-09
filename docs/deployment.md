# Deployment

The repository is private. Repository visibility and website visibility are separate decisions. No public deployment is performed by creating or pushing this repository.

## Build

```sh
npm ci
npm run typecheck
npm test
npm run build
```

Serve `dist/client` on an HTTPS static host. `index.html`, its relative assets, `manifest.webmanifest`, and `sw.js` must share the intended app scope. The app does not need a backend API.

For a subdirectory host, set the Vite base at build time:

```sh
BASE_PATH=/run-claim/ npm run build
```

Do not assume a private repository can use a particular free hosting plan. Choose a host and verify current plan/access requirements when publication is requested.

## PWA release checks

- Load the production build over HTTPS or localhost.
- Inspect the manifest and all icon URLs.
- Wait for the service worker to activate, then reload.
- Import and save a sample GPX, refresh, and verify the record remains.
- Test offline after the shell was cached. Keep the basemap limitation visible.
- Verify Simplified Chinese and English plus light/dark/system settings.
- Test real Safari on a phone and Chrome on Android before a broad pilot; desktop responsive emulation is not a substitute for installation testing.

## Basemap dependency

CARTO's documented vector basemap styles are used, with CARTO/OpenStreetMap attribution. Availability, API-key policies, geographic coverage, and usage terms can change. Before sharing widely, obtain/configure the required provider access and test from the pilot users' networks. A network failure must not be silently shown as an empty successful map.

## CI

The intended checks are `npm run typecheck`, `npm test`, and `npm run build`. A Sites handoff additionally runs `npm run test:sites`. Keep source GPX files out of version control except clearly synthetic fixtures.
