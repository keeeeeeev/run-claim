import { X } from "@phosphor-icons/react";
import { copy } from "./i18n";
import { frequencyColors, type PlaceVisits } from "./familiarity";
import type { Locale } from "./types";
export function FrequencyLegend({
  locale,
  dark,
  onPeak,
  hasPlaces,
}: {
  locale: Locale;
  dark: boolean;
  onPeak: () => void;
  hasPlaces: boolean;
}) {
  const t = (key: string) => copy(locale, key);
  return (
    <div className="frequency-legend">
      <strong>{t("frequency")}</strong>
      <div className="frequency-scale">
        {["1", "2–3", "4–7", "8+"].map((label, i) => (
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
      <span>{t(dark ? "frequencyDarkHint" : "frequencyHint")}</span>
      <button className="inline-link" onClick={onPeak} disabled={!hasPlaces}>
        {t("peakPlace")}
      </button>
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
