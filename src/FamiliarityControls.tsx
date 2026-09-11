import { copy } from "./i18n";
import type { Locale } from "./types";
import type { Period } from "./familiarity";
export function FamiliarityControls({
  locale,
  period,
  onPeriod,
  count,
  today,
  sample,
}: {
  locale: Locale;
  period: Period;
  onPeriod: (period: Period) => void;
  count: number;
  today: string;
  sample: boolean;
}) {
  const t = (key: string) => copy(locale, key);
  return (
    <div className="familiarity-controls">
      <div>
        <strong>{t("familiarMap")}</strong>
        <span>
          {count} {t("runs")} · {t("throughDate")} {today}
          {sample ? ` · ${t("sample")}` : ""}
        </span>
      </div>
      <div className="period-options" role="group" aria-label={t("mapPeriod")}>
        {(["30d", "all"] as const).map((value) => (
          <button
            key={value}
            aria-pressed={period === value}
            onClick={() => onPeriod(value)}
          >
            {t(value === "30d" ? "last30Days" : "allTime")}
          </button>
        ))}
      </div>
      <p>{count ? t("familiarHint") : t("noRecentRuns")}</p>
    </div>
  );
}
