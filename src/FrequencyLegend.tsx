import { X } from "@phosphor-icons/react";
import { copy } from "./i18n";
import {
  frequencyColors,
  frequencyBands,
  type PlaceVisits,
} from "./familiarity";
import type { Locale } from "./types";
export function FrequencyLegend({
  locale,
  dark,
  onPeak,
  hasPlaces,
  layers,
  onToggle,
}: {
  locale: Locale;
  dark: boolean;
  onPeak: () => void;
  hasPlaces: boolean;
  layers: { route: boolean; influence: boolean };
  onToggle: (key: "route" | "influence") => void;
}) {
  const t = (key: string) => copy(locale, key);
  return (
    <div className="frequency-legend">
      <strong>{t(dark ? "frequencyCompactDark" : "frequencyCompact")}</strong>
      <div className="frequency-scale">
        {frequencyBands.map(({ label }, i) => (
          <span key={label}>
            <i
              style={{
                background: frequencyColors[dark ? "dark" : "light"][i],
              }}
            />
            {label}
          </span>
        ))}
      </div>
      <details className="frequency-options">
        <summary>{t("mapLayers")}</summary>
        <div className="frequency-layer-options">
          {(["route", "influence"] as const).map((key) => (
            <label key={key}>
              <input
                type="checkbox"
                checked={layers[key]}
                onChange={() => onToggle(key)}
              />
              {t(key === "route" ? "line" : "influenceLayer")}
            </label>
          ))}
        </div>
        <p>{t("familiarHint")}</p>
        <span>{t(dark ? "frequencyDarkHint" : "frequencyHint")}</span>
        <button className="inline-link" onClick={onPeak} disabled={!hasPlaces}>
          {t("peakPlace")}
        </button>
      </details>
    </div>
  );
}
export function PlaceDetails({
  locale,
  stats,
  periodLabel,
  onClose,
}: {
  locale: Locale;
  stats: PlaceVisits;
  periodLabel: string;
  onClose: () => void;
}) {
  const t = (key: string) => copy(locale, key);
  return (
    <section
      className="place-details"
      aria-label={t("placeDetails")}
      aria-live="polite"
    >
      <header>
        <strong>{t("placeDetails")}</strong>
        <button onClick={onClose} aria-label={t("closePlace")}>
          <X size={18} />
        </button>
      </header>
      <span>{periodLabel}</span>
      <dl>
        <div>
          <dt>{t("ranHere")}</dt>
          <dd>{stats.route}</dd>
        </div>
        <div>
          <dt>{t("enclosedHere")}</dt>
          <dd>{stats.enclosure}</dd>
        </div>
        <div>
          <dt>{t("lastRunHere")}</dt>
          <dd>{stats.lastDate}</dd>
        </div>
      </dl>
    </section>
  );
}
