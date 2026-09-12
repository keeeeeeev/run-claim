import { X } from "@phosphor-icons/react";
import { copy } from "./i18n";
import {
  participantIds,
  participantColors,
  participantName,
} from "./participants";
import type { ControlSpot, ClaimParameters } from "./competition";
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
  parameters,
  locale,
  onClose,
}: {
  spot: ControlSpot;
  parameters: ClaimParameters;
  locale: Locale;
  onClose: () => void;
}) {
  const t = (key: string) => copy(locale, key);
  const ranking = Object.entries(spot.contributions).sort(
    (a, b) => b[1]!.score - a[1]!.score,
  );
  const margin =
    ranking.length > 1 ? ranking[0][1]!.score - ranking[1][1]!.score : 0;
  const reason =
    spot.winner === "tie"
      ? t("labTieReason")
      : ranking.length === 1
        ? t("labSoloReason")
        : `${t("labLeadBy")} ${margin.toFixed(2)} ${t("score")}`;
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
      <p className="control-reason">{reason}</p>
      <p className="help-text">{t("controlScoreHint")}</p>
      <p className="help-text">{t("shareExplanation")}</p>
      <table>
        <thead>
          <tr>
            <th>{locale === "en" ? "Runner" : t("participant")}</th>
            <th>{t("score")}</th>
            <th>{t("territoryShare")}</th>
            <th>{locale === "en" ? "Passes" : t("routeShort")}</th>
            <th>{locale === "en" ? "Enclosed" : t("enclosedShort")}</th>
            <th>{locale === "en" ? "Days" : t("activeDays")}</th>
          </tr>
        </thead>
        <tbody>
          {participantIds.map((id) => {
            const c = spot.contributions[id];
            return (
              <tr key={id}>
                <th>{id.toUpperCase()}</th>
                <td>{(c?.score ?? 0).toFixed(2)}</td>
                <td>
                  {c && c.sharePercent === 0 ? "<1" : (c?.sharePercent ?? 0)}%
                </td>
                <td>{c?.route ?? 0}</td>
                <td>{c?.enclosure ?? 0}</td>
                <td>{c?.days.size ?? 0}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <details className="score-explanation">
        <summary>{t("labCalculation")}</summary>
        <p>{t("shareRounding")}</p>
        <p>{t("labCalculationHint")}</p>
        {participantIds
          .filter((id) => spot.contributions[id])
          .map((id) => {
            const c = spot.contributions[id]!;
            return (
              <p key={id}>
                <b>{id.toUpperCase()}</b> · {c.route} × {parameters.direct} +{" "}
                {Math.max(0, c.score - c.route * parameters.direct).toFixed(2)}{" "}
                = {c.score.toFixed(2)}
              </p>
            );
          })}
      </details>
    </section>
  );
}
