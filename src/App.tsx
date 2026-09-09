import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  ArrowLeft,
  UploadSimple,
  DownloadSimple,
  PersonSimpleRun,
  Globe,
  Sun,
  Moon,
  Desktop,
  Check,
  CheckCircle,
  WarningCircle,
  Question,
  Trash,
  MapTrifold,
  ClockCounterClockwise,
  X,
  FileArrowUp,
  ArrowCounterClockwise,
  DeviceMobile,
  Plus,
  FloppyDisk,
} from "@phosphor-icons/react";
import type { Activity, Locale, Theme } from "./types";
import { copy, detectLocale, type MessageKey } from "./i18n";
import { samples } from "./samples";
import { areaKm2, union, TrackError } from "./engine";
import { parseGPX, MAX_FILE_BYTES, fingerprint } from "./importer";
import {
  backupData,
  loadActivities,
  saveActivity,
  removeActivity,
  readBackup,
  saveBatch,
} from "./storage";
import { MapView } from "./MapView";

function preference(key: string, fallback: string) {
  try {
    return localStorage.getItem(key) ?? fallback;
  } catch {
    return fallback;
  }
}
function storePreference(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
  } catch {
    /* UI preferences are optional; activity errors are reported separately. */
  }
}
function download(content: string, name: string, type = "application/json") {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = name;
  anchor.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
function Dialog({
  title,
  children,
  onClose,
  wide = false,
}: {
  title: string;
  children: ReactNode;
  onClose: () => void;
  wide?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);
  return (
    <dialog
      className={wide ? "dialog wide" : "dialog"}
      ref={ref}
      onCancel={onClose}
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          const r = e.currentTarget.getBoundingClientRect();
          if (
            e.clientX < r.left ||
            e.clientX > r.right ||
            e.clientY < r.top ||
            e.clientY > r.bottom
          )
            onClose();
        }
      }}
      aria-labelledby="dialog-title"
    >
      <div className="dialog-heading">
        <h2 id="dialog-title">{title}</h2>
        <button
          className="icon-button"
          onClick={onClose}
          aria-label="Close / 关闭"
        >
          <X size={22} />
        </button>
      </div>
      {children}
    </dialog>
  );
}
export function App() {
  const [language, setLanguage] = useState(() => {
    const p = preference("rc-language", "auto");
    return ["auto", "zh", "en"].includes(p) ? p : "auto";
  });
  const [browserLocale, setBrowserLocale] = useState(() =>
    detectLocale(navigator.languages),
  );
  const locale: Locale =
    language === "auto" ? browserLocale : (language as Locale);
  const [theme, setTheme] = useState<Theme>(() => {
    const p = preference("rc-theme", "system");
    return ["system", "light", "dark"].includes(p) ? (p as Theme) : "system";
  });
  const [systemDark, setSystemDark] = useState(
    () => matchMedia("(prefers-color-scheme: dark)").matches,
  );
  const dark = theme === "dark" || (theme === "system" && systemDark);
  const [online, setOnline] = useState(navigator.onLine),
    [records, setRecords] = useState<Activity[]>([]),
    [loaded, setLoaded] = useState(false);
  const [demo, setDemo] = useState(true),
    [selectedId, setSelectedId] = useState(samples[0].id),
    [page, setPage] = useState<"map" | "history">("map");
  const [modal, setModal] = useState<
    | "upload"
    | "rules"
    | "settings"
    | "delete"
    | "details"
    | "install"
    | "restore"
    | null
  >(null);
  const [preview, setPreview] = useState<Activity | null>(null),
    [backupPreview, setBackupPreview] = useState<Activity[] | null>(null),
    [busy, setBusy] = useState(false),
    [toast, setToast] = useState<{ key: string; error?: boolean } | null>(null),
    [importError, setImportError] = useState<string | null>(null),
    [dragging, setDragging] = useState(false),
    [all, setAll] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null),
    backupInput = useRef<HTMLInputElement>(null);
  const t = (key: MessageKey | string) => copy(locale, key);
  const sorted = useMemo(
    () =>
      [...records].sort(
        (a, b) =>
          b.date.localeCompare(a.date) ||
          b.createdAt.localeCompare(a.createdAt),
      ),
    [records],
  );
  const active = demo ? samples : sorted;
  const selected =
    preview ?? active.find((a) => a.id === selectedId) ?? active[0];
  const allCells = useMemo(() => union(active), [active]),
    personalCells = useMemo(() => union(records), [records]);
  const shownCells =
    all && !preview ? allCells : (selected ?? { visited: [], influenced: [] });
  const shownTracks = useMemo(
    () =>
      all && !preview
        ? active.flatMap((a) => a.tracks)
        : (selected?.tracks ?? []),
    [all, preview, active, selected],
  );
  const name = (a: Activity) =>
    locale === "en" ? (a.nameEn ?? a.name) : a.name;
  const number = (n: number, digits = 0) =>
    new Intl.NumberFormat(locale === "zh" ? "zh-CN" : "en-US", {
      maximumFractionDigits: digits,
      minimumFractionDigits: digits,
    }).format(n);
  const date = (value: string, full = false) =>
    new Intl.DateTimeFormat(locale === "zh" ? "zh-CN" : "en-US", {
      month: full ? "long" : "2-digit",
      day: "2-digit",
      ...(full ? { year: "numeric" as const } : {}),
      timeZone: "UTC",
    }).format(new Date(value + "T12:00:00Z"));
  useEffect(() => {
    let alive = true;
    loadActivities()
      .then((data) => {
        if (!alive) return;
        setRecords(data);
        if (data.length) {
          setDemo(false);
          setSelectedId(
            [...data].sort((a, b) => b.date.localeCompare(a.date))[0].id,
          );
        }
        setLoaded(true);
      })
      .catch(() => {
        if (alive) {
          setToast({ key: "storageError", error: true });
          setLoaded(true);
        }
      });
    return () => {
      alive = false;
    };
  }, []);
  useEffect(() => {
    const media = matchMedia("(prefers-color-scheme: dark)"),
      onTheme = () => setSystemDark(media.matches),
      onLanguage = () => setBrowserLocale(detectLocale(navigator.languages)),
      onOnline = () => setOnline(navigator.onLine);
    media.addEventListener("change", onTheme);
    window.addEventListener("languagechange", onLanguage);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOnline);
    return () => {
      media.removeEventListener("change", onTheme);
      window.removeEventListener("languagechange", onLanguage);
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOnline);
    };
  }, []);
  useEffect(() => {
    document.documentElement.dataset.theme = dark ? "dark" : "light";
    document.documentElement.lang = locale === "zh" ? "zh-CN" : "en";
    document.title =
      locale === "zh"
        ? "跑马圈地 · 每一次常跑，都留下积累"
        : "Run & Claim · Every run leaves a trace";
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute("content", dark ? "#101923" : "#ffffff");
    storePreference("rc-theme", theme);
    storePreference("rc-language", language);
  }, [dark, locale, theme, language]);
  useEffect(() => {
    if (!toast || toast.error) return;
    const timeout = setTimeout(() => setToast(null), 5000);
    return () => clearTimeout(timeout);
  }, [toast]);
  function openImport() {
    setImportError(null);
    setModal("upload");
  }
  async function importFile(file?: File) {
    if (!file) return;
    setImportError(null);
    if (!file.name.toLowerCase().endsWith(".gpx")) {
      setImportError("fileType");
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      setImportError("tooLarge");
      return;
    }
    setBusy(true);
    try {
      const activity = await parseGPX(await file.text(), file.name);
      if (records.some((a) => a.fingerprint === activity.fingerprint)) {
        setImportError("duplicate");
        return;
      }
      setPreview(activity);
      setAll(false);
      setPage("map");
      setModal(null);
    } catch (e) {
      setImportError(e instanceof TrackError ? e.code : "genericError");
    } finally {
      setBusy(false);
      if (fileInput.current) fileInput.current.value = "";
    }
  }
  async function save() {
    if (!preview || busy) return;
    if (
      !preview.name.trim() ||
      !/^\d{4}-\d{2}-\d{2}$/.test(preview.date) ||
      !Number.isFinite(Date.parse(preview.date))
    ) {
      setToast({ key: "required", error: true });
      return;
    }
    setBusy(true);
    try {
      const identity = preview.warnings.includes("noDate")
        ? await fingerprint(preview.tracks, preview.date)
        : preview.fingerprint;
      if (records.some((a) => a.fingerprint === identity)) {
        setToast({ key: "duplicate", error: true });
        return;
      }
      const activity = {
        ...preview,
        name: preview.name.trim(),
        fingerprint: identity,
      };
      await saveActivity(activity);
      setRecords((old) => [...old, activity]);
      setDemo(false);
      setSelectedId(activity.id);
      setPreview(null);
      setToast({ key: "saved" });
    } catch {
      setToast({ key: "storageError", error: true });
    } finally {
      setBusy(false);
    }
  }
  async function deleteSelected() {
    if (!selected || selected.source !== "gpx" || busy) return;
    setBusy(true);
    try {
      await removeActivity(selected.id);
      setRecords((old) => old.filter((a) => a.id !== selected.id));
      setSelectedId("");
      setModal(null);
      setToast({ key: "deleted" });
    } catch {
      setToast({ key: "storageError", error: true });
    } finally {
      setBusy(false);
    }
  }
  function exportBackup() {
    if (!records.length) {
      setToast({ key: "noBackup" });
      return;
    }
    download(
      backupData(records),
      `run-claim-backup-${new Date().toISOString().slice(0, 10)}.json`,
    );
    setToast({ key: "exported" });
  }
  async function chooseBackup(file?: File) {
    if (!file) return;
    setBusy(true);
    try {
      if (file.size > 30 * 1024 * 1024) throw new TrackError("tooLarge");
      const parsed = await readBackup(await file.text()),
        known = new Set(records.map((a) => a.fingerprint));
      const unique = parsed.filter((a) => {
        if (known.has(a.fingerprint)) return false;
        known.add(a.fingerprint);
        return true;
      });
      setBackupPreview(unique);
      setModal("restore");
    } catch (e) {
      setToast({
        key: e instanceof TrackError ? e.code : "invalidBackup",
        error: true,
      });
    } finally {
      setBusy(false);
      if (backupInput.current) backupInput.current.value = "";
    }
  }
  async function confirmRestore() {
    if (!backupPreview) return;
    setBusy(true);
    try {
      await saveBatch(backupPreview);
      setRecords((old) => [...old, ...backupPreview]);
      setDemo(false);
      setSelectedId(backupPreview[0]?.id ?? "");
      setModal(null);
      setBackupPreview(null);
      setToast({ key: "restored" });
    } catch {
      setToast({ key: "storageError", error: true });
    } finally {
      setBusy(false);
    }
  }
  function sampleGPX() {
    const sample = samples[0];
    let index = 0;
    const xml = `<?xml version="1.0" encoding="UTF-8"?><gpx version="1.1" creator="Run &amp; Claim sample" xmlns="http://www.topografix.com/GPX/1/1"><trk><name>Sample forest run</name>${sample.tracks.map((track) => `<trkseg>${track.map((p) => `<trkpt lat="${p.lat}" lon="${p.lon}"><time>${new Date(Date.parse("2026-09-09T00:00:00Z") + index++ * 5000).toISOString()}</time></trkpt>`).join("")}</trkseg>`).join("")}</trk></gpx>`;
    download(xml, "run-claim-sample.gpx", "application/gpx+xml");
  }
  const ThemeIcon = theme === "system" ? Desktop : dark ? Moon : Sun;
  const closeModal = () => {
    if (!busy) setModal(null);
  };
  return (
    <>
      <header className="app-header">
        <a
          className="brand"
          href="#"
          onClick={(e) => {
            e.preventDefault();
            setPage("map");
          }}
        >
          <PersonSimpleRun size={35} weight="bold" />
          <span>{t("brand")}</span>
        </a>
        <nav
          className="desktop-nav"
          aria-label={locale === "zh" ? "主导航" : "Main navigation"}
        >
          <button
            className={page === "map" ? "active" : ""}
            onClick={() => setPage("map")}
          >
            {t("map")}
          </button>
          <button
            className={page === "history" ? "active" : ""}
            onClick={() => {
              setPreview(null);
              setPage("history");
            }}
          >
            {t("activities")}
          </button>
        </nav>
        <div className="header-actions">
          <button
            className="preference-button"
            onClick={() => setModal("settings")}
            aria-label={t("language")}
          >
            <Globe size={19} />
            <span>{locale === "zh" ? "中文" : "EN"}</span>
          </button>
          <button
            className="preference-button theme-button"
            onClick={() => setModal("settings")}
            aria-label={t("theme")}
          >
            <ThemeIcon size={20} />
            <span>{t(theme)}</span>
          </button>
          <button
            className="primary import-button"
            onClick={openImport}
            disabled={busy}
          >
            <UploadSimple size={20} />
            <span>{t("import")}</span>
            <span className="mobile-import-label">
              {locale === "zh" ? "导入" : "Import"}
            </span>
          </button>
        </div>
      </header>
      {!online && (
        <div className="offline-banner" role="status">
          {t("offline")}
        </div>
      )}
      <main className={`app-main ${preview ? "is-preview" : ""}`}>
        <section className="page-heading">
          <div>
            <p className="eyebrow mobile-eyebrow">RUN & CLAIM / 01</p>
            <h1>
              {preview
                ? t("previewText")
                : page === "history"
                  ? t("historySubtitle")
                  : t("headline")}
            </h1>
            <div className="subtitle">
              <span
                className={`status-dot ${demo && !preview ? "sample-dot" : ""}`}
              />
              <span>
                {preview
                  ? t("preview")
                  : demo && page === "map"
                    ? t("sample")
                    : t("personal")}
              </span>
              <span className="subtitle-separator">·</span>
              <span>
                {preview
                  ? preview.date || t("noDate")
                  : demo && page === "map"
                    ? "2026.09.09"
                    : new Intl.DateTimeFormat(
                        locale === "zh" ? "zh-CN" : "en-US",
                        { year: "numeric", month: "2-digit", day: "2-digit" },
                      ).format(new Date())}
              </span>
              {demo && !preview && page === "map" && (
                <button
                  className="inline-link mode-link"
                  onClick={() => {
                    setDemo(false);
                    setSelectedId("");
                    setAll(false);
                  }}
                >
                  {t("yourMap")}
                  <ArrowRight size={14} />
                </button>
              )}
            </div>
          </div>
        </section>
        {page === "map" ? (
          <div className="map-layout">
            <aside
              className={`run-sidebar ${preview ? "preview-sidebar" : ""}`}
            >
              {preview ? (
                <>
                  <div className="sidebar-heading">
                    <span className="eyebrow">{t("preview")}</span>
                    <button
                      className="icon-button"
                      onClick={() => setPreview(null)}
                      aria-label={t("cancel")}
                    >
                      <X size={18} />
                    </button>
                  </div>
                  <label className="field-label">
                    {t("runName")}
                    <input
                      value={preview.name}
                      maxLength={100}
                      onChange={(e) =>
                        setPreview({ ...preview, name: e.target.value })
                      }
                    />
                  </label>
                  <label className="field-label">
                    {t("runDate")}
                    <input
                      type="date"
                      value={preview.date}
                      onChange={(e) =>
                        setPreview({ ...preview, date: e.target.value })
                      }
                    />
                  </label>
                  <div className="preview-distance">
                    {number(preview.distanceKm, 2)}
                    <span>km</span>
                  </div>
                  <div className="impact-stat-grid">
                    <div>
                      <span>{t("visited")}</span>
                      <strong>
                        {number(preview.visited.length)}
                        <small>{t("cells")}</small>
                      </strong>
                    </div>
                    <div>
                      <span>{t("influenced")}</span>
                      <strong>
                        {number(preview.influenced.length)}
                        <small>{t("cells")}</small>
                      </strong>
                    </div>
                  </div>
                  <div className="delta-list">
                    <span>
                      {t("newVisited")}
                      <strong>
                        +
                        {number(
                          preview.visited.filter(
                            (c) => !personalCells.visited.includes(c),
                          ).length,
                        )}
                      </strong>
                    </span>
                    <span>
                      {t("newInfluence")}
                      <strong>
                        +
                        {number(
                          preview.influenced.filter(
                            (c) =>
                              !personalCells.influenced.includes(c) &&
                              !personalCells.visited.includes(c),
                          ).length,
                        )}
                      </strong>
                    </span>
                  </div>
                  {!preview.loops && <p className="help-text">{t("noLoop")}</p>}
                  {preview.warnings
                    .filter((w) => w !== "noDate" || !preview.date)
                    .map((w) => (
                      <p className="warning-text" key={w}>
                        <WarningCircle size={16} />
                        {t(w)}
                      </p>
                    ))}
                  <button
                    className="primary save-button"
                    onClick={save}
                    disabled={busy || !preview.date || !preview.name.trim()}
                  >
                    <FloppyDisk size={19} />
                    {busy ? t("processing") : t("save")}
                  </button>
                  <button
                    className="text-button"
                    onClick={() => setPreview(null)}
                    disabled={busy}
                  >
                    {t("cancel")}
                  </button>
                  <p className="help-text preview-footnote">
                    {t("previewFooter")}
                  </p>
                </>
              ) : active.length ? (
                <>
                  <div className="sidebar-heading">
                    <h2>{t(demo ? "sampleRoutes" : "routes")}</h2>
                    {!demo && (
                      <span className="quiet-count">{active.length}</span>
                    )}
                  </div>
                  <div className="run-list">
                    {active.slice(0, 5).map((activity) => (
                      <button
                        key={activity.id}
                        className={`run-row ${selected?.id === activity.id && !all ? "selected" : ""}`}
                        onClick={() => {
                          setSelectedId(activity.id);
                          setAll(false);
                        }}
                      >
                        <span className="run-row-copy">
                          <strong>{name(activity)}</strong>
                          <span>
                            {number(activity.distanceKm, 2)} km{" "}
                            <span className="row-dot">·</span>{" "}
                            {date(activity.date)}
                          </span>
                        </span>
                        <ArrowRight className="row-arrow" size={19} />
                      </button>
                    ))}
                  </div>
                  <section className="impact">
                    <h2>{t(all ? "total" : "impact")}</h2>
                    <div className="impact-stat-grid">
                      <div>
                        <span>{t("visited")}</span>
                        <strong>
                          {number(shownCells.visited.length)}
                          <small>{t("cells")}</small>
                        </strong>
                      </div>
                      <div>
                        <span>{t("influenced")}</span>
                        <strong>
                          {number(shownCells.influenced.length)}
                          <small>{t("cells")}</small>
                        </strong>
                      </div>
                    </div>
                    <p className="help-text">{t("repeat")}</p>
                    <button
                      className="inline-link details-link"
                      onClick={() => setModal("details")}
                    >
                      {t(all ? "total" : "details")}
                      <ArrowRight size={19} />
                    </button>
                  </section>
                  <button
                    className={`all-runs ${all ? "is-selected" : ""}`}
                    onClick={() => setAll((v) => !v)}
                  >
                    <MapTrifold size={19} />
                    {all ? t("one") : t("all")}
                    <ArrowUpRight size={15} />
                  </button>
                </>
              ) : (
                <div className="empty-state sidebar-empty">
                  <MapTrifold size={46} weight="duotone" />
                  <h2>{t("emptyTitle")}</h2>
                  <p>{t("emptyText")}</p>
                  <button className="primary" onClick={openImport}>
                    <Plus size={19} />
                    {t("import")}
                  </button>
                  <button
                    className="inline-link"
                    onClick={() => {
                      setDemo(true);
                      setSelectedId(samples[0].id);
                    }}
                  >
                    {t("samples")}
                    <ArrowRight size={18} />
                  </button>
                </div>
              )}
            </aside>
            <MapView
              tracks={shownTracks}
              visited={shownCells.visited}
              influenced={shownCells.influenced}
              dark={dark}
              locale={locale}
              label={all ? t("total") : selected ? name(selected) : t("map")}
              sample={demo && !preview}
              focusKey={`${selected?.id ?? "empty"}-${all}`}
            />
          </div>
        ) : (
          <section className="history-section">
            <div className="history-toolbar">
              <span>
                {number(records.length)} {t("runs")}
              </span>
              <div>
                <button className="secondary" onClick={exportBackup}>
                  <DownloadSimple size={18} />
                  {t("backup")}
                </button>
                <button
                  className="secondary"
                  disabled={busy}
                  onClick={() => backupInput.current?.click()}
                >
                  <ArrowCounterClockwise size={18} />
                  {t("restore")}
                </button>
              </div>
            </div>
            {sorted.length ? (
              <div className="history-list">
                {sorted.map((activity) => (
                  <div className="history-row" key={activity.id}>
                    <span className="history-icon">
                      <PersonSimpleRun size={25} />
                    </span>
                    <button
                      className="history-title"
                      onClick={() => {
                        setDemo(false);
                        setSelectedId(activity.id);
                        setAll(false);
                        setPage("map");
                      }}
                    >
                      <strong>{name(activity)}</strong>
                      <span>{date(activity.date, true)} · GPX</span>
                    </button>
                    <span className="history-distance">
                      {number(activity.distanceKm, 2)}
                      <small> km</small>
                    </span>
                    <button
                      className="icon-button"
                      aria-label={`${t("delete")}: ${name(activity)}`}
                      onClick={() => {
                        setDemo(false);
                        setSelectedId(activity.id);
                        setModal("delete");
                      }}
                    >
                      <Trash size={19} />
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <div className="empty-state history-empty">
                <ClockCounterClockwise size={48} weight="duotone" />
                <h2>{t("emptyHistory")}</h2>
                <p>{t("emptyHistoryText")}</p>
                <button className="primary" onClick={openImport}>
                  <UploadSimple size={20} />
                  {t("import")}
                </button>
              </div>
            )}
          </section>
        )}
        <footer className="app-footer">
          <button onClick={() => setModal("rules")}>
            <Question size={18} />
            {t("rules")}
          </button>
          <div className="footer-right">
            <span>{t("local")}</span>
            <span className="footer-divider">/</span>
            <span>v0.1</span>
            <button
              className="install-button"
              onClick={() => setModal("install")}
              aria-label={t("install")}
            >
              <DeviceMobile size={19} />
            </button>
          </div>
        </footer>
      </main>
      <nav
        className="mobile-nav"
        aria-label={locale === "zh" ? "底部导航" : "Bottom navigation"}
      >
        <button
          className={page === "map" ? "active" : ""}
          onClick={() => setPage("map")}
        >
          <MapTrifold size={22} weight={page === "map" ? "fill" : "regular"} />
          {t("map")}
        </button>
        <button
          className={page === "history" ? "active" : ""}
          onClick={() => {
            setPage("history");
            setPreview(null);
          }}
        >
          <ClockCounterClockwise size={22} />
          {t("activities")}
        </button>
        <button onClick={() => setModal("settings")}>
          <ThemeIcon size={22} />
          {t("settings")}
        </button>
      </nav>
      <input
        ref={fileInput}
        type="file"
        accept=".gpx,application/gpx+xml"
        hidden
        onChange={(e) => importFile(e.target.files?.[0])}
      />
      <input
        ref={backupInput}
        type="file"
        accept=".json,application/json"
        hidden
        onChange={(e) => chooseBackup(e.target.files?.[0])}
      />
      {modal === "upload" && (
        <Dialog title={t("import")} onClose={closeModal}>
          <p className="dialog-intro">{t("gpxHint")}</p>
          <button
            className={`drop-zone ${dragging ? "dragging" : ""}`}
            disabled={busy}
            onClick={() => fileInput.current?.click()}
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragging(false);
              if (!busy) importFile(e.dataTransfer.files[0]);
            }}
          >
            <span className="upload-icon">
              {busy ? (
                <span className="spinner" />
              ) : (
                <FileArrowUp size={38} weight="duotone" />
              )}
            </span>
            <strong>{busy ? t("processing") : t("drop")}</strong>
            <span>{t("uploadHint")}</span>
            <span className="choose-file">
              {t("pick")}
              <ArrowUpRight size={16} />
            </span>
          </button>
          {importError && (
            <p className="error-message" role="alert">
              <WarningCircle size={18} />
              {t(importError)}
            </p>
          )}
          <p className="privacy-note">
            <CheckCircle size={17} />
            {t("uploadLocal")}
          </p>
          <div className="dialog-bottom">
            <span>{t("sample")}</span>
            <button className="inline-link" onClick={sampleGPX}>
              {t("downloadSample")}
              <DownloadSimple size={17} />
            </button>
          </div>
        </Dialog>
      )}
      {modal === "settings" && (
        <Dialog title={t("settings")} onClose={closeModal}>
          <fieldset>
            <legend>
              <Globe size={20} />
              {t("language")}
            </legend>
            <div className="option-group">
              {[
                ["auto", t("auto")],
                ["zh", "简体中文"],
                ["en", "English"],
              ].map(([value, label]) => (
                <button
                  className={language === value ? "chosen" : ""}
                  aria-pressed={language === value}
                  key={value}
                  onClick={() => setLanguage(value)}
                >
                  {label}
                  {language === value && <Check size={17} />}
                </button>
              ))}
            </div>
          </fieldset>
          <fieldset>
            <legend>
              <Sun size={20} />
              {t("theme")}
            </legend>
            <div className="theme-options">
              {(
                [
                  ["system", Desktop],
                  ["light", Sun],
                  ["dark", Moon],
                ] as const
              ).map(([value, Icon]) => (
                <button
                  key={value}
                  className={theme === value ? "chosen" : ""}
                  aria-pressed={theme === value}
                  onClick={() => setTheme(value)}
                >
                  <Icon size={26} />
                  <span>{t(value)}</span>
                </button>
              ))}
            </div>
          </fieldset>
          <div className="settings-backup">
            <button className="secondary" onClick={exportBackup}>
              <DownloadSimple size={18} />
              {t("backup")}
            </button>
            <button
              className="secondary"
              disabled={busy}
              onClick={() => backupInput.current?.click()}
            >
              <ArrowCounterClockwise size={18} />
              {t("restore")}
            </button>
          </div>
          <p className="help-text">{t("local")}</p>
          <button
            className="inline-link"
            onClick={() => {
              setPreview(null);
              setDemo(!demo);
              setSelectedId(samples[0].id);
              setAll(false);
              setPage("map");
              setModal(null);
            }}
          >
            {demo ? t("yourMap") : t("samples")}
            <ArrowRight size={17} />
          </button>
        </Dialog>
      )}
      {modal === "rules" && (
        <Dialog title={t("rulesTitle")} onClose={closeModal} wide>
          <p className="dialog-intro">{t("rulesLead")}</p>
          <div className="rules-content">
            {[1, 2, 3, 4].map((n) => (
              <section key={n}>
                <span className="rule-number">0{n}</span>
                <div>
                  <h3>{t(`rule${n}Title`)}</h3>
                  <p>{t(`rule${n}`)}</p>
                </div>
              </section>
            ))}
          </div>
          <p className="future-note">{t("ruleFuture")}</p>
        </Dialog>
      )}
      {modal === "details" && selected && (
        <Dialog title={all ? t("total") : name(selected)} onClose={closeModal}>
          <p className="dialog-intro">
            {all
              ? `${active.length} ${t("runs")}`
              : `${date(selected.date, true)} · ${selected.source === "sample" ? t("sample") : "GPX"}`}
          </p>
          <div className="detail-distance">
            {number(
              all
                ? active.reduce((s, a) => s + a.distanceKm, 0)
                : selected.distanceKm,
              2,
            )}
            <small> km</small>
          </div>
          <div className="detail-rows">
            <div>
              <span>{t("visited")}</span>
              <strong>
                {number(shownCells.visited.length)} {t("cells")}
              </strong>
            </div>
            <div>
              <span>{t("influenced")}</span>
              <strong>
                {number(shownCells.influenced.length)} {t("cells")}
              </strong>
            </div>
            <div>
              <span>{t("area")}</span>
              <strong>{number(areaKm2(shownCells.influenced), 2)} km²</strong>
            </div>
            {!all && (
              <div>
                <span>{t("loops")}</span>
                <strong>{selected.loops}</strong>
              </div>
            )}
          </div>
          <p className="help-text">{t("repeat")}</p>
          {demo ? (
            <p className="help-text">{t("undoSample")}</p>
          ) : (
            !all && (
              <button
                className="danger-text"
                onClick={() => setModal("delete")}
              >
                <Trash size={17} />
                {t("delete")}
              </button>
            )
          )}
        </Dialog>
      )}
      {modal === "delete" && (
        <Dialog title={t("deleteTitle")} onClose={closeModal}>
          <p className="dialog-intro">{t("deleteText")}</p>
          <p className="delete-name">{selected && name(selected)}</p>
          <div className="dialog-actions">
            <button className="secondary" disabled={busy} onClick={closeModal}>
              {t("cancel")}
            </button>
            <button className="danger" disabled={busy} onClick={deleteSelected}>
              <Trash size={18} />
              {t("delete")}
            </button>
          </div>
        </Dialog>
      )}
      {modal === "restore" && (
        <Dialog title={t("restorePreview")} onClose={closeModal}>
          <p className="dialog-intro">{t("backupMerge")}</p>
          <p className="restore-count">
            {backupPreview?.length ?? 0} {t("runs")}
          </p>
          <div className="dialog-actions">
            <button className="secondary" onClick={closeModal} disabled={busy}>
              {t("cancel")}
            </button>
            <button
              className="primary"
              onClick={confirmRestore}
              disabled={busy}
            >
              {t("confirmRestore")}
            </button>
          </div>
        </Dialog>
      )}
      {modal === "install" && (
        <Dialog title={t("installTitle")} onClose={closeModal}>
          <DeviceMobile
            className="install-illustration"
            size={54}
            weight="duotone"
          />
          <p className="dialog-intro">{t("installText")}</p>
          <button className="primary" onClick={closeModal}>
            {t("close")}
          </button>
        </Dialog>
      )}
      {toast && (
        <div
          className={`toast ${toast.error ? "toast-error" : ""}`}
          role={toast.error ? "alert" : "status"}
        >
          {toast.error ? (
            <WarningCircle size={21} />
          ) : (
            <CheckCircle size={21} />
          )}
          <span>{t(toast.key)}</span>
          <button aria-label={t("dismiss")} onClick={() => setToast(null)}>
            <X size={18} />
          </button>
        </div>
      )}
      {!loaded && (
        <div className="boot-state" role="status">
          <span className="spinner" />
          {t("loading")}
        </div>
      )}
    </>
  );
}
