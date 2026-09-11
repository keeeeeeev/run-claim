import { participantIds, participantName, type UserId } from "./participants";
import type { Locale } from "./types";
export function ParticipantPicker({
  value,
  onChange,
  locale,
  disabled = false,
  label,
}: {
  value: UserId;
  onChange: (id: UserId) => void;
  locale: Locale;
  disabled?: boolean;
  label: string;
}) {
  return (
    <label className="participant-picker">
      {label}
      <select
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value as UserId)}
      >
        {participantIds.map((id) => (
          <option key={id} value={id}>
            {participantName(id, locale)}
          </option>
        ))}
      </select>
    </label>
  );
}
