import type { Language, LanguagePreference } from "./types";

const en = {
  goalDefault: "My main goal",
  directionHealth: "Health",
  directionGrowth: "Personal growth",
  directionRelationships: "Relationships",
  directionCareer: "Career",
  directionFinance: "Finance",
  directionCreativity: "Creativity",
  directionHome: "Home",
  directionRest: "Rest",
  openGrid: "Open Harada grid",
  updateOpenSummary: "Update and open streak summary",
  gridSubtitle: "1 goal · 8 directions · a flexible number of actions",
  openStreakSummary: "Open streak summary",
  mainGoal: "Main goal",
  goalPrompt: "What do you want to achieve?",
  directionName: "Direction name",
  directionPlaceholder: "For example: Health",
  newHabit: "New action or habit",
  renameCell: "Rename cell",
  habitPlaceholder: "For example: Walk for 20 minutes",
  helpOpen: "Click a habit to open its note.",
  helpCheck: "✓ — mark today. Pencil — rename.",
  helpResize: "+ / − — change the number of actions in a direction.",
  removeLastAction: "Remove the last action",
  addAction: "Add an action",
  action: "Action",
  unmarkToday: "Remove today's completion mark",
  completeToday: "Mark as completed today",
  renameAction: "Rename action",
  openNote: "Open note",
  removeFromGrid: "Remove from grid",
  removeActionTitle: "Remove action from grid?",
  removeActionMessage: "The cell \"{name}\" will be removed. Its note and completion history will remain in the vault.",
  removeConfirm: "Remove from grid",
  modalName: "Name",
  cancel: "Cancel",
  save: "Save",
  settingsLanguage: "Interface language",
  settingsLanguageDesc: "Auto follows the Obsidian language. Existing goal and direction names are not translated.",
  languageAuto: "Auto",
  languageEnglish: "English",
  languageRussian: "Русский",
  settingsNotesFolder: "Habit notes folder",
  settingsNotesFolderDesc: "New notes are created here. Existing files are never overwritten.",
  settingsSummaryPath: "Streak summary file",
  settingsSummaryPathDesc: "The plugin recreates the table in this Markdown file. Files without the Harada summary marker are protected.",
  settingsOpenNewTab: "Open notes in a new tab",
  settingsOpenNewTabDesc: "Applies to habit notes and the streak summary.",
  openGridDesc: "You can also open the grid from the ribbon or command palette.",
  open: "Open",
  resetGrid: "Reset grid",
  resetGridDesc: "Restores 64 empty actions. Habit notes are not deleted.",
  resetGridTitle: "Reset the Harada grid?",
  resetGridMessage: "The goal, direction names and all cell names will be reset. Note files will remain.",
  resetConfirm: "Reset grid",
  noticeCompleted: "Completed: {name}",
  noticeUncompleted: "Completion mark removed: {name}",
  summaryConflict: "Summary not updated: \"{path}\" is a regular note. Choose another file in Harada Grid settings.",
  newHabitDefault: "New habit",
  noteCompletionHeading: "Completions",
  noteInstruction: "Use the ✓ button in the Harada grid or add a line `- [x] YYYY-MM-DD`.",
  summaryTitle: "Habit streaks",
  summaryGoal: "**Main goal:** {goal}",
  summaryUpdated: "Updated: {date}. The current streak is not reset if today has not been marked yet.",
  summaryDirection: "Direction",
  summaryHabit: "Habit",
  summaryCurrent: "Current streak",
  summaryBest: "Best streak",
  summaryTotal: "Total days",
  summaryLast: "Last completed",
  summaryEmpty: "Name habits in the grid to add them here",
  summaryFormatHelp: "Completion marks are stored in habit notes as `- [x] YYYY-MM-DD`.",
  summaryOverwriteHelp: "This file is updated by the plugin; manual table edits will be overwritten."
} as const;

export type TranslationKey = keyof typeof en;
type TranslationValues = Record<string, string | number>;

const ru: Record<TranslationKey, string> = {
  goalDefault: "Моя главная цель",
  directionHealth: "Здоровье",
  directionGrowth: "Развитие",
  directionRelationships: "Отношения",
  directionCareer: "Карьера",
  directionFinance: "Финансы",
  directionCreativity: "Творчество",
  directionHome: "Быт",
  directionRest: "Отдых",
  openGrid: "Открыть квадрат Харады",
  updateOpenSummary: "Обновить и открыть сводку стриков",
  gridSubtitle: "1 цель · 8 направлений · гибкое число действий",
  openStreakSummary: "Открыть сводку стриков",
  mainGoal: "Главная цель",
  goalPrompt: "Чего вы хотите достичь?",
  directionName: "Название направления",
  directionPlaceholder: "Например: Здоровье",
  newHabit: "Новое действие или привычка",
  renameCell: "Переименовать клетку",
  habitPlaceholder: "Например: Прогулка 20 минут",
  helpOpen: "Клик по привычке — открыть заметку.",
  helpCheck: "✓ — отметить сегодня. Карандаш — переименовать.",
  helpResize: "+ / − — изменить число действий в направлении.",
  removeLastAction: "Убрать последнее действие",
  addAction: "Добавить действие",
  action: "Действие",
  unmarkToday: "Снять сегодняшнюю отметку",
  completeToday: "Выполнено сегодня",
  renameAction: "Переименовать действие",
  openNote: "Открыть заметку",
  removeFromGrid: "Убрать из сетки",
  removeActionTitle: "Убрать действие из сетки?",
  removeActionMessage: "Клетка «{name}» будет удалена. Сама заметка и отметки выполнения останутся в хранилище.",
  removeConfirm: "Убрать из сетки",
  modalName: "Название",
  cancel: "Отмена",
  save: "Сохранить",
  settingsLanguage: "Язык интерфейса",
  settingsLanguageDesc: "Авто использует язык Obsidian. Существующие названия цели и направлений не переводятся.",
  languageAuto: "Авто",
  languageEnglish: "English",
  languageRussian: "Русский",
  settingsNotesFolder: "Папка для заметок привычек",
  settingsNotesFolderDesc: "Новые заметки создаются здесь. Существующие файлы не перезаписываются.",
  settingsSummaryPath: "Файл сводки стриков",
  settingsSummaryPathDesc: "Плагин пересоздаёт таблицу в этом Markdown-файле. Файлы без служебного маркера Harada защищены.",
  settingsOpenNewTab: "Открывать заметки в новой вкладке",
  settingsOpenNewTabDesc: "Действует на заметки привычек и сводку стриков.",
  openGridDesc: "Сетку также можно открыть через значок на левой панели или палитру команд.",
  open: "Открыть",
  resetGrid: "Сбросить сетку",
  resetGridDesc: "Восстанавливает 64 пустых действия. Заметки привычек не удаляются.",
  resetGridTitle: "Сбросить квадрат Харады?",
  resetGridMessage: "Названия цели, направлений и всех клеток будут сброшены. Файлы заметок останутся.",
  resetConfirm: "Сбросить сетку",
  noticeCompleted: "Выполнено: {name}",
  noticeUncompleted: "Отметка снята: {name}",
  summaryConflict: "Сводка не обновлена: «{path}» является обычной заметкой. Укажите другой файл в настройках Harada Grid.",
  newHabitDefault: "Новая привычка",
  noteCompletionHeading: "Выполнения",
  noteInstruction: "Используйте кнопку ✓ в квадрате Харады или добавьте строку `- [x] YYYY-MM-DD`.",
  summaryTitle: "Стрики привычек",
  summaryGoal: "**Главная цель:** {goal}",
  summaryUpdated: "Обновлено: {date}. Текущий стрик не обнуляется, если сегодняшняя отметка ещё не поставлена.",
  summaryDirection: "Направление",
  summaryHabit: "Привычка",
  summaryCurrent: "Текущий стрик",
  summaryBest: "Лучший стрик",
  summaryTotal: "Всего дней",
  summaryLast: "Последнее выполнение",
  summaryEmpty: "Назовите привычки в сетке, чтобы они появились здесь",
  summaryFormatHelp: "Отметка выполнения хранится в заметке привычки в формате `- [x] YYYY-MM-DD`.",
  summaryOverwriteHelp: "Файл обновляется плагином; ручные изменения таблицы будут перезаписаны."
};

export function resolveLanguage(preference: LanguagePreference, systemLanguage: string): Language {
  if (preference === "en" || preference === "ru") return preference;
  return systemLanguage.toLowerCase().startsWith("ru") ? "ru" : "en";
}

export function translate(
  language: Language,
  key: TranslationKey,
  values: TranslationValues = {}
): string {
  let text: string = language === "ru" ? ru[key] : en[key];
  for (const [name, value] of Object.entries(values)) {
    text = text.replaceAll(`{${name}}`, String(value));
  }
  return text;
}

export function formatActionCount(count: number, language: Language): string {
  if (language === "en") return `${count} ${count === 1 ? "action" : "actions"}`;
  const mod10 = count % 10;
  const mod100 = count % 100;
  if (mod10 === 1 && mod100 !== 11) return `${count} действие`;
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return `${count} действия`;
  return `${count} действий`;
}
