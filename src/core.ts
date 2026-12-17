import { translate, type TranslationKey } from "./i18n";
import { DEFAULT_DIRECTION_COLORS, DEFAULT_GOAL_COLOR } from "./palettes";
export { DEFAULT_DIRECTION_COLORS, DEFAULT_GOAL_COLOR } from "./palettes";
import type {
  BoardData,
  Habit,
  HabitStreak,
  HaradaSettings,
  Language,
  PluginData
} from "./types";

export function createDefaultSettings(language: Language = "ru"): HaradaSettings {
  return {
    language: "auto",
    notesFolder: language === "en" ? "Harada/Habits" : "Harada/Привычки",
    summaryPath: language === "en" ? "Harada/Streaks.md" : "Harada/Стрики.md",
    openNotesInNewTab: true,
    goalColor: DEFAULT_GOAL_COLOR,
    directionColors: [...DEFAULT_DIRECTION_COLORS]
  };
}

export const DEFAULT_SETTINGS = createDefaultSettings();

export function normalizeSummaryPath(value: string, language: Language = "ru"): string {
  const raw = value.trim().replace(/\\/g, "/");
  const fallbackName = language === "en" ? "Streaks.md" : "Стрики.md";
  if (!raw) return fallbackName;
  if (raw.endsWith("/")) {
    const folder = normalizeVaultPath(raw);
    return folder ? `${folder}/${fallbackName}` : fallbackName;
  }
  const path = normalizeVaultPath(raw);
  return path.toLowerCase().endsWith(".md") ? path : `${path}.md`;
}

function normalizeVaultPath(value: string): string {
  return value.replace(/\/{2,}/g, "/").replace(/^(?:\.\/|\/)+/, "").replace(/\/+$/g, "");
}

const DIRECTION_TITLE_KEYS: TranslationKey[] = [
  "directionHealth",
  "directionGrowth",
  "directionRelationships",
  "directionCareer",
  "directionFinance",
  "directionCreativity",
  "directionHome",
  "directionRest"
];

export function createId(prefix: string): string {
  const random = Math.random().toString(36).slice(2, 9);
  return `${prefix}-${Date.now().toString(36)}-${random}`;
}

export function createHabit(): Habit {
  return { id: createId("habit"), title: "" };
}

export function createDefaultBoard(language: Language = "ru"): BoardData {
  return {
    version: 1,
    goal: translate(language, "goalDefault"),
    directions: DIRECTION_TITLE_KEYS.map((key) => ({
      id: createId("direction"),
      title: translate(language, key),
      habits: Array.from({ length: 8 }, createHabit)
    }))
  };
}

export function normalizeData(value: unknown, language: Language = "ru"): PluginData {
  const saved = (value && typeof value === "object" ? value : {}) as Partial<PluginData>;
  const defaults = createDefaultBoard(language);
  const defaultSettings = createDefaultSettings(language);
  const savedBoard = saved.board;
  const directions = DIRECTION_TITLE_KEYS.map((key, index) => {
    const fallbackTitle = translate(language, key);
    const candidate = savedBoard?.directions?.[index];
    const fallback = defaults.directions[index];
    if (!candidate || typeof candidate !== "object") return fallback;

    const habits = Array.isArray(candidate.habits)
      ? candidate.habits.filter((habit) => habit && typeof habit === "object").map((habit) => ({
          id: typeof habit.id === "string" && habit.id ? habit.id : createId("habit"),
          title: typeof habit.title === "string" ? habit.title : "",
          notePath: typeof habit.notePath === "string" && habit.notePath ? habit.notePath : undefined
        }))
      : fallback.habits;

    return {
      id: typeof candidate.id === "string" && candidate.id ? candidate.id : fallback.id,
      title: typeof candidate.title === "string" && candidate.title.trim()
        ? candidate.title
        : fallbackTitle,
      habits
    };
  });

  return {
    settings: {
      language: saved.settings?.language === "en" || saved.settings?.language === "ru" || saved.settings?.language === "auto"
        ? saved.settings.language
        : DEFAULT_SETTINGS.language,
      notesFolder: typeof saved.settings?.notesFolder === "string" && saved.settings.notesFolder.trim()
        ? saved.settings.notesFolder
        : defaultSettings.notesFolder,
      summaryPath: typeof saved.settings?.summaryPath === "string" && saved.settings.summaryPath.trim()
        ? normalizeSummaryPath(saved.settings.summaryPath, language)
        : defaultSettings.summaryPath,
      openNotesInNewTab: typeof saved.settings?.openNotesInNewTab === "boolean"
        ? saved.settings.openNotesInNewTab
        : DEFAULT_SETTINGS.openNotesInNewTab,
      goalColor: normalizeColor(saved.settings?.goalColor) ?? defaultSettings.goalColor,
      directionColors: defaultSettings.directionColors.map((fallback, index) =>
        normalizeColor(saved.settings?.directionColors?.[index]) ?? fallback
      )
    },
    board: {
      version: 1,
      goal: typeof savedBoard?.goal === "string" && savedBoard.goal.trim()
        ? savedBoard.goal
        : defaults.goal,
      directions
    }
  };
}

function normalizeColor(value: unknown): string | null {
  return typeof value === "string" && /^#[0-9a-f]{6}$/i.test(value) ? value.toLowerCase() : null;
}

export function localDate(date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function dayNumber(date: string): number {
  const [year, month, day] = date.split("-").map(Number);
  return Math.floor(Date.UTC(year, month - 1, day) / 86_400_000);
}

function dateFromDayNumber(value: number): string {
  return new Date(value * 86_400_000).toISOString().slice(0, 10);
}

export function shiftDate(date: string, days: number): string {
  return dateFromDayNumber(dayNumber(date) + days);
}

export function extractCompletionDates(content: string): Set<string> {
  const dates = new Set<string>();
  const pattern = /^[ \t]*[-*+][ \t]+\[[xX]\][ \t]+(\d{4}-\d{2}-\d{2})(?:[ \t].*)?$/gm;
  for (const match of content.matchAll(pattern)) {
    const date = match[1];
    const [year, month, day] = date.split("-").map(Number);
    const parsed = new Date(Date.UTC(year, month - 1, day));
    if (
      parsed.getUTCFullYear() === year
      && parsed.getUTCMonth() === month - 1
      && parsed.getUTCDate() === day
    ) {
      dates.add(date);
    }
  }
  return dates;
}

export function renameHabitHeading(content: string, previousTitle: string, title: string): string {
  if (!previousTitle || previousTitle === title) return content;
  const escapedTitle = previousTitle.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const heading = new RegExp(`^(#[ \\t]+)${escapedTitle}([ \\t]*)$`, "m");
  return content.replace(heading, (_match, prefix: string, trailing: string) => `${prefix}${title}${trailing}`);
}

export function toggleCompletion(
  content: string,
  date: string,
  completionHeading = "Выполнения"
): { content: string; completed: boolean } {
  const checked = new RegExp(`^([ \\t]*[-*+][ \\t]+\\[)[xX](\\][ \\t]+${date}(?:[ \\t].*)?)$`, "gm");
  if (checked.test(content)) {
    checked.lastIndex = 0;
    return { content: content.replace(checked, "$1 $2"), completed: false };
  }

  const unchecked = new RegExp(`^([ \\t]*[-*+][ \\t]+\\[) (\\][ \\t]+${date}(?:[ \\t].*)?)$`, "gm");
  if (unchecked.test(content)) {
    unchecked.lastIndex = 0;
    return { content: content.replace(unchecked, "$1x$2"), completed: true };
  }

  let updated = content;
  const hasCompletionSection = updated.includes(`## ${completionHeading}`)
    || /^## (?:Выполнения|Completions)[ \t]*$/m.test(updated);
  if (!hasCompletionSection) {
    updated = `${updated.trimEnd()}\n\n## ${completionHeading}\n`;
  }
  return { content: `${updated.trimEnd()}\n- [x] ${date}\n`, completed: true };
}

export function calculateStreak(content: string, today = localDate()): HabitStreak {
  const dates = extractCompletionDates(content);
  const sorted = [...dates].sort();
  let best = 0;
  let run = 0;
  let previous: string | null = null;

  for (const date of sorted) {
    run = previous && shiftDate(previous, 1) === date ? run + 1 : 1;
    best = Math.max(best, run);
    previous = date;
  }

  let current = 0;
  let cursor = dates.has(today) ? today : shiftDate(today, -1);
  if (!dates.has(cursor)) cursor = "";
  while (cursor && dates.has(cursor)) {
    current += 1;
    cursor = shiftDate(cursor, -1);
  }

  return {
    current,
    best,
    total: dates.size,
    last: sorted.at(-1) ?? null
  };
}

export interface SummaryEntry {
  direction: string;
  habit: string;
  notePath: string;
  streak: HabitStreak;
}

function escapeTable(value: string): string {
  return value.replaceAll("|", "\\|").replaceAll("\n", " ");
}

function linkPath(path: string): string {
  return path.replace(/\.md$/i, "");
}

export function buildSummary(
  goal: string,
  entries: SummaryEntry[],
  today = localDate(),
  language: Language = "ru"
): string {
  const t = (key: TranslationKey, values?: Record<string, string>) => translate(language, key, values);
  const lines = [
    "---",
    "harada_summary: true",
    "---",
    "",
    `# ${t("summaryTitle")}`,
    "",
    t("summaryGoal", { goal }),
    "",
    t("summaryUpdated", { date: today }),
    "",
    `| ${t("summaryDirection")} | ${t("summaryHabit")} | ${t("summaryCurrent")} | ${t("summaryBest")} | ${t("summaryTotal")} | ${t("summaryLast")} |`,
    "| --- | --- | ---: | ---: | ---: | --- |"
  ];

  if (entries.length === 0) {
    lines.push(`| — | ${t("summaryEmpty")} | 0 | 0 | 0 | — |`);
  } else {
    for (const entry of entries) {
      const title = escapeTable(entry.habit);
      lines.push(
        `| ${escapeTable(entry.direction)} | [[${linkPath(entry.notePath)}\\|${title}]] | ${entry.streak.current} | ${entry.streak.best} | ${entry.streak.total} | ${entry.streak.last ?? "—"} |`
      );
    }
  }

  lines.push("", t("summaryFormatHelp"), t("summaryOverwriteHelp"), "");
  return lines.join("\n");
}
