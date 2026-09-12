import { ParticipantPicker } from "./ParticipantPicker";
import {
  activityUser,
  isUserId,
  participantName,
  type UserId,
} from "./participants";
import { TerritoryView } from "./TerritoryView";
import { territoryUpdate } from "./territory";
import { CompetitionView } from "./CompetitionView";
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
  Flag,
  ClockCounterClockwise,
  X,
  FileArrowUp,
  ArrowCounterClockwise,
  DeviceMobile,
  Plus,
  FloppyDisk,
  PencilSimple,
} from "@phosphor-icons/react";
import type { Activity, City, Locale, Theme } from "./types";
import { copy, detectLocale, type MessageKey } from "./i18n";
import { samples } from "./samples";
import { areaKm2, union, TrackError } from "./engine";
import {
  MAX_FILE_BYTES,
  fingerprint,
  sameActivity,
  parseActivityFile,
} from "./importer";
import {
  backupData,
  loadActivities,
  saveActivity,
  renameActivity,
  removeActivities,
  restoreActivities,
  loadDeletedActivities,
  readBackup,
  saveBatch,
} from "./storage";
import {
  readActivityBatch,
  prepareBatch,
  type ImportEntry,
} from "./batch-import";
import { CityField } from "./CityField";
import {
  activityCity,
  cityChoices,
  cityName,
  defaultCity,
  mapCity,
  newestRunFirst,
} from "./cities";
import { activityName } from "./activity-names";
import { routeLinework } from "./route-geometry";
import {
  familiarity,
  periodActivities,
  localToday,
  type Period,
} from "./familiarity";
import { FamiliarityControls } from "./FamiliarityControls";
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
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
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
    | "rename"
    | "trash"
    | "delete"
    | "details"
    | "install"
    | "restore"
    | "batch"
    | null
  >(null);
  const [preview, setPreview] = useState<Activity | null>(null),
    [backupPreview, setBackupPreview] = useState<Activity[] | null>(null),
    [busy, setBusy] = useState(false),
    [toast, setToast] = useState<{ key: string; error?: boolean } | null>(null),
    [importError, setImportError] = useState<string | null>(null),
    [dragging, setDragging] = useState(false),
    [all, setAll] = useState(true);
  const [currentUser, setCurrentUser] = useState<UserId>(() => {
    const id = preference("rc-user", "a");
    return isUserId(id) ? id : "a";
  });
  const [importUser, setImportUser] = useState<UserId>(currentUser);
  const [mapKind, setMapKind] = useState<"personal" | "territory" | "lab">(
    "personal",
  );
  const competitionMode = mapKind === "lab",
    territoryMode = mapKind === "territory",
    sharedMode = competitionMode || territoryMode;
  const setCompetitionMode = (value: boolean) =>
    setMapKind(value ? "lab" : "personal");
  const [territoryRequest, setTerritoryRequest] = useState(0);
  const [feedbackCity, setFeedbackCity] = useState("");
  const [runFeedback, setRunFeedback] = useState<ReturnType<
    typeof territoryUpdate
  > | null>(null);
  const [historyCity, setHistoryCity] = useState(() =>
    preference("rc-history-city", "all"),
  );
  function chooseUser(id: UserId) {
    setCurrentUser(id);
    storePreference("rc-user", id);
    setDemo(false);
    setAll(true);
    setCheckedRuns([]);
    setSelectedId("");
  }
  function returnToMap() {
    setPage("map");
    setCompetitionMode(false);
    setAll(true);
    setPreview(null);
  }
  const [period, setPeriod] = useState<Period>("30d");
  const [today, setToday] = useState(localToday);
  useEffect(() => {
    const refresh = () => setToday(localToday());
    const timer = window.setInterval(refresh, 60000);
    window.addEventListener("focus", refresh);
    return () => {
      clearInterval(timer);
      window.removeEventListener("focus", refresh);
    };
  }, []);
  const [cityPreference, setCityPreference] = useState(() =>
    preference("rc-city", "latest"),
  );
  const [sampleCityPreference, setSampleCityPreference] = useState("latest");
  const [renameId, setRenameId] = useState<string | null>(null);
  const [nameDraft, setNameDraft] = useState("");
  const [nameError, setNameError] = useState<string | null>(null);
  const [manageRuns, setManageRuns] = useState(false);
  const [checkedRuns, setCheckedRuns] = useState<string[]>([]);
  const [deleteTargets, setDeleteTargets] = useState<string[]>([]);
  const [deletedRecords, setDeletedRecords] = useState<Activity[]>([]);
  const deletionRecords = records.filter((a) => deleteTargets.includes(a.id));
  const [cityEdit, setCityEdit] = useState<City | null>(null);
  const [cityError, setCityError] = useState(false);
  const [batchEntries, setBatchEntries] = useState<ImportEntry[]>([]);
  const [importProgress, setImportProgress] = useState({ done: 0, total: 0 });
  const fileInput = useRef<HTMLInputElement>(null),
    backupInput = useRef<HTMLInputElement>(null);
  const t = (key: MessageKey | string) => copy(locale, key);
  const ownRecords = useMemo(
    () => records.filter((a) => activityUser(a) === currentUser),
    [records, currentUser],
  );
  const visibleDeleted = deletedRecords.filter(
    (a) => activityUser(a) === currentUser,
  );
  const sorted = useMemo(
    () => [...ownRecords].sort(newestRunFirst),
    [ownRecords],
  );
  const source = demo && page === "map" ? samples : sorted;
  const cityOptions = useMemo(() => cityChoices(source), [source]);
  const selectedCity =
    page === "history"
      ? defaultCity(source, historyCity)
      : mapCity(source, demo ? sampleCityPreference : cityPreference);
  const active = useMemo(
    () =>
      source.filter(
        (a) => selectedCity === "all" || activityCity(a).id === selectedCity,
      ),
    [source, selectedCity],
  );
  const historyRecords = page === "history" ? active : sorted;
  function selectCity(value: string) {
    setCheckedRuns([]);
    if (page === "history") {
      setHistoryCity(value);
      storePreference("rc-history-city", value);
    } else if (demo) setSampleCityPreference(value);
    else {
      setCityPreference(value);
      storePreference("rc-city", value);
    }
    setSelectedId("");
    setAll(true);
  }
  function showSavedCity(activities: Activity[]) {
    const city = defaultCity(activities, "latest");
    setCityPreference(city);
    storePreference("rc-city", city);
  }

  const selected =
    preview ?? active.find((a) => a.id === selectedId) ?? active[0];
  const referenceDay = demo && page === "map" ? samples[0].date : today;
  const periodRuns = useMemo(
    () => periodActivities(active, period, referenceDay),
    [active, period, referenceDay],
  );
  const heat = useMemo(() => familiarity(periodRuns), [periodRuns]);
  const allCells = heat,
    personalCells = useMemo(
      () =>
        union(
          records.filter(
            (a) =>
              activityUser(a) ===
              (preview ? activityUser(preview) : currentUser),
          ),
        ),
      [records, preview, currentUser],
    );
  const shownCells =
    all && !preview ? allCells : (selected ?? { visited: [], influenced: [] });
  const exploredArea = (cells: { visited: string[]; influenced: string[] }) =>
    areaKm2([...new Set([...cells.visited, ...cells.influenced])]);
  const shownDistance =
    all && !preview
      ? periodRuns.reduce((sum, a) => sum + a.distanceKm, 0)
      : (selected?.distanceKm ?? 0);
  const newArea = preview
    ? exploredArea(
        union([
          ...records.filter((a) => activityUser(a) === activityUser(preview)),
          preview,
        ]),
      ) - exploredArea(personalCells)
    : 0;
  const shownTracks = useMemo(
    () =>
      all && !preview
        ? periodRuns.flatMap((a) => routeLinework(a.tracks))
        : routeLinework(selected?.tracks ?? []),
    [all, preview, periodRuns, selected],
  );
  const name = (a: Activity) => activityName(a, locale);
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
    Promise.all([loadActivities(), loadDeletedActivities()])
      .then(([data, deleted]) => {
        setDeletedRecords(deleted);
        if (!alive) return;
        setRecords(data);
        if (data.length) {
          setDemo(false);
          setSelectedId([...data].sort(newestRunFirst)[0].id);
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
    setImportUser(currentUser);
    setImportError(null);
    setModal("upload");
  }
  async function importFiles(files: File[]) {
    if (!files.length || busy) return;
    setImportError(null);
    setBusy(true);
    setImportProgress({ done: 0, total: files.length });
    try {
      const entries = await readActivityBatch(
        files,
        records,
        (done) => setImportProgress({ done, total: files.length }),
        async (file) => ({
          ...(await parseActivityFile(file)),
          userId: importUser,
        }),
      );
      if (entries.length === 1) {
        if (entries[0].error) {
          setImportError(entries[0].error);
          return;
        }
        setCompetitionMode(false);
        setPreview(entries[0].activity!);
        setAll(false);
        setPage("map");
        setModal(null);
      } else {
        setBatchEntries(entries);
        setModal("batch");
      }
    } catch (e) {
      setImportError(e instanceof TrackError ? e.code : "genericError");
    } finally {
      setBusy(false);
      if (fileInput.current) fileInput.current.value = "";
    }
  }
  async function saveImportedBatch() {
    if (busy) return;
    setBusy(true);
    setImportError(null);
    try {
      const activities = await prepareBatch(batchEntries, records);
      if (!activities.length) {
        setImportError("duplicate");
        return;
      }
      const feedback = territoryUpdate(
        records,
        activities,
        activityUser(activities[0]),
        today,
      );
      await saveBatch(activities);
      setRunFeedback(feedback);
      setFeedbackCity(activityCity(activities[0]).id);
      chooseUser(activityUser(activities[0]));
      setCompetitionMode(false);
      setRecords((old) => [...old, ...activities]);
      setDemo(false);
      showSavedCity(activities);
      setPreview(null);
      setSelectedId(activities[0].id);
      setAll(true);
      setPage("map");
      setModal(null);
      setBatchEntries([]);
      setToast({ key: "batchSaved" });
    } catch (error) {
      setImportError(error instanceof TrackError ? error.code : "storageError");
    } finally {
      setBusy(false);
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
      if (
        records.some((a) =>
          sameActivity(a, { ...preview, fingerprint: identity }),
        )
      ) {
        setToast({ key: "duplicate", error: true });
        return;
      }
      const activity = {
        ...preview,
        name: preview.name.trim(),
        fingerprint: identity,
      };
      const feedback = territoryUpdate(
        records,
        [activity],
        activityUser(activity),
        today,
      );
      await saveActivity(activity);
      setRunFeedback(feedback);
      setFeedbackCity(activityCity(activity).id);
      chooseUser(activityUser(activity));
      setAll(false);
      setRecords((old) => [...old, activity]);
      setDemo(false);
      showSavedCity([activity]);
      setSelectedId(activity.id);
      setPreview(null);
      setToast({ key: "saved" });
    } catch {
      setToast({ key: "storageError", error: true });
    } finally {
      setBusy(false);
    }
  }
  function openRename(activity: Activity) {
    setRenameId(activity.id);
    setNameDraft(name(activity));
    setNameError(null);
    setModal("rename");
  }
  async function saveName() {
    if (!renameId || busy) return;
    if (!nameDraft.trim() || nameDraft.trim().length > 100) {
      setNameError("invalidRunName");
      return;
    }
    setBusy(true);
    try {
      const updated = await renameActivity(renameId, nameDraft);
      setRecords((old) => old.map((a) => (a.id === updated.id ? updated : a)));
      setModal(null);
      setToast({ key: "renamed" });
    } catch (error) {
      setNameError(
        error instanceof Error && error.message === "recordUnavailable"
          ? "recordUnavailable"
          : "storageError",
      );
    } finally {
      setBusy(false);
    }
  }
  function requestDelete(ids: string[]) {
    if (busy) return;
    setDeleteTargets(ids);
    setImportError(null);
    setModal("delete");
  }
  async function deleteSelected() {
    if (!deletionRecords.length || busy) return;
    setBusy(true);
    try {
      await removeActivities(deleteTargets);
      setRecords((old) => old.filter((a) => !deleteTargets.includes(a.id)));
      setDeletedRecords(await loadDeletedActivities());
      setCheckedRuns([]);
      setManageRuns(false);
      setSelectedId("");
      setModal(null);
      setDeleteTargets([]);
      setToast({ key: "deleted" });
    } catch {
      setImportError("storageError");
    } finally {
      setBusy(false);
    }
  }
  async function recoverRuns(ids: string[]) {
    if (busy) return;
    setBusy(true);
    try {
      const count = await restoreActivities(ids);
      setRecords(await loadActivities());
      setDeletedRecords(await loadDeletedActivities());
      setToast({ key: count ? "recovered" : "duplicate" });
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
      if (file.size > MAX_FILE_BYTES) throw new TrackError("tooLarge");
      const parsed = await readBackup(await file.text()),
        known = [...records];
      const unique = parsed.filter((a) => {
        if (known.some((other) => sameActivity(a, other))) return false;
        known.push(a);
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
      if (backupPreview.length) {
        chooseUser(activityUser(backupPreview[0]));
        showSavedCity(backupPreview);
      }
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
  async function saveCityEdit() {
    if (!selected || !cityEdit || busy) return;
    setBusy(true);
    setCityError(false);
    try {
      const updated = { ...selected, city: cityEdit };
      await saveActivity(updated);
      setRecords((old) => old.map((a) => (a.id === updated.id ? updated : a)));
      showSavedCity([updated]);
      setSelectedId(updated.id);
      setCityEdit(null);
      setModal(null);
      setToast({ key: "citySaved" });
    } catch {
      setCityError(true);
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
            returnToMap();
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
            className={page === "map" && !sharedMode ? "active" : ""}
            onClick={returnToMap}
          >
            {t("map")}
          </button>
          <button
            className={page === "map" && territoryMode ? "active" : ""}
            onClick={() => {
              setMapKind("territory");
              setPage("map");
              setPreview(null);
            }}
          >
            {locale === "zh" ? "领地地图" : "Territory"}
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
      <main
        className={`app-main ${territoryMode && page === "map" && !preview ? "is-territory" : ""} ${preview ? "is-preview" : ""}`}
      >
        <section className="page-heading">
          <div>
            <p className="eyebrow mobile-eyebrow">RUN & CLAIM / 01</p>
            <h1>
              {preview
                ? t("previewText")
                : page === "history"
                  ? t("historySubtitle")
                  : territoryMode
                    ? locale === "zh"
                      ? "每次跑步，都有你的一份。"
                      : "Every run. Your part of the map."
                    : t("headline")}
            </h1>
            <div
              className="subtitle"
              hidden={sharedMode && page === "map" && !preview}
            >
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
                    ? "2026.09.10"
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
                    setAll(true);
                  }}
                >
                  {t("yourMap")}
                  <ArrowRight size={14} />
                </button>
              )}
            </div>
          </div>
        </section>
        {runFeedback && !preview && (
          <section className="run-feedback" role="status">
            <div>
              <strong>
                {locale === "zh"
                  ? "这次跑步更新了你的地图"
                  : "Your run updated your map"}
              </strong>
              <p>
                {locale === "zh" ? "新参与" : "New participation"}{" "}
                {runFeedback.joined > 0 && runFeedback.joined < 0.01
                  ? "<0.01"
                  : runFeedback.joined.toFixed(2)}{" "}
                km² · {locale === "zh" ? "份额提高" : "Share increased"}{" "}
                {runFeedback.increased > 0 && runFeedback.increased < 0.01
                  ? "<0.01"
                  : runFeedback.increased.toFixed(2)}{" "}
                km² · {locale === "zh" ? "新领先" : "New leads"}{" "}
                {runFeedback.leading > 0 && runFeedback.leading < 0.01
                  ? "<0.01"
                  : runFeedback.leading.toFixed(2)}{" "}
                km²
              </p>
              {!runFeedback.joined &&
                !runFeedback.increased &&
                !runFeedback.leading && (
                  <small>
                    {locale === "zh"
                      ? "记录已保存，最近 30 天的领地暂时没有这些变化。"
                      : "Run saved. No changes in these categories for the last 30 days."}
                  </small>
                )}
            </div>
            <button
              className="primary"
              onClick={() => {
                setMapKind("territory");
                setTerritoryRequest((n) => n + 1);
                try {
                  const stored = JSON.parse(
                    localStorage.getItem("rc-territory-cities") || "{}",
                  );
                  localStorage.setItem(
                    "rc-territory-cities",
                    JSON.stringify({
                      ...stored,
                      "rc-territory-city-personal": feedbackCity,
                    }),
                  );
                } catch {}
                setPage("map");
                setDemo(false);
                setRunFeedback(null);
              }}
            >
              {locale === "zh" ? "查看我的领地地图" : "View my territory"}
            </button>
            <button
              className="icon-button"
              aria-label={locale === "zh" ? "关闭反馈" : "Dismiss update"}
              onClick={() => setRunFeedback(null)}
            >
              ×
            </button>
          </section>
        )}
        {!preview && (
          <div className="mode-toolbar">
            {page === "map" && (
              <div
                className="period-options map-kind-switch"
                role="group"
                aria-label={t("mapMode")}
              >
                <button aria-pressed={!sharedMode} onClick={returnToMap}>
                  {t("map")}
                </button>
                <button
                  aria-pressed={territoryMode}
                  onClick={() => setMapKind("territory")}
                >
                  {locale === "zh" ? "领地地图" : "Territory"}
                </button>
              </div>
            )}
            {!(territoryMode && page === "map") && (
              <ParticipantPicker
                locale={locale}
                value={currentUser}
                onChange={chooseUser}
                disabled={busy}
                label={t("currentParticipant")}
              />
            )}
          </div>
        )}
        {!preview && !(sharedMode && page === "map") && (
          <div className="city-toolbar">
            <label>
              {t("city")}
              <select
                aria-label={t("city")}
                value={selectedCity}
                disabled={!cityOptions.length || busy}
                onChange={(e) => selectCity(e.target.value)}
              >
                {page === "history" && (
                  <option value="all">{t("allCities")}</option>
                )}
                {page === "map" && !cityOptions.length && (
                  <option value="">{t("noCity")}</option>
                )}
                {cityOptions.map(({ city, count }) => (
                  <option value={city.id} key={city.id}>
                    {cityName(city, locale)} · {count}
                  </option>
                ))}
              </select>
            </label>
            <span>{t("cityScope")}</span>
          </div>
        )}
        {page === "map" && territoryMode && !preview ? (
          <TerritoryView
            mineRequest={territoryRequest}
            records={records}
            today={today}
            locale={locale}
            dark={dark}
            user={currentUser}
            demo={demo}
            onDemo={() => setDemo(!demo)}
            onImport={openImport}
          />
        ) : page === "map" && competitionMode && !preview ? (
          <CompetitionView
            records={records}
            today={today}
            locale={locale}
            dark={dark}
            onImport={openImport}
          />
        ) : page === "map" ? (
          <>
            {!preview && !all && selected && (
              <div className="single-run-heading">
                <button className="inline-link" onClick={() => setAll(true)}>
                  <ArrowLeft size={18} />
                  {t("backToMyMap")}
                </button>
                <span>
                  {cityName(activityCity(selected), locale)} · {name(selected)}{" "}
                  · {date(selected.date)}
                </span>
              </div>
            )}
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
                    <ParticipantPicker
                      locale={locale}
                      value={activityUser(preview)}
                      onChange={(id) => setPreview({ ...preview, userId: id })}
                      disabled={busy}
                      label={t("belongsTo")}
                    />
                    <label className="field-label">
                      {t("runName")}
                      <input
                        value={name(preview)}
                        maxLength={100}
                        onChange={(e) =>
                          setPreview({
                            ...preview,
                            name: e.target.value,
                            nameEn: undefined,
                            automaticName: undefined,
                          })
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
                    <CityField
                      key={locale}
                      value={activityCity(preview)}
                      locale={locale}
                      onChange={(city) => setPreview({ ...preview, city })}
                    />
                    <p className="help-text">{t("cityHint")}</p>
                    <p className="help-text">{t("automaticNameHint")}</p>
                    <div className="preview-distance">
                      {number(preview.distanceKm, 2)}
                      <span>km</span>
                    </div>
                    <div className="impact-stat-grid">
                      <div>
                        <span>{t("area")}</span>
                        <strong>
                          {number(exploredArea(preview), 2)}
                          <small>km²</small>
                        </strong>
                      </div>
                      <div>
                        <span>{t("newArea")}</span>
                        <strong>
                          +{number(Math.max(0, newArea), 2)}
                          <small>km²</small>
                        </strong>
                      </div>
                    </div>
                    <p className="help-text">{t("areaHint")}</p>
                    {!preview.loops && (
                      <p className="help-text">{t("noLoop")}</p>
                    )}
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
                      <h2>{t(all ? "familiarMap" : "impact")}</h2>
                      <div className="impact-stat-grid">
                        <div>
                          <span>{t("distance")}</span>
                          <strong>
                            {number(shownDistance, 2)}
                            <small>km</small>
                          </strong>
                        </div>
                        <div>
                          <span>{t("area")}</span>
                          <strong>
                            {number(exploredArea(shownCells), 2)}
                            <small>km²</small>
                          </strong>
                        </div>
                      </div>
                      <p className="help-text">
                        {all
                          ? `${t("revisitedArea")} ${number(areaKm2(heat.repeated), 2)} km² · ${t("uniqueAreaHint")}`
                          : t("repeat")}
                      </p>
                      <button
                        className="inline-link details-link"
                        onClick={() => {
                          setCityEdit(null);
                          setCityError(false);
                          setModal("details");
                        }}
                      >
                        {t(all ? "periodSummary" : "details")}
                        <ArrowRight size={19} />
                      </button>
                      {!demo && !all && selected && (
                        <div className="run-actions">
                          <button
                            className="inline-link"
                            onClick={() => openRename(selected)}
                          >
                            <PencilSimple size={17} />
                            {t("renameRun")}
                          </button>
                          <button
                            className="danger-text map-delete"
                            onClick={() => requestDelete([selected.id])}
                          >
                            <Trash size={17} />
                            {t("delete")}
                          </button>
                        </div>
                      )}
                    </section>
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
              <div className="map-column">
                {all && !preview && (
                  <FamiliarityControls
                    locale={locale}
                    period={period}
                    onPeriod={setPeriod}
                    count={periodRuns.length}
                    today={referenceDay}
                    sample={demo}
                  />
                )}
                <MapView
                  familiarity={all && !preview ? heat : undefined}
                  periodLabel={t(period === "30d" ? "last30Days" : "allTime")}
                  tracks={shownTracks}
                  fitTracks={
                    all && !preview && !periodRuns.length
                      ? selected?.tracks
                      : undefined
                  }
                  visited={shownCells.visited}
                  influenced={shownCells.influenced}
                  dark={dark}
                  locale={locale}
                  label={
                    all
                      ? t("familiarMap")
                      : selected
                        ? name(selected)
                        : t("map")
                  }
                  sample={demo && !preview}
                  focusKey={`${selectedCity}-${selected?.id ?? "empty"}-${all}-${period}`}
                />
              </div>
            </div>
          </>
        ) : (
          <section className="history-section">
            <div className="history-toolbar">
              <span>
                {number(historyRecords.length)} {t("runs")}
              </span>
              <div>
                <button
                  className="secondary"
                  disabled={busy || !historyRecords.length}
                  onClick={() => {
                    setManageRuns(!manageRuns);
                    setCheckedRuns([]);
                  }}
                >
                  {t(manageRuns ? "doneSelecting" : "manageRuns")}
                </button>
                <button
                  className="secondary"
                  disabled={busy}
                  onClick={() => setModal("trash")}
                >
                  <Trash size={18} />
                  {t("recentlyDeleted")} ({visibleDeleted.length})
                </button>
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
            <p className="help-text">{t("allParticipantBackup")}</p>
            {manageRuns && historyRecords.length > 0 && (
              <div className="selection-toolbar">
                <label>
                  <input
                    type="checkbox"
                    disabled={busy}
                    checked={checkedRuns.length === historyRecords.length}
                    onChange={(e) =>
                      setCheckedRuns(
                        e.target.checked ? historyRecords.map((a) => a.id) : [],
                      )
                    }
                  />
                  {t("selectVisible")}
                </label>
                <span>
                  {checkedRuns.length} {t("selectedRuns")}
                </span>
                <button
                  className="danger"
                  disabled={busy || !checkedRuns.length}
                  onClick={() => requestDelete(checkedRuns)}
                >
                  <Trash size={17} />
                  {t("deleteSelected")}
                </button>
              </div>
            )}
            {historyRecords.length ? (
              <div className="history-list">
                {historyRecords.map((activity) => (
                  <div className="history-row" key={activity.id}>
                    {manageRuns ? (
                      <input
                        className="run-checkbox"
                        type="checkbox"
                        disabled={busy}
                        aria-label={`${t("selectRun")}: ${name(activity)}`}
                        checked={checkedRuns.includes(activity.id)}
                        onChange={(e) =>
                          setCheckedRuns((old) =>
                            e.target.checked
                              ? [...old, activity.id]
                              : old.filter((id) => id !== activity.id),
                          )
                        }
                      />
                    ) : (
                      <span className="history-icon">
                        <PersonSimpleRun size={25} />
                      </span>
                    )}
                    <button
                      className="history-title"
                      onClick={() => {
                        setDemo(false);
                        setSelectedId(activity.id);
                        setCityPreference(activityCity(activity).id);
                        storePreference("rc-city", activityCity(activity).id);
                        setCompetitionMode(false);
                        setAll(false);
                        setPage("map");
                      }}
                    >
                      <strong>{name(activity)}</strong>
                      <span>
                        {date(activity.date, true)} ·{" "}
                        {activity.source.toUpperCase()} ·{" "}
                        {cityName(activityCity(activity), locale)}
                      </span>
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
                        requestDelete([activity.id]);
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
          {!(territoryMode && page === "map") && (
            <button onClick={() => setModal("rules")}>
              <Question size={18} />
              {t("rules")}
            </button>
          )}
          <div className="footer-right">
            <span>{t("local")}</span>
            <span className="footer-divider">/</span>
            <span>v0.7A.5</span>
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
          className={page === "map" && !sharedMode ? "active" : ""}
          onClick={returnToMap}
        >
          <MapTrifold size={22} weight={page === "map" ? "fill" : "regular"} />
          {t("map")}
        </button>
        <button
          className={page === "map" && territoryMode ? "active" : ""}
          onClick={() => {
            setMapKind("territory");
            setPage("map");
            setPreview(null);
          }}
        >
          <Flag size={22} />
          {locale === "zh" ? "领地地图" : "Territory"}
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
        multiple
        accept=".gpx,.fit,.tcx,application/gpx+xml,application/xml,application/octet-stream"
        hidden
        onChange={(e) => importFiles(Array.from(e.target.files ?? []))}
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
          <ParticipantPicker
            locale={locale}
            value={importUser}
            onChange={setImportUser}
            disabled={busy}
            label={t("belongsTo")}
          />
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
              if (!busy) importFiles(Array.from(e.dataTransfer.files));
            }}
          >
            <span className="upload-icon">
              {busy ? (
                <span className="spinner" />
              ) : (
                <FileArrowUp size={38} weight="duotone" />
              )}
            </span>
            <strong>
              {busy
                ? `${t("processing")} ${importProgress.done} / ${importProgress.total}`
                : t("drop")}
            </strong>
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
      {modal === "batch" && (
        <Dialog title={t("batchReview")} onClose={closeModal} wide>
          <p className="dialog-intro">{t("batchHint")}</p>
          <p className="help-text">{t("automaticNameHint")}</p>
          <p className="batch-summary" role="status">
            {t("ready")}: {batchEntries.filter((e) => e.activity).length} ·{" "}
            {t("duplicates")}:{" "}
            {batchEntries.filter((e) => e.error === "duplicate").length} ·{" "}
            {t("failed")}:{" "}
            {
              batchEntries.filter((e) => e.error && e.error !== "duplicate")
                .length
            }
          </p>
          <div className="batch-list">
            {batchEntries.map((entry, index) => (
              <div className="batch-row" key={index}>
                <strong className="batch-filename">{entry.filename}</strong>
                {entry.activity ? (
                  <>
                    <span className="batch-meta">
                      {participantName(activityUser(entry.activity), locale)} ·{" "}
                      {entry.activity.source.toUpperCase()} ·{" "}
                      {number(entry.activity.distanceKm, 2)} km
                    </span>
                    <div className="batch-fields">
                      <label>
                        {t("runName")}
                        <input
                          disabled={busy}
                          maxLength={100}
                          value={name(entry.activity)}
                          onChange={(e) =>
                            setBatchEntries((old) =>
                              old.map((row, i) =>
                                i === index
                                  ? {
                                      ...row,
                                      activity: {
                                        ...row.activity!,
                                        name: e.target.value,
                                        nameEn: undefined,
                                        automaticName: undefined,
                                      },
                                    }
                                  : row,
                              ),
                            )
                          }
                        />
                      </label>
                      <label>
                        {t("runDate")}
                        <input
                          disabled={busy}
                          type="date"
                          value={entry.activity.date}
                          onChange={(e) =>
                            setBatchEntries((old) =>
                              old.map((row, i) =>
                                i === index
                                  ? {
                                      ...row,
                                      activity: {
                                        ...row.activity!,
                                        date: e.target.value,
                                      },
                                    }
                                  : row,
                              ),
                            )
                          }
                        />
                      </label>
                    </div>
                    <CityField
                      key={locale}
                      value={activityCity(entry.activity)}
                      locale={locale}
                      disabled={busy}
                      onChange={(city) =>
                        setBatchEntries((old) =>
                          old.map((row, i) =>
                            i === index
                              ? { ...row, activity: { ...row.activity!, city } }
                              : row,
                          ),
                        )
                      }
                    />
                    {entry.activity.warnings.map((w) => (
                      <p className="batch-warning" key={w}>
                        {t(w)}
                      </p>
                    ))}
                  </>
                ) : (
                  <p
                    className={
                      entry.error === "duplicate"
                        ? "batch-meta"
                        : "error-message"
                    }
                  >
                    {t(entry.error!)}
                  </p>
                )}
              </div>
            ))}
          </div>
          {importError && (
            <p className="error-message" role="alert">
              {t(importError)}
            </p>
          )}
          <div className="dialog-actions">
            <button className="secondary" disabled={busy} onClick={closeModal}>
              {t("cancel")}
            </button>
            <button
              className="primary"
              disabled={busy || !batchEntries.some((e) => e.activity)}
              onClick={saveImportedBatch}
            >
              <FloppyDisk size={18} />
              {busy ? t("processing") : t("saveBatch")}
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
          <button
            className="secondary"
            onClick={() => {
              setMapKind("lab");
              setPage("map");
              setPreview(null);
              setModal(null);
            }}
          >
            {t("simulationTitle")}
          </button>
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
          <p className="help-text">{t("allParticipantBackup")}</p>
          <button
            className="inline-link"
            onClick={() => {
              setPreview(null);
              setDemo(!demo);
              setCompetitionMode(false);
              setSelectedId(samples[0].id);
              setAll(true);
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
          <p className="help-text">{t("frequencyRule")}</p>
          <p className="future-note">{t("ruleFuture")}</p>
        </Dialog>
      )}
      {modal === "details" && selected && (
        <Dialog
          title={all ? t("periodSummary") : name(selected)}
          onClose={closeModal}
        >
          <p className="dialog-intro">
            {all
              ? `${periodRuns.length} ${t("runs")} · ${t(period === "30d" ? "last30Days" : "allTime")}`
              : `${date(selected.date, true)} · ${selected.source === "sample" ? t("sample") : selected.source.toUpperCase()}`}
          </p>
          <div className="detail-distance">
            {number(all ? shownDistance : selected.distanceKm, 2)}
            <small> km</small>
          </div>
          <div className="detail-rows">
            <div>
              <span>{t("area")}</span>
              <strong>{number(exploredArea(shownCells), 2)} km²</strong>
            </div>
          </div>
          <p className="help-text">{t("areaHint")}</p>
          <p className="help-text">{t("enclosureHint")}</p>
          {!all &&
            selected.warnings.map((w) => (
              <p className="warning-text" key={w}>
                {t(w)}
              </p>
            ))}
          {!all && selected.source !== "sample" && (
            <div className="city-edit">
              <button
                className="secondary"
                onClick={() => openRename(selected)}
              >
                <PencilSimple size={17} />
                {t("renameRun")}
              </button>
              <CityField
                key={`${selected.id}-${locale}`}
                value={activityCity(selected)}
                locale={locale}
                onChange={setCityEdit}
                disabled={busy}
              />
              <p className="help-text">{t("cityHint")}</p>
              {cityError && (
                <p role="alert" className="error-message">
                  {t("storageError")}
                </p>
              )}
              <button
                className="secondary"
                disabled={!cityEdit || busy}
                onClick={saveCityEdit}
              >
                {t("saveCity")}
              </button>
            </div>
          )}
          {demo ? (
            <p className="help-text">{t("undoSample")}</p>
          ) : (
            !all && (
              <button
                className="danger-text"
                onClick={() => requestDelete([selected.id])}
              >
                <Trash size={17} />
                {t("delete")}
              </button>
            )
          )}
        </Dialog>
      )}
      {modal === "rename" && (
        <Dialog title={t("renameRun")} onClose={closeModal}>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void saveName();
            }}
          >
            <label className="field-label">
              {t("runName")}
              <input
                autoFocus
                value={nameDraft}
                maxLength={100}
                disabled={busy}
                onChange={(e) => {
                  setNameDraft(e.target.value);
                  setNameError(null);
                }}
              />
            </label>
            <p className="help-text">{t("nameHint")}</p>
            {nameError && (
              <p role="alert" className="error-message">
                {t(nameError)}
              </p>
            )}
            <div className="dialog-actions">
              <button
                type="button"
                className="secondary"
                disabled={busy}
                onClick={closeModal}
              >
                {t("cancel")}
              </button>
              <button type="submit" className="primary" disabled={busy}>
                {t("saveName")}
              </button>
            </div>
          </form>
        </Dialog>
      )}
      {modal === "delete" && (
        <Dialog
          title={`${t("deleteTitle")} · ${deletionRecords.length}`}
          onClose={closeModal}
        >
          <p className="dialog-intro">{t("deleteText")}</p>
          <ul className="deletion-list">
            {deletionRecords.map((a) => (
              <li key={a.id}>
                {name(a)}{" "}
                <span>
                  {date(a.date)} · {cityName(activityCity(a), locale)}
                </span>
              </li>
            ))}
          </ul>
          {importError && (
            <p className="error-message" role="alert">
              {t(importError)}
            </p>
          )}
          <div className="dialog-actions">
            <button className="secondary" disabled={busy} onClick={closeModal}>
              {t("cancel")}
            </button>
            <button
              className="danger"
              disabled={busy || !deletionRecords.length}
              onClick={deleteSelected}
            >
              <Trash size={18} />
              {t("confirmDelete")}
            </button>
          </div>
        </Dialog>
      )}
      {modal === "trash" && (
        <Dialog title={t("recentlyDeleted")} onClose={closeModal} wide>
          <p className="dialog-intro">{t("trashHint")}</p>
          {visibleDeleted.length ? (
            <>
              <button
                className="secondary"
                disabled={busy}
                onClick={() => recoverRuns(visibleDeleted.map((a) => a.id))}
              >
                {t("recoverAll")} ({visibleDeleted.length})
              </button>
              <div className="trash-list">
                {visibleDeleted.map((a) => (
                  <div className="trash-row" key={a.id}>
                    <div>
                      <strong>{name(a)}</strong>
                      <span>
                        {date(a.date)} · {cityName(activityCity(a), locale)}
                      </span>
                    </div>
                    <button
                      className="secondary"
                      disabled={busy}
                      onClick={() => recoverRuns([a.id])}
                    >
                      {t("recoverRun")}
                    </button>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <p>{t("emptyTrash")}</p>
          )}
        </Dialog>
      )}
      {modal === "restore" && (
        <Dialog title={t("restorePreview")} onClose={closeModal}>
          <p className="dialog-intro">{t("backupMerge")}</p>
          <p className="help-text">{t("allParticipantBackup")}</p>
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
