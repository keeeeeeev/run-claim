import { useState } from "react";
import {
  enclosureWeight,
  CONTROL_RULES,
  validateClaimParameters,
  type ClaimParameters,
} from "./competition";
import { copy } from "./i18n";
import type { Locale } from "./types";
export function ClaimParameterControls({
  value,
  onChange,
  locale,
}: {
  value: ClaimParameters;
  onChange: (value: ClaimParameters) => void;
  locale: Locale;
}) {
  const [draft, setDraft] = useState({ ...value });
  const [error, setError] = useState(false);
  const [notice, setNotice] = useState("");
  const dirty = (["direct", "interiorMax", "referenceKm2"] as const).some(
    (key) => draft[key] !== value[key],
  );
  const t = (key: string) => copy(locale, key);
  return (
    <details className="control-rules claim-parameters">
      <summary>
        <span>{t("claimParameters")}</span>
        <span className="parameter-summary">
          {t("claim_direct")} {value.direct} · {t("claim_interiorMax")}{" "}
          {value.interiorMax} · {value.referenceKm2} km²
        </span>
      </summary>
      <p className="help-text">{t("labParameterHint")}</p>
      <form
        className="competition-toolbar"
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          try {
            onChange(validateClaimParameters(draft));
            setError(false);
            setNotice("labApplied");
          } catch {
            setError(true);
          }
        }}
      >
        {(["direct", "interiorMax", "referenceKm2"] as const).map((key) => (
          <label key={key}>
            {t(`claim_${key}`)}
            <input
              type="number"
              step="any"
              min="0.000001"
              required
              aria-invalid={error}
              aria-describedby={error ? "claim-parameter-error" : undefined}
              value={Number.isNaN(draft[key]) ? "" : draft[key]}
              onChange={(e) => {
                setDraft({ ...draft, [key]: e.target.valueAsNumber });
                setError(false);
                setNotice("");
              }}
            />
          </label>
        ))}
        <span>{t("claimFixedWindow")}</span>
        <button className="primary" type="submit" disabled={!dirty}>
          {t("claimApply")}
        </button>
        <button
          className="inline-link"
          type="button"
          onClick={() => {
            setDraft({ ...CONTROL_RULES });
            onChange({ ...CONTROL_RULES });
            setError(false);
            setNotice("labResetDone");
          }}
        >
          {t("claimReset")}
        </button>
      </form>
      {error && (
        <p id="claim-parameter-error" className="parameter-error" role="alert">
          {t("claimInvalid")}
        </p>
      )}
      <p className="parameter-status" role="status">
        {dirty ? t("labUnapplied") : notice ? t(notice) : t("labCurrent")}
      </p>
      <div className="parameter-examples">
        <strong>{t("labExamples")}</strong>
        {[0.2, 1, 5].map((area) => (
          <span key={area}>
            {area} km² → <b>{enclosureWeight(area, value).toFixed(2)}</b>{" "}
            {t("score")}
          </span>
        ))}
      </div>
      <p className="help-text">
        {t("claimActive")}: {value.direct} / {value.interiorMax} /{" "}
        {value.referenceKm2} km²
      </p>
    </details>
  );
}
