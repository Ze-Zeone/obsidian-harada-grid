import { Notice, Plugin, TFile, TFolder, getLanguage, normalizePath, type App } from "obsidian";
import { resolveLanguage, translate, type TranslationKey } from "./i18n";
import {
  DEFAULT_SETTINGS,
  buildSummary,
  calculateStreak,
  createDefaultBoard,
  createHabit,
  localDate,
  normalizeData,
  normalizeSummaryPath,
  renameHabitHeading,
  toggleCompletion,
  type SummaryEntry
} from "./core";
import { HaradaSettingTab } from "./settings";
import type { BoardData, HaradaSettings, Language, PluginData } from "./types";
import { HARADA_VIEW_TYPE, HaradaView } from "./view";

export default class HaradaPlugin extends Plugin {
  settings: HaradaSettings = { ...DEFAULT_SETTINGS };
  board: BoardData = createDefaultBoard();
  private summaryTimer: number | null = null;

  async onload(): Promise<void> {
    const saved = await this.loadData() as Partial<PluginData> | null;
    const language = resolveLanguage(saved?.settings?.language ?? "auto", getLanguage());
    const data = normalizeData(saved, language);
    this.settings = data.settings;
    this.board = data.board;

    this.registerView(HARADA_VIEW_TYPE, (leaf) => new HaradaView(leaf, this));
    this.addRibbonIcon("layout-grid", this.t("openGrid"), () => void this.activateView());

    this.addCommand({
      id: "open-grid",
      name: this.t("openGrid"),
      callback: () => void this.activateView()
    });
    this.addCommand({
      id: "update-summary",
      name: this.t("updateOpenSummary"),
      callback: () => void this.openSummary()
    });
    this.addSettingTab(new HaradaSettingTab(this.app, this));

    this.registerEvent(this.app.vault.on("modify", (file) => {
      if (!(file instanceof TFile)) return;
      const isHabit = this.board.directions.some((direction) =>
        direction.habits.some((habit) => habit.notePath === file.path)
      );
      if (isHabit) {
        this.refreshViews();
        this.scheduleSummaryUpdate();
      }
    }));

    this.registerEvent(this.app.vault.on("rename", (file, oldPath) => {
      if (!(file instanceof TFile)) return;
      let changed = false;
      for (const direction of this.board.directions) {
        for (const habit of direction.habits) {
          if (habit.notePath === oldPath) {
            habit.notePath = file.path;
            changed = true;
          }
        }
      }
      if (changed) {
        void (async () => {
          await this.savePluginData();
          await this.updateSummary();
          this.refreshViews();
        })();
      }
    }));
  }

  onunload(): void {
    if (this.summaryTimer !== null) window.clearTimeout(this.summaryTimer);
  }

  get language(): Language {
    return resolveLanguage(this.settings.language, getLanguage());
  }

  t(key: TranslationKey, values: Record<string, string | number> = {}): string {
    return translate(this.language, key, values);
  }

  async savePluginData(): Promise<void> {
    await this.saveData({ settings: this.settings, board: this.board });
  }

  async activateView(): Promise<void> {
    const existing = this.app.workspace.getLeavesOfType(HARADA_VIEW_TYPE)[0];
    const leaf = existing ?? this.app.workspace.getLeaf("tab");
    if (!existing) {
      await leaf.setViewState({ type: HARADA_VIEW_TYPE, active: true });
    }
    await this.app.workspace.revealLeaf(leaf);
  }

  openSettings(): void {
    const app = this.app as App & {
      setting: { open: () => void; openTabById: (id: string) => void };
    };
    app.setting.open();
    app.setting.openTabById(this.manifest.id);
  }

  refreshViews(): void {
    for (const leaf of this.app.workspace.getLeavesOfType(HARADA_VIEW_TYPE)) {
      if (leaf.view instanceof HaradaView) void leaf.view.refresh();
    }
  }

  async setHabitTitle(directionIndex: number, habitIndex: number, title: string): Promise<boolean> {
    const habit = this.board.directions[directionIndex].habits[habitIndex];
    const previousTitle = habit.title;
    const existing = habit.notePath ? this.app.vault.getFileByPath(habit.notePath) : null;

    if (existing) {
      const folder = getParentPath(existing.path);
      const baseName = sanitizeFileName(title, this.t("newHabitDefault"));
      const path = normalizePath(folder ? `${folder}/${baseName}.md` : `${baseName}.md`);
      const conflict = this.app.vault.getAbstractFileByPath(path);
      if (conflict && conflict !== existing) {
        new Notice(this.t("noteRenameConflict", { path }));
        return false;
      }

      const content = await this.app.vault.read(existing);
      const updatedContent = renameHabitHeading(content, previousTitle, title);
      try {
        if (updatedContent !== content) await this.app.vault.modify(existing, updatedContent);
        if (path !== existing.path) await this.app.fileManager.renameFile(existing, path);
      } catch {
        if (updatedContent !== content) {
          await this.app.vault.modify(existing, content).catch(() => undefined);
        }
        new Notice(this.t("noteRenameFailed"));
        return false;
      }
      habit.notePath = existing.path;
    } else {
      habit.title = title;
      const file = await this.ensureHabitNote(directionIndex, habitIndex);
      if (!file) {
        habit.title = previousTitle;
        return false;
      }
    }

    habit.title = title;
    await this.savePluginData();
    await this.updateSummary();
    this.refreshViews();
    return true;
  }

  async openHabit(directionIndex: number, habitIndex: number): Promise<void> {
    const file = await this.ensureHabitNote(directionIndex, habitIndex);
    if (!file) return;
    await this.app.workspace.getLeaf(this.settings.openNotesInNewTab ? "tab" : false).openFile(file);
  }

  async addHabit(directionIndex: number): Promise<void> {
    this.board.directions[directionIndex].habits.push(createHabit());
    await this.savePluginData();
    this.refreshViews();
  }

  async removeHabit(directionIndex: number, habitIndex: number): Promise<void> {
    this.board.directions[directionIndex].habits.splice(habitIndex, 1);
    await this.savePluginData();
    await this.updateSummary();
    this.refreshViews();
  }

  async toggleHabit(directionIndex: number, habitIndex: number): Promise<void> {
    const file = await this.ensureHabitNote(directionIndex, habitIndex);
    if (!file) return;
    const today = localDate();
    const content = await this.app.vault.read(file);
    const result = toggleCompletion(content, today, this.t("noteCompletionHeading"));
    const title = this.board.directions[directionIndex].habits[habitIndex].title;
    new Notice(this.t(result.completed ? "noticeCompleted" : "noticeUncompleted", { name: title }));

    await this.app.vault.modify(file, result.content);
    this.refreshViews();
  }

  async openSummary(): Promise<void> {
    const path = await this.updateSummary();
    if (!path) return;
    const file = this.app.vault.getFileByPath(path);
    if (file) await this.app.workspace.getLeaf(this.settings.openNotesInNewTab ? "tab" : false).openFile(file);
  }

  async updateSummary(createIfMissing = true): Promise<string | null> {
    const entries: SummaryEntry[] = [];
    for (const direction of this.board.directions) {
      for (const habit of direction.habits) {
        if (!habit.title || !habit.notePath) continue;
        const file = this.app.vault.getFileByPath(habit.notePath);
        if (!file) continue;
        const content = await this.app.vault.cachedRead(file);
        entries.push({
          direction: direction.title,
          habit: habit.title,
          notePath: file.path,
          streak: calculateStreak(content)
        });
      }
    }

    const path = normalizeSummaryPath(this.settings.summaryPath, this.language);
    const content = buildSummary(this.board.goal, entries, localDate(), this.language);
    const existing = this.app.vault.getFileByPath(path);
    if (existing) {
      const currentContent = await this.app.vault.read(existing);
      if (!isHaradaSummary(currentContent)) {
        new Notice(this.t("summaryConflict", { path }));
        return null;
      }
      await this.app.vault.modify(existing, content);
    } else {
      if (!createIfMissing) return null;
      if (!this.folderExists(getParentPath(path))) {
        new Notice(this.t("folderNotFound", { path: getParentPath(path) }));
        return null;
      }
      await this.app.vault.create(path, content);
    }
    return path;
  }

  private scheduleSummaryUpdate(): void {
    if (this.summaryTimer !== null) window.clearTimeout(this.summaryTimer);
    this.summaryTimer = window.setTimeout(() => {
      this.summaryTimer = null;
      void this.updateSummary();
    }, 250);
  }

  async resetBoard(): Promise<void> {
    this.board = createDefaultBoard(this.language);
    await this.savePluginData();
    await this.updateSummary();
    this.refreshViews();
  }

  private async ensureHabitNote(directionIndex: number, habitIndex: number): Promise<TFile | null> {
    const habit = this.board.directions[directionIndex].habits[habitIndex];
    if (habit.notePath) {
      const existing = this.app.vault.getFileByPath(habit.notePath);
      if (existing) return existing;
    }

    const folder = normalizePath(this.settings.notesFolder || DEFAULT_SETTINGS.notesFolder).replace(/\/+$/g, "");
    if (!this.folderExists(folder)) {
      new Notice(this.t("folderNotFound", { path: folder }));
      return null;
    }
    const baseName = sanitizeFileName(habit.title || this.t("newHabitDefault"), this.t("newHabitDefault"));
    let path = normalizePath(folder ? `${folder}/${baseName}.md` : `${baseName}.md`);
    if (this.app.vault.getAbstractFileByPath(path)) {
      path = normalizePath(folder ? `${folder}/${baseName}-${habit.id.slice(-6)}.md` : `${baseName}-${habit.id.slice(-6)}.md`);
    }

    const content = [
      "---",
      "tags: [harada]",
      `harada_habit: ${habit.id}`,
      "---",
      "",
      `# ${habit.title || this.t("newHabitDefault")}`,
      "",
      `## ${this.t("noteCompletionHeading")}`,
      "",
      this.t("noteInstruction"),
      ""
    ].join("\n");
    const file = await this.app.vault.create(path, content);
    habit.notePath = file.path;
    if (!habit.title) habit.title = baseName;
    await this.savePluginData();
    return file;
  }

  private folderExists(path: string): boolean {
    if (!path || path === ".") return true;
    return this.app.vault.getAbstractFileByPath(path) instanceof TFolder;
  }
}

function getParentPath(path: string): string {
  const separator = path.lastIndexOf("/");
  return separator >= 0 ? path.slice(0, separator) : "";
}

function isHaradaSummary(content: string): boolean {
  const frontmatter = content.match(/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/);
  return frontmatter ? /^harada_summary:[ \t]*true[ \t]*$/m.test(frontmatter[1]) : false;
}

function sanitizeFileName(value: string, fallback: string): string {
  const sanitized = value
    .replace(/[\\/:*?"<>|#[\]^]/g, "-")
    .replace(/\s+/g, " ")
    .replace(/[. ]+$/g, "")
    .trim();
  return sanitized || fallback;
}
