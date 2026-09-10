# City suggestions

City assignment runs entirely on the device. No track coordinates are sent to a geocoder. The first valid point is matched to the nearest supported city center within approximately 80 km; unmatched runs remain Unassigned. This is a suggestion for organizing records, not an administrative-boundary lookup. Cross-city runs belong to their starting city unless corrected.

Users can correct the city in single/batch import previews or saved run details. Custom city names are supported. City metadata is retained in backups; older records receive a local suggestion when loaded.

The map, activity list and displayed totals share one city filter. Without a saved preference, the most recent run determines the city. A saved city or All cities choice takes priority; if that city has no records left, the latest available city is used. Sample and personal choices are kept separate. Importing a run opens its city; a multi-city batch opens the newest run's city.

## Public data provenance

`src/data/cities.json` is derived from [GeoNames cities15000](https://download.geonames.org/export/dump/cities15000.zip), retrieved 2026-09-10. © GeoNames contributors, licensed [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). GeoNames provides data without guarantees of completeness or accuracy; [source format documentation](https://download.geonames.org/export/dump/readme.txt).

The compact rows contain GeoNames ID, ASCII display name, Chinese/alternate display name, country code, latitude and longitude. We retain capital, first-level and second-level administrative seats; outside China, other places of at least 100,000 population are included. This avoids treating many Chinese districts as separate major-city destinations. A small set of major-city Chinese display names is normalized to Simplified Chinese. There are 12,229 entries. Suggestions can be corrected; the dataset does not limit custom city names.

For same-day records, the first valid track timestamp breaks the tie, with import time as a fallback when timing is absent.
