import { useEffect, useMemo, useState } from "react";
import { cellToLatLng } from "h3-js";
import { X } from "@phosphor-icons/react";
import { competition, type ControlSpot } from "./competition";
import { territorySamples } from "./territory-samples";
import { activityCity, cityChoices, cityName, mapCity } from "./cities";
import { participantColors, type UserId } from "./participants";
import { canLead, territoryData, type TerritoryFilter } from "./territory";
import { MapView } from "./MapView";
import type { Activity, Locale } from "./types";
export function runnerName(id: UserId, user: UserId, locale: Locale) {
  return id === user
    ? locale === "zh"
      ? "你"
      : "You"
    : ({ a: "Alex", b: "Jamie", c: "Robin" }[id] ??
        (locale === "zh" ? "跑者" : "Runner"));
}
export function TerritoryDetails({
  spot,
  user,
  locale,
  direct,
  onClose,
}: {
  spot: ControlSpot;
  user: UserId;
  locale: Locale;
  direct: number;
  onClose: () => void;
}) {
  const zh = locale === "zh",
    own = spot.contributions[user];
  const ranked = Object.entries(spot.contributions).sort(
    (a, b) => b[1]!.score - a[1]!.score,
  );
  const others = ranked
    .slice(3)
    .reduce((sum, [, c]) => sum + c!.sharePercent, 0);
  return (
    <section
      className="place-details territory-details"
      aria-label={zh ? "这里的跑者" : "Runners here"}
      aria-live="polite"
    >
      <header>
        <strong>
          {spot.winner === "tie"
            ? zh
              ? "这里目前并列领先"
              : "A shared lead here"
            : spot.winner === user
              ? zh
                ? "你目前领先"
                : "You currently lead"
              : `${runnerName(spot.winner, user, locale)} ${zh ? "目前领先" : "currently leads"}`}
        </strong>
        <button
          aria-label={zh ? "关闭位置详情" : "Close spot details"}
          onClick={onClose}
        >
          <X size={18} />
        </button>
      </header>
      {!own && <p>{zh ? "你还没有跑过这里。" : "You haven’t run here yet."}</p>}
      {own && (
        <>
          <ul className="territory-runners">
            {ranked.slice(0, 3).map(([id, c]) => (
              <li key={id}>
                <span>
                  <i style={{ background: participantColors[id as UserId] }} />
                  {runnerName(id as UserId, user, locale)}
                </span>
                <b>{c!.sharePercent || "<1"}%</b>
              </li>
            ))}
            {ranked.length > 3 && (
              <li>
                <span>{zh ? "其他" : "Others"}</span>
                <b>{others || "<1"}%</b>
              </li>
            )}
          </ul>
          {canLead(spot, user, direct) && (
            <p className="territory-hint">
              {zh
                ? "按当前情况，再经过这里 1 次预计可以领先。"
                : "At current contributions, one more run through here could put you in the lead."}
            </p>
          )}
          <p className="help-text">
            {zh
              ? `最近有 ${spot.participantCount} 位跑者来过这里。`
              : `${spot.participantCount} ${spot.participantCount === 1 ? "runner has" : "runners have"} been here recently.`}
          </p>
        </>
      )}
    </section>
  );
}
export function TerritoryView({
  records,
  today,
  locale,
  dark,
  user,
  demo,
  onDemo,
  onImport,
  mineRequest = 0,
}: {
  records: Activity[];
  today: string;
  locale: Locale;
  dark: boolean;
  user: UserId;
  demo: boolean;
  onDemo: () => void;
  onImport: () => void;
  mineRequest?: number;
}) {
  const zh = locale === "zh";
  const [filter, setFilter] = useState<TerritoryFilter>(
    mineRequest ? "mine" : "all",
  );
  useEffect(() => {
    if (mineRequest) setFilter("mine");
  }, [mineRequest]);
  const key = `rc-territory-city-${demo ? "sample" : "personal"}`;
  const [cities, setCities] = useState<Record<string, string>>(() => {
    try {
      const value = JSON.parse(
        localStorage.getItem("rc-territory-cities") || "{}",
      );
      return value && typeof value === "object" && !Array.isArray(value)
        ? value
        : {};
    } catch {
      return {};
    }
  });
  const source = useMemo(
    () => (demo ? territorySamples(today) : records),
    [demo, today, records],
  );
  const city = mapCity(source, cities[key] || "");
  const choices = useMemo(() => cityChoices(source), [source]);
  const active = useMemo(
    () => source.filter((a) => activityCity(a).id === city),
    [source, city],
  );
  const data = useMemo(() => competition(active, today), [active, today]);
  const visible = useMemo(
    () => territoryData(data, user, filter),
    [data, user, filter],
  );
  const bounds = useMemo(
    () => [
      [...data.cells.keys()].map((id) => {
        const [lat, lon] = cellToLatLng(id);
        return { lat, lon };
      }),
    ],
    [data],
  );
  return (
    <section className="territory-view">
      <div className="territory-toolbar">
        <label>
          {zh ? "城市" : "City"}
          <select
            aria-label={zh ? "城市" : "City"}
            value={city}
            disabled={!choices.length}
            onChange={(e) => {
              const next = { ...cities, [key]: e.target.value };
              setCities(next);
              try {
                localStorage.setItem(
                  "rc-territory-cities",
                  JSON.stringify(next),
                );
              } catch {}
            }}
          >
            {!choices.length && (
              <option value="">{zh ? "暂无城市" : "No city yet"}</option>
            )}
            {choices.map(({ city: c }) => (
              <option key={c.id} value={c.id}>
                {cityName(c, locale)}
              </option>
            ))}
          </select>
        </label>
        <div
          className="period-options"
          role="group"
          aria-label={zh ? "领地筛选" : "Territory filters"}
        >
          {(["all", "mine", "near"] as const).map((v, i) => (
            <button
              key={v}
              aria-pressed={filter === v}
              onClick={() => setFilter(v)}
            >
              {
                (zh
                  ? ["全部", "我的", "可拿下"]
                  : ["All", "Mine", "Within reach"])[i]
              }
            </button>
          ))}
        </div>
      </div>
      <p className="help-text">
        {demo
          ? zh
            ? "北京示例 · 你和两位模拟跑者 · 示意路线"
            : "Beijing example · you + two simulated runners · illustrative routes"
          : zh
            ? "当前浏览器的记录 · 尚未与其他设备共享"
            : "Runs in this browser · not shared with other devices"}{" "}
        ·{" "}
        <button className="inline-link" onClick={onDemo}>
          {demo
            ? zh
              ? "查看我的记录"
              : "Use my records"
            : zh
              ? "体验示例"
              : "Try the example"}
        </button>
      </p>
      <p className="territory-intro" hidden={!visible.cells.size}>
        {filter === "all"
          ? zh
            ? "颜色代表当前领先者。点一个位置，看看谁也在这里跑。"
            : "Colors show who currently leads. Select a spot to see who else runs here."
          : filter === "mine"
            ? zh
              ? "这里都有你的参与。颜色表示当前领先者。"
              : "You contribute to every spot shown. Colors show the current leader."
            : zh
              ? "这些地方你已参与，再跑一次可能就能领先。"
              : "You already contribute here. Another run could put you in the lead."}
      </p>
      {!visible.cells.size && (
        <div className="territory-empty" role="status">
          <strong>
            {filter === "near"
              ? zh
                ? "暂时没有接近领先的位置"
                : "No close leads right now"
              : filter === "mine"
                ? zh
                  ? "你的参与，从一次跑步开始"
                  : "Your part starts with a run"
                : zh
                  ? "让第一条跑步点亮这里"
                  : "Start with your first run"}
          </strong>
          <p>
            {zh
              ? "照常跑步就好，跑完回来看看地图。"
              : "Enjoy your usual run, then come back to see your map."}
          </p>
          <button className="primary" onClick={onImport}>
            {zh ? "上传跑步记录" : "Upload a run"}
          </button>
        </div>
      )}
      <MapView
        tracks={[]}
        fitTracks={bounds}
        visited={[]}
        influenced={[]}
        competition={visible}
        territory={{ user, filter }}
        dark={dark}
        locale={locale}
        label={zh ? "领地地图" : "Territory"}
        sample={demo}
        focusKey={`territory-${demo}-${city}-${filter}-${user}`}
      />
      <p className="help-text">
        {zh
          ? "根据最近 30 天的跑步计算。"
          : "Based on runs from the last 30 days."}
      </p>
    </section>
  );
}
