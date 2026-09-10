import { useId, useState } from "react";
import { cities, cityName, resolveCity } from "./cities";
import type { City, Locale } from "./types";
import { copy } from "./i18n";
export function CityField({
  value,
  locale,
  onChange,
  disabled = false,
}: {
  value: City;
  locale: Locale;
  onChange: (city: City) => void;
  disabled?: boolean;
}) {
  const id = useId();
  const [query, setQuery] = useState(cityName(value, locale));
  const matches = cities
    .filter((c) =>
      `${c.name} ${c.nameEn}`.toLowerCase().includes(query.toLowerCase()),
    )
    .slice(0, 20);
  return (
    <label className="field-label city-field">
      {copy(locale, "city")}
      <input
        list={id}
        value={query}
        maxLength={80}
        disabled={disabled}
        onChange={(e) => {
          setQuery(e.target.value);
          onChange(resolveCity(e.target.value));
        }}
      />
      <datalist id={id}>
        {matches.map((c) => (
          <option key={c.id} value={cityName(c, locale)}>
            {c.nameEn} · {c.country}
          </option>
        ))}
      </datalist>
    </label>
  );
}
