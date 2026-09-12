import { useState } from "react";
import {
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
  const t = (key: string) => copy(locale, key);
  return (
    <details className="control-rules claim-parameters">
      <summary>{t("claimParameters")}</summary>
      <form
        className="competition-toolbar"
        onSubmit={(e) => {
          e.preventDefault();
          try {
            onChange(validateClaimParameters(draft));
            setError(false);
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
              value={Number.isNaN(draft[key]) ? "" : draft[key]}
              onChange={(e) =>
                setDraft({ ...draft, [key]: e.target.valueAsNumber })
              }
            />
          </label>
        ))}
        <span>{t("claimFixedWindow")}</span>
        <button className="secondary" type="submit">
          {t("claimApply")}
        </button>
        <button
          className="inline-link"
          type="button"
          onClick={() => {
            setDraft({ ...CONTROL_RULES });
            onChange({ ...CONTROL_RULES });
            setError(false);
          }}
        >
          {t("claimReset")}
        </button>
      </form>
      {error && <p role="alert">{t("claimInvalid")}</p>}
      <p>
        {t("claimActive")}: {value.direct} / {value.interiorMax} /{" "}
        {value.referenceKm2} km²
      </p>
    </details>
  );
}
