import { useMemo, useState } from "react";
import { cellToLatLng } from "h3-js";
import {
  competition,
  shiftDate,
  CONTROL_RULES,
  type ClaimParameters,
} from "./competition";
import { ScenarioGuide } from "./ScenarioGuide";
import { ClaimParameterControls } from "./ClaimParameterControls";
import {
  buildClaimScenario,
  claimScenarios,
  type ClaimScenarioId,
} from "./claim-scenarios";
import { competitionSamples } from "./competition-samples";
import { activityCity, cityChoices, cityName, mapCity } from "./cities";
import {
  participantIds,
  participantName,
  participantColors,
} from "./participants";
import { MapView } from "./MapView";
import { copy } from "./i18n";
import type { Activity, Locale } from "./types";
export function CompetitionView({
  records,
  today,
  locale,
  dark,
  onImport,
}: {
  records: Activity[];
  today: string;
  locale: Locale;
  dark: boolean;
  onImport: () => void;
}) {
  const [dataset, setDataset] = useState<"scenario" | "records">("scenario");
  const [scenarioId, setScenarioId] = useState<ClaimScenarioId | "olympic">(
    "olympic",
  );
  const [parameters, setParameters] = useState<ClaimParameters>({
    ...CONTROL_RULES,
  });
  const [inspection, setInspection] = useState<{
    cellId: string;
    request: number;
  }>();
  const scenarioIds: (ClaimScenarioId | "olympic")[] = [
    "olympic",
    ...claimScenarios.map((s) => s.id),
  ];
  function chooseScenario(id: ClaimScenarioId | "olympic") {
    setScenarioId(id);
    setAsOf(today);
    setCity("");
    setInspection(undefined);
  }
  const [asOf, setAsOf] = useState(today);
  const [city, setCity] = useState("");
  const scenario = useMemo(
    () =>
      scenarioId === "olympic"
        ? competitionSamples(today)
        : buildClaimScenario(scenarioId, today),
    [today, scenarioId],
  );
  const source = dataset === "scenario" ? scenario : records;
  const selectedCity = mapCity(source, city);
  const choices = useMemo(() => cityChoices(source), [source]);
  const active = useMemo(
    () => source.filter((a) => activityCity(a).id === selectedCity),
    [source, selectedCity],
  );
  const data = useMemo(
    () => competition(active, asOf, parameters),
    [active, asOf, parameters],
  );
  // Only aggregate geometry goes to the shared map, never individual raw tracks.
  const bounds = useMemo(
    () => [
      [...new Set(active.flatMap((a) => [...a.visited, ...a.influenced]))].map(
        (id) => {
          const [lat, lon] = cellToLatLng(id);
          return { lat, lon };
        },
      ),
    ],
    [active],
  );
  const t = (key: string) => copy(locale, key);
  return (
    <section className="competition-view">
      <div className="simulation-notice">
        <strong>{t("simulationTitle")}</strong>
        <p>{t("simulationLocal")}</p>
      </div>
      <div className="competition-toolbar">
        <label>
          {t("simulationData")}
          <select
            value={dataset}
            onChange={(e) => {
              setDataset(e.target.value as "scenario" | "records");
              setInspection(undefined);
              setCity("");
              setAsOf(today);
            }}
          >
            <option value="scenario">{t("claimScenarioSource")}</option>
            <option value="records">{t("importedParticipants")}</option>
          </select>
        </label>
        {dataset === "scenario" && (
          <label>
            {t("claimScenario")}
            <select
              value={scenarioId}
              onChange={(e) => {
                chooseScenario(e.target.value as ClaimScenarioId | "olympic");
              }}
            >
              <option value="olympic">{t("nestedScenario")}</option>
              {claimScenarios.map((s) => (
                <option key={s.id} value={s.id}>
                  {s[locale]}
                </option>
              ))}
            </select>
          </label>
        )}
        <label>
          {t("city")}
          <select
            aria-label={t("city")}
            value={selectedCity}
            onChange={(e) => {
              setCity(e.target.value);
              setInspection(undefined);
            }}
            disabled={!choices.length}
          >
            {!choices.length && <option value="">{t("noCity")}</option>}
            {choices.map(({ city, count }) => (
              <option key={city.id} value={city.id}>
                {cityName(city, locale)} · {count}
              </option>
            ))}
          </select>
        </label>
        <label>
          {t("observeDate")}
          <input
            type="date"
            value={asOf}
            onChange={(e) => {
              if (
                /^\d{4}-\d{2}-\d{2}$/.test(e.target.value) &&
                Number.isFinite(Date.parse(e.target.value))
              )
                setAsOf(e.target.value);
            }}
          />
        </label>
        <div
          className="period-options"
          role="group"
          aria-label={t("replayTime")}
        >
          <button onClick={() => setAsOf(shiftDate(asOf, 1))}>
            +1 {t("day")}
          </button>
          <button onClick={() => setAsOf(shiftDate(asOf, 30))}>
            +30 {t("day")}
          </button>
          <button onClick={() => setAsOf(today)}>{t("resetDate")}</button>
        </div>
      </div>
      {dataset === "scenario" && (
        <ScenarioGuide
          id={scenarioId}
          locale={locale}
          available={new Set(data.cells.keys())}
          index={scenarioIds.indexOf(scenarioId)}
          total={scenarioIds.length}
          onStep={(step) =>
            chooseScenario(scenarioIds[scenarioIds.indexOf(scenarioId) + step])
          }
          onInspect={(cellId) =>
            setInspection((old) => ({
              cellId,
              request: (old?.request ?? 0) + 1,
            }))
          }
        />
      )}
      <ClaimParameterControls
        value={parameters}
        onChange={setParameters}
        locale={locale}
      />
      <div className="map-layout competition-layout">
        <aside className="run-sidebar">
          <h2>{t("controlOverview")}</h2>
          <p className="help-text">
            {shiftDate(asOf, -29)} — {asOf} · {data.runCount} {t("runs")}
          </p>
          {participantIds.map((id) => {
            const s = data.summaries[id];
            return (
              <div className="participant-summary" key={id}>
                <strong>
                  <i style={{ background: participantColors[id] }} />
                  {participantName(id, locale)}
                </strong>
                <p>
                  {s.runs} {t("runs")} · {t("activeDays")} {s.days.size} ·{" "}
                  {s.distanceKm.toFixed(2)} km
                </p>
                <span>
                  {t("controlledArea")} <b>{s.areaKm2.toFixed(2)} km²</b>
                </span>
              </div>
            );
          })}
          <p className="help-text">
            {t("controlTie")}: {data.tiedAreaKm2.toFixed(2)} km²
          </p>
          <button className="secondary" onClick={onImport}>
            {t("importForParticipant")}
          </button>
          <details className="control-rules">
            <summary>{t("experimentalRules")}</summary>
            <p>{t("controlFormula")}</p>
            <p>{t("controlWindow")}</p>
            <p>{t("controlLimits")}</p>
          </details>
        </aside>
        <div className="map-column">
          {!data.runCount && (
            <p className="empty-period" role="status">
              {t("noCompetitionRuns")}
            </p>
          )}
          <MapView
            inspection={inspection}
            tracks={[]}
            fitTracks={bounds}
            visited={[]}
            influenced={[]}
            competition={data}
            dark={dark}
            locale={locale}
            label={t("controlMap")}
            sample={dataset === "scenario"}
            focusKey={`${dataset}-${scenarioId}-${selectedCity}`}
          />
          <p className="help-text">
            {dataset === "scenario"
              ? t(
                  scenarioId === "olympic"
                    ? "scenarioExplanation"
                    : "claimSynthetic",
                )
              : t("sharedGeometryOnly")}
          </p>
        </div>
      </div>
    </section>
  );
}
