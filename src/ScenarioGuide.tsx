import { latLngToCell } from "h3-js";
import { claimPoint, type ClaimScenarioId } from "./claim-scenarios";
import type { Locale } from "./types";
import { copy } from "./i18n";
export const scenarioGuides: Record<
  ClaimScenarioId,
  {
    zh: string;
    en: string;
    points: [
      number,
      number,
      "small" | "large" | "overlap" | "left" | "right" | "route",
    ][];
  }
> = {
  "nested-once": {
    zh: "A 跑一个大圈，B 跑其中的小圈，各一次。观察小圈内与大圈独有区域的领先者是否不同。",
    en: "A runs a large loop and B a small loop inside it, once each. Compare the shared interior with the area covered only by A.",
    points: [
      [875, 875, "small"],
      [1800, 1800, "large"],
    ],
  },
  "nested-repeat": {
    zh: "A 跑大圈 4 次，B 跑小圈 20 次。观察持续回到小范围，如何改变局部贡献。",
    en: "A runs the large loop 4 times; B runs the small loop 20 times. Inspect how repeated visits change local contributions.",
    points: [
      [875, 875, "small"],
      [1800, 1800, "large"],
    ],
  },
  "laps-sessions": {
    zh: "A 一次跑 20 圈，B 分 20 天各跑一圈。两者总距离相同，但独立记录和活跃天数不同。",
    en: "A runs 20 laps in one session; B runs one lap on each of 20 days. Distance is equal; sessions and active days differ.",
    points: [[875, 875, "small"]],
  },
  "direct-interior": {
    zh: "A 直接跑过内部道路 20 次，B 在外围绕圈 10 次。比较跑过道路和只被圈入的位置。",
    en: "A passes through an interior road 20 times; B encloses it 10 times. Compare the road with an enclosure-only spot.",
    points: [
      [875, 875, "route"],
      [1800, 1800, "large"],
    ],
  },
  "mixed-loops": {
    zh: "A 的一次记录包含大小两个圈。分别查看内部贡献：小圈按自身面积计算，不受大圈面积影响。",
    en: "One recording by A contains a large and a small loop. Inspect each interior: the small loop uses its own area, without dilution by the large loop.",
    points: [
      [3200, 200, "small"],
      [1000, 1000, "large"],
    ],
  },
  overlap: {
    zh: "同一次记录的两个圈部分重叠。查看重叠处：每个位置仍只计一份圈内贡献。",
    en: "Two loops partially overlap in one recording. Inspect the overlap: each spot still receives only one enclosure contribution.",
    points: [
      [1200, 1200, "overlap"],
      [400, 400, "left"],
      [2000, 2000, "right"],
    ],
  },
  "figure-eight": {
    zh: "一条 8 字路线形成左右两个闭环。分别检查它们的内部，每个闭环独立计算。",
    en: "A figure-eight creates two separate interiors. Inspect either side; each face is scored independently.",
    points: [
      [-400, 0, "left"],
      [400, 0, "right"],
    ],
  },
  "outback-loop": {
    zh: "折返路段和闭环同时存在。查看折返路段的直接贡献，以及闭环内部的圈入贡献。",
    en: "An out-and-back stem joins a loop. Compare direct passage on the stem with enclosure inside the loop.",
    points: [
      [-500, 0, "route"],
      [200, 200, "small"],
    ],
  },
  tie: {
    zh: "A、B 在相同日期各跑相同路线一次。贡献相同的位置显示并列，不随机指定领先者。",
    en: "A and B each run the same route on the same date. Equal contributions remain tied, without choosing an arbitrary leader.",
    points: [[875, 875, "small"]],
  },
  expiry: {
    zh: "A 的记录今天刚好还在窗口内，B 的记录较新。点击“+1 天”，观察 A 退出后结果如何变化。",
    en: "A’s run is on the last eligible date; B’s run is newer. Advance one day to observe A’s contribution expire.",
    points: [[875, 875, "small"]],
  },
};
export function ScenarioGuide({
  id,
  locale,
  onInspect,
  onStep,
  index,
  total,
  available,
}: {
  id: ClaimScenarioId | "olympic";
  locale: Locale;
  onInspect: (cell: string) => void;
  onStep: (step: number) => void;
  index: number;
  total: number;
  available: Set<string>;
}) {
  const t = (key: string) => copy(locale, key),
    guide = id === "olympic" ? null : scenarioGuides[id];
  return (
    <section className="scenario-guide" aria-label={t("labGuide")}>
      <div className="scenario-guide-heading">
        <strong>{t("labGuide")}</strong>
        <div className="scenario-pager">
          <button
            aria-label={t("labPrevious")}
            disabled={index === 0}
            onClick={() => onStep(-1)}
          >
            ←
          </button>
          <span>
            {index + 1} / {total}
          </span>
          <button
            aria-label={t("labNext")}
            disabled={index === total - 1}
            onClick={() => onStep(1)}
          >
            →
          </button>
        </div>
      </div>
      <p>{guide ? guide[locale] : t("scenarioExplanation")}</p>
      {guide && (
        <div className="scenario-probes">
          {guide.points.map(([x, y, label]) => {
            const p = claimPoint(x, y),
              cell = latLngToCell(p.lat, p.lon, 11);
            return (
              <button
                className="secondary"
                key={label}
                disabled={!available.has(cell)}
                onClick={() => onInspect(cell)}
              >
                {t(`labProbe_${label}`)} ↗
              </button>
            );
          })}
        </div>
      )}
      <small>{t("labGuideHint")}</small>
    </section>
  );
}
