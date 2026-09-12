import type { Locale } from "./types";
import type { territoryUpdate } from "./territory";
export type RunUpdate = ReturnType<typeof territoryUpdate>;
export function feedbackKind(update: RunUpdate) {
  return update.joined > 0 || update.leading > 0
    ? "expanded"
    : update.strengthened
      ? "strengthened"
      : "unchanged";
}
export function RunFeedback({
  update,
  locale,
  onView,
  onReturn,
  onDismiss,
}: {
  update: RunUpdate;
  locale: Locale;
  onView: () => void;
  onReturn: () => void;
  onDismiss: () => void;
}) {
  const zh = locale === "zh",
    kind = feedbackKind(update);
  const area = (value: number) =>
    value > 0 && value < 0.01 ? "<0.01" : value.toFixed(2);
  return (
    <section className="run-feedback" role="status">
      <div>
        <strong>
          {kind === "unchanged"
            ? zh
              ? "跑步记录已保存"
              : "Run saved"
            : zh
              ? "这次跑步更新了你的领地"
              : "Your run updated your territory"}
        </strong>
        {kind === "expanded" ? (
          <p>
            {zh ? "新参与" : "New participation"} {area(update.joined)} km² ·{" "}
            {zh ? "新领先" : "New leads"} {area(update.leading)} km²
          </p>
        ) : (
          <p>
            {kind === "strengthened"
              ? zh
                ? "你在一些常跑区域的参与更强了。"
                : "Your contribution grew in some familiar places."
              : zh
                ? "这次暂时没有改变最近 30 天的领地。"
                : "This run did not change your territory for the last 30 days."}
          </p>
        )}
      </div>
      <button
        className="primary"
        onClick={kind === "unchanged" ? onReturn : onView}
      >
        {kind === "unchanged"
          ? zh
            ? "返回我的地图"
            : "Back to My Map"
          : zh
            ? "查看我的领地"
            : "View my territory"}
      </button>
      <button
        className="icon-button"
        aria-label={zh ? "关闭反馈" : "Dismiss update"}
        onClick={onDismiss}
      >
        ×
      </button>
    </section>
  );
}
