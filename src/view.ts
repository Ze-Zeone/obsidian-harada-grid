import { ItemView, Menu, WorkspaceLeaf, setIcon } from "obsidian";
import { ConfirmModal, TextPromptModal } from "./modals";
import { localDate } from "./core";
import { COLOR_PRESETS, DEFAULT_DIRECTION_COLORS, DEFAULT_GOAL_COLOR, getMatchingColorPreset } from "./palettes";
import { formatActionCount } from "./i18n";
import type { Direction, Habit } from "./types";
import type HaradaPlugin from "./main";

export const HARADA_VIEW_TYPE = "harada-grid-view";
const BOARD_ORDER = [0, 1, 2, 7, -1, 3, 6, 5, 4];

export class HaradaView extends ItemView {
  private completedToday = new Set<string>();
  private refreshVersion = 0;
  private displayPanelOpen = false;

  constructor(leaf: WorkspaceLeaf, private readonly plugin: HaradaPlugin) {
    super(leaf);
  }

  getViewType(): string {
    return HARADA_VIEW_TYPE;
  }

  getDisplayText(): string {
    return this.plugin.t("openGrid");
  }

  getIcon(): string {
    return "layout-grid";
  }

  async onOpen(): Promise<void> {
    await this.refresh();
  }

  async refresh(): Promise<void> {
    const version = ++this.refreshVersion;
    this.render();
    const completed = new Set<string>();
    const today = localDate();
    const checks = this.plugin.board.directions.flatMap((direction) =>
      direction.habits.map((habit) => async () => {
        if (!habit.notePath) return;
        const file = this.plugin.app.vault.getFileByPath(habit.notePath);
        if (!file) return;
        const content = await this.app.vault.cachedRead(file);
        const pattern = new RegExp(`^[ \\t]*[-*+][ \\t]+\\[[xX]\\][ \\t]+${today}(?:[ \\t].*)?$`, "m");
        if (pattern.test(content)) completed.add(habit.id);
      })
    );
    await Promise.all(checks.map((check) => check()));
    if (version !== this.refreshVersion) return;
    this.completedToday = completed;
    this.render();
  }

  private render(): void {
    const root = this.contentEl;
    root.empty();
    root.addClass("harada-view");

    const header = root.createDiv("harada-header");
    const heading = header.createDiv("harada-heading");
    heading.createEl("h2", { text: this.plugin.t("openGrid") });
    heading.createEl("p", { text: this.plugin.t("gridSubtitle") });

    const summaryButton = header.createEl("button", {
      cls: "mod-cta",
      text: this.plugin.t("openStreakSummary")
    });
    summaryButton.addEventListener("click", () => void this.plugin.openSummary());

    const tools = root.createDiv("harada-view-tools");
    const customizeButton = tools.createEl("button", {
      cls: "harada-tool-button",
      attr: { "aria-label": this.plugin.t("customizeColors"), title: this.plugin.t("customizeColors") }
    });
    setIcon(customizeButton, "sliders-horizontal");
    if (this.displayPanelOpen) customizeButton.addClass("is-active");
    customizeButton.addEventListener("click", () => {
      this.displayPanelOpen = !this.displayPanelOpen;
      this.render();
    });

    const settingsButton = tools.createEl("button", {
      cls: "harada-tool-button",
      attr: { "aria-label": this.plugin.t("openSettings"), title: this.plugin.t("openSettings") }
    });
    setIcon(settingsButton, "settings");
    settingsButton.addEventListener("click", () => this.plugin.openSettings());

    if (this.displayPanelOpen) this.renderDisplayPanel(root);

    const board = root.createDiv("harada-board");
    BOARD_ORDER.forEach((directionIndex, position) => {
      if (directionIndex === -1) {
        board.appendChild(this.renderCenter());
      } else {
        board.appendChild(this.renderDirection(this.plugin.board.directions[directionIndex], directionIndex, position));
      }
    });

    const help = root.createDiv("harada-help");
    help.createSpan({ text: this.plugin.t("helpOpen") });
    help.createSpan({ text: this.plugin.t("helpCheck") });
    help.createSpan({ text: this.plugin.t("helpResize") });
  }

  private renderDisplayPanel(root: HTMLElement): void {
    const panel = root.createDiv("harada-display-panel");
    const header = panel.createDiv("harada-display-header");
    header.createEl("h3", { text: this.plugin.t("displaySettings") });
    const close = header.createEl("button", {
      cls: "harada-tool-button",
      attr: { "aria-label": this.plugin.t("close"), title: this.plugin.t("close") }
    });
    setIcon(close, "x");
    close.addEventListener("click", () => {
      this.displayPanelOpen = false;
      this.render();
    });

    panel.createEl("p", {
      cls: "harada-display-description",
      text: this.plugin.t("displaySettingsDesc")
    });
    this.renderPresetRow(panel);
    this.renderColorRow(panel, this.plugin.t("mainGoal"), this.plugin.settings.goalColor, -1);
    this.plugin.board.directions.forEach((direction, index) => {
      this.renderColorRow(panel, direction.title, this.plugin.settings.directionColors[index], index);
    });

    const reset = panel.createEl("button", {
      cls: "harada-reset-colors",
      text: this.plugin.t("resetColors")
    });
    reset.addEventListener("click", () => void this.resetColors());
  }

  private renderPresetRow(panel: HTMLElement): void {
    const row = panel.createDiv("harada-preset-row");
    row.createSpan({ text: this.plugin.t("colorPreset"), cls: "harada-color-name" });
    const select = row.createEl("select", {
      cls: "harada-preset-select",
      attr: { "aria-label": this.plugin.t("colorPreset") }
    });
    select.createEl("option", {
      value: "custom",
      text: this.plugin.t("customPalette"),
      attr: { disabled: true }
    });
    for (const preset of COLOR_PRESETS) {
      select.createEl("option", {
        value: preset.id,
        text: this.plugin.t(preset.labelKey)
      });
    }
    select.value = getMatchingColorPreset(
      this.plugin.settings.goalColor,
      this.plugin.settings.directionColors
    );
    select.addEventListener("change", () => void this.applyColorPreset(select.value));
  }

  private async applyColorPreset(id: string): Promise<void> {
    const preset = COLOR_PRESETS.find((candidate) => candidate.id === id);
    if (!preset) return;
    this.plugin.settings.goalColor = preset.goalColor;
    this.plugin.settings.directionColors = [...preset.directionColors];
    await this.plugin.savePluginData();
    this.render();
  }

  private renderColorRow(panel: HTMLElement, name: string, color: string, directionIndex: number): void {
    const row = panel.createDiv("harada-color-row");
    row.createSpan({ text: name, cls: "harada-color-name" });
    const input = row.createEl("input", {
      cls: "harada-color-input",
      attr: {
        type: "color",
        value: color,
        "aria-label": `${this.plugin.t("customizeColors")}: ${name}`
      }
    });
    input.addEventListener("change", () => void this.changeColor(directionIndex, input.value));
  }

  private async changeColor(directionIndex: number, color: string): Promise<void> {
    if (directionIndex === -1) {
      this.plugin.settings.goalColor = color;
    } else {
      this.plugin.settings.directionColors[directionIndex] = color;
    }
    await this.plugin.savePluginData();
    this.render();
  }

  private async resetColors(): Promise<void> {
    this.plugin.settings.goalColor = DEFAULT_GOAL_COLOR;
    this.plugin.settings.directionColors = [...DEFAULT_DIRECTION_COLORS];
    await this.plugin.savePluginData();
    this.render();
  }

  private renderCenter(): HTMLElement {
    const section = createSection("harada-center-section");
    section.style.setProperty("--harada-accent", this.plugin.settings.goalColor);
    const grid = section.createDiv("harada-center-grid");
    BOARD_ORDER.forEach((directionIndex) => {
      if (directionIndex === -1) {
        const goal = grid.createEl("button", "harada-goal");
        goal.createEl("small", { text: this.plugin.t("mainGoal") });
        goal.createEl("strong", { text: this.plugin.board.goal });
        goal.addEventListener("click", () => this.promptGoal());
      } else {
        const direction = this.plugin.board.directions[directionIndex];
        const button = grid.createEl("button", {
          cls: `harada-center-direction harada-color-${directionIndex}`,
          text: direction.title
        });
        button.style.setProperty("--harada-accent", this.plugin.settings.directionColors[directionIndex]);
        button.addEventListener("click", () => this.promptDirection(directionIndex));
      }
    });
    return section;
  }

  private renderDirection(direction: Direction, directionIndex: number, position: number): HTMLElement {
    const section = createSection(`harada-section harada-color-${directionIndex}`);
    section.style.setProperty("--harada-accent", this.plugin.settings.directionColors[directionIndex]);
    section.dataset.position = String(position);
    const grid = section.createDiv("harada-habit-grid");
    const cellCount = Math.max(8, direction.habits.length) + 1;

    for (let cellIndex = 0; cellIndex < cellCount; cellIndex += 1) {
      if (cellIndex === 4) {
        grid.appendChild(this.renderDirectionHub(direction, directionIndex));
        continue;
      }
      const habitIndex = cellIndex > 4 ? cellIndex - 1 : cellIndex;
      const habit = direction.habits[habitIndex];
      if (habit) {
        grid.appendChild(this.renderHabit(habit, directionIndex, habitIndex));
      } else {
        grid.createDiv("harada-grid-placeholder");
      }
    }
    return section;
  }

  private renderDirectionHub(direction: Direction, directionIndex: number): HTMLElement {
    const hub = createDiv();
    hub.className = "harada-direction-hub";
    const title = hub.createEl("button", {
      cls: "harada-direction-title",
      text: direction.title
    });
    title.addEventListener("click", () => this.promptDirection(directionIndex));

    const count = hub.createEl("small", {
      text: formatActionCount(direction.habits.length, this.plugin.language)
    });
    count.addClass("harada-direction-count");

    const controls = hub.createDiv("harada-direction-controls");
    const remove = controls.createEl("button", { attr: { "aria-label": this.plugin.t("removeLastAction") } });
    setIcon(remove, "minus");
    remove.addEventListener("click", () => this.confirmRemoveLast(directionIndex));

    const add = controls.createEl("button", { attr: { "aria-label": this.plugin.t("addAction") } });
    setIcon(add, "plus");
    add.addEventListener("click", () => void this.addHabit(directionIndex));
    return hub;
  }

  private renderHabit(habit: Habit, directionIndex: number, habitIndex: number): HTMLElement {
    const tile = createDiv();
    tile.className = "harada-habit";
    if (this.completedToday.has(habit.id)) tile.addClass("is-complete");

    if (!habit.title) {
      const empty = tile.createEl("button", "harada-empty-habit");
      setIcon(empty, "plus");
      empty.createSpan({ text: this.plugin.t("action") });
      empty.addEventListener("click", () => this.promptHabit(directionIndex, habitIndex));
      return tile;
    }

    const link = tile.createEl("a", {
      cls: "internal-link harada-habit-link",
      text: habit.title,
      href: habit.notePath ?? habit.title,
      attr: { "data-href": habit.notePath ?? habit.title }
    });
    link.addEventListener("click", (event) => {
      event.preventDefault();
      void this.plugin.openHabit(directionIndex, habitIndex);
    });

    const actions = tile.createDiv("harada-habit-actions");
    const check = actions.createEl("button", {
      cls: "harada-icon-button harada-check",
      attr: { "aria-label": this.plugin.t(this.completedToday.has(habit.id) ? "unmarkToday" : "completeToday") }
    });
    setIcon(check, this.completedToday.has(habit.id) ? "check-check" : "check");
    check.addEventListener("click", () => void this.toggleHabit(directionIndex, habitIndex));

    const edit = actions.createEl("button", {
      cls: "harada-icon-button",
      attr: { "aria-label": this.plugin.t("renameAction") }
    });
    setIcon(edit, "pencil");
    edit.addEventListener("click", () => this.promptHabit(directionIndex, habitIndex));

    tile.addEventListener("contextmenu", (event) => {
      event.preventDefault();
      const menu = new Menu();
      menu.addItem((item) => item
        .setTitle(this.plugin.t("openNote"))
        .setIcon("file-text")
        .onClick(() => void this.plugin.openHabit(directionIndex, habitIndex)));
      menu.addItem((item) => item
        .setTitle(this.plugin.t("renameCell"))
        .setIcon("pencil")
        .onClick(() => this.promptHabit(directionIndex, habitIndex)));
      menu.addItem((item) => item
        .setTitle(this.plugin.t("removeFromGrid"))
        .setIcon("trash-2")
        .onClick(() => this.confirmRemoveHabit(directionIndex, habitIndex)));
      menu.showAtMouseEvent(event);
    });
    return tile;
  }

  private promptGoal(): void {
    new TextPromptModal(
      this.app,
      this.plugin.t("mainGoal"),
      this.plugin.board.goal,
      this.plugin.t("goalPrompt"),
      async (value) => {
        this.plugin.board.goal = value;
        await this.plugin.savePluginData();
        await this.plugin.updateSummary();
        this.render();
      },
      this.plugin.language
    ).open();
  }

  private promptDirection(directionIndex: number): void {
    const direction = this.plugin.board.directions[directionIndex];
    new TextPromptModal(
      this.app,
      this.plugin.t("directionName"),
      direction.title,
      this.plugin.t("directionPlaceholder"),
      async (value) => {
        direction.title = value;
        await this.plugin.savePluginData();
        await this.plugin.updateSummary();
        this.render();
      },
      this.plugin.language
    ).open();
  }

  private promptHabit(directionIndex: number, habitIndex: number): void {
    const habit = this.plugin.board.directions[directionIndex].habits[habitIndex];
    new TextPromptModal(
      this.app,
      this.plugin.t(habit.title ? "renameCell" : "newHabit"),
      habit.title,
      this.plugin.t("habitPlaceholder"),
      async (value) => {
        const saved = await this.plugin.setHabitTitle(directionIndex, habitIndex, value);
        if (saved) await this.plugin.openHabit(directionIndex, habitIndex);
      },
      this.plugin.language
    ).open();
  }

  private async addHabit(directionIndex: number): Promise<void> {
    await this.plugin.addHabit(directionIndex);
    const habitIndex = this.plugin.board.directions[directionIndex].habits.length - 1;
    this.promptHabit(directionIndex, habitIndex);
  }

  private confirmRemoveLast(directionIndex: number): void {
    const habits = this.plugin.board.directions[directionIndex].habits;
    if (habits.length === 0) return;
    const habitIndex = habits.length - 1;
    if (habits[habitIndex].title) {
      this.confirmRemoveHabit(directionIndex, habitIndex);
    } else {
      void this.plugin.removeHabit(directionIndex, habitIndex);
    }
  }

  private confirmRemoveHabit(directionIndex: number, habitIndex: number): void {
    const habit = this.plugin.board.directions[directionIndex].habits[habitIndex];
    new ConfirmModal(
      this.app,
      this.plugin.t("removeActionTitle"),
      this.plugin.t("removeActionMessage", { name: habit.title || this.plugin.t("action") }),
      this.plugin.t("removeConfirm"),
      async () => this.plugin.removeHabit(directionIndex, habitIndex),
      this.plugin.language
    ).open();
  }

  private async toggleHabit(directionIndex: number, habitIndex: number): Promise<void> {
    await this.plugin.toggleHabit(directionIndex, habitIndex);
    await this.refresh();
  }
}

function createSection(className: string): HTMLElement {
  const section = createEl("section");
  section.className = className;
  return section;
}

