# Olympic Forest Park example route

The lead example follows public path geometry around Beijing Olympic Forest Park's South and North Parks, linked through the ecological corridor. The route is approximately 10.76 km in the app. It illustrates the familiar two-park loop, with a South Park loop and an out-and-back example alongside it.

This is an example assembled from mapped paths, **not a recorded personal run, surveyed course, or navigation instruction**. Dates and timestamps are fictional. Actual routes, distances, access and GPS recordings can differ.

## Sources and attribution

- [Beijing tourism: Olympic Forest Park running routes](https://mp.visitbeijing.com.cn/a1/48AKetvfWqa) describes the South Park and combined park running circuits.
- Route coordinates: © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), under the [Open Database License (ODbL)](https://opendatacommons.org/licenses/odbl/1-0/).
- Public paths retrieved through Overpass on 2026-09-10, bounding box `(40.006, 116.365, 40.032, 116.400)` in south/west/north/east order. Running paths and connecting pedestrian/service paths were followed through the park network.
- Derived coordinates are provided in `src/data/olympic-forest.json`. That data and the derived example tracks retain ODbL attribution; no license for the application code is implied.

`public/samples/forest-loop.gpx`, `.tcx`, and `.fit` contain the same public example with artificial running timestamps. Reproduce those fixtures with `node scripts/generate-samples.mjs`. The FIT fixture is encoded using Garmin's official SDK. No personal activity exports are committed.

OSM way IDs used: 93467809, 119980751, 119980755, 119980763, 120416878, 121163402, 121163403, 173491949, 173491953, 173491961, 355471680, 355471681, 495842059, 849487523, 849487524, 1350824882, 1350824884, 1389838319, 1389838322, 1389838323, 1447073755, 1466361069.

The v0.6 Familiar map includes seven additional fictional repeats of the South Park loop. With the sample reference date 2026-09-10, nine total sessions fall in the last 30 days; a tenth session on 2026-08-01 appears in All time. South Park interiors reach eight enclosures in the recent view while North Park remains at one. Downloadable sample files still contain one activity each.

The competition Lab reuses these public paths for a transient simulation: A has four full South + North loops and B has twenty South loops. Dates are generated relative to the current local date, with explicit scenario labeling. These sessions are never saved automatically or represented as real runners.

## Beijing Territory examples

The ordinary Territory demo contains 22 fictional sessions across Olympic Forest Park, Chaoyang Park and Yuyuantan Park, with one personal identity and two simulated runners (Jamie and Robin). Each park has shared participation; different runners lead in different places. Examples are transient and never saved as personal records.

The additional Chaoyang and Yuyuantan loops are hand-authored geographic illustrations, not sourced path traces or navigation routes. [Beijing tourism's park-running overview](https://www.visitbeijing.com.cn/article/47QkoVAJ4Hw) provides location context. The Olympic source attribution above remains unchanged, as does the Lab's separate standard scenario.
