import { X } from "@phosphor-icons/react";
import { copy } from "./i18n";
import {
  participantIds,
  participantColors,
  participantName,
} from "./participants";
import type { ControlSpot } from "./competition";
import type { Locale } from "./types";
export function CompetitionLegend({ locale }: { locale: Locale }) {
  return (
    <div className="control-legend">
      <strong>{copy(locale, "controlMap")}</strong>
      {[...participantIds, "tie" as const].map((id) => (
        <span key={id}>
          <i style={{ background: participantColors[id] }} />
          {id === "tie"
            ? copy(locale, "controlTie")
            : participantName(id, locale)}
        </span>
      ))}
      <small>{copy(locale, "controlClick")}</small>
    </div>
  );
}
export function ControlDetails({
  spot,
  locale,
  onClose,
}: {
  spot: ControlSpot;
  locale: Locale;
  onClose: () => void;
}) {
  const t = (key: string) => copy(locale, key);
  return (
    <section
      className="place-details control-details"
      aria-label={t("controlDetails")}
      aria-live="polite"
    >
      <header>
        <strong>
          {spot.winner === "tie"
            ? t("controlTie")
            : participantName(spot.winner, locale)}
        </strong>
        <button onClick={onClose} aria-label={t("closePlace")}>
          <X size={18} />
        </button>
      </header>
      <p className="help-text">{t("controlScoreHint")}</p>
      <table>
        <thead>
          <tr>
            <th>{t("participant")}</th>
            <th>{t("score")}</th>
            <th>{t("routeShort")}</th>
            <th>{t("enclosedShort")}</th>
            <th>{t("activeDays")}</th>
          </tr>
        </thead>
        <tbody>
          {participantIds.map((id) => {
            const c = spot.contributions[id];
            return (
              <tr key={id}>
                <th>{id.toUpperCase()}</th>
                <td>{(c?.score ?? 0).toFixed(2)}</td>
                <td>{c?.route ?? 0}</td>
                <td>{c?.enclosure ?? 0}</td>
                <td>{c?.days.size ?? 0}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </section>
  );
}
