import { App, PluginSettingTab, Setting, normalizePath, type SettingDefinitionItem } from "obsidian";
import { FolderSuggestModal } from "./folder-suggest";
import { ConfirmModal } from "./modals";
import type HaradaPlugin from "./main";
import type { LanguagePreference } from "./types";

export class HaradaSettingTab extends PluginSettingTab {
  constructor(app: App, private readonly plugin: HaradaPlugin) {
    super(app, plugin);
  }

  getSettingDefinitions(): SettingDefinitionItem[] {
    const t = this.plugin.t.bind(this.plugin);
    return [
      {
        name: t("settingsLanguage"),
        desc: t("settingsLanguageDesc"),
        control: {
          key: "language",
          type: "dropdown",
          options: {
            auto: t("languageAuto"),
            en: t("languageEnglish"),
            ru: t("languageRussian")
          }
        }
      },
      {
        name: t("settingsNotesFolder"),
        desc: t("settingsNotesFolderDesc"),
        control: {
          key: "notesFolder",
          type: "folder",
          placeholder: t("folderInputPlaceholder")
        }
      },
      {
        name: t("settingsSummaryFolder"),
        desc: t("settingsSummaryFolderDesc"),
        control: {
          key: "summaryFolder",
          type: "folder",
          placeholder: t("folderInputPlaceholder")
        }
      },
      {
        name: t("settingsSummaryFileName"),
        desc: t("settingsSummaryFileNameDesc"),
        control: {
          key: "summaryFileName",
          type: "text",
          placeholder: this.plugin.language === "en" ? "Streaks.md" : "Стрики.md"
        }
      },
      {
        name: t("settingsOpenNewTab"),
        desc: t("settingsOpenNewTabDesc"),
        control: { key: "openNotesInNewTab", type: "toggle" }
      }
    ];
  }

  getControlValue(key: string): unknown {
    switch (key) {
      case "summaryFolder": return getParentPath(this.plugin.settings.summaryPath);
      case "summaryFileName": return getFileName(this.plugin.settings.summaryPath);
      case "language": return this.plugin.settings.language;
      case "notesFolder": return this.plugin.settings.notesFolder;
      case "openNotesInNewTab": return this.plugin.settings.openNotesInNewTab;
      default: return undefined;
    }
  }

  async setControlValue(key: string, value: unknown): Promise<void> {
    if (key === "language" && (value === "auto" || value === "en" || value === "ru")) {
      this.plugin.settings.language = value;
    } else if (key === "notesFolder" && typeof value === "string") {
      this.plugin.settings.notesFolder = normalizeFolderPath(value);
    } else if (key === "summaryFolder" && typeof value === "string") {
      const folder = normalizeFolderPath(value);
      const fileName = getFileName(this.plugin.settings.summaryPath);
      this.plugin.settings.summaryPath = folder ? `${folder}/${fileName}` : fileName;
    } else if (key === "summaryFileName" && typeof value === "string") {
      const fileName = sanitizeSummaryFileName(value);
      const folder = getParentPath(this.plugin.settings.summaryPath);
      this.plugin.settings.summaryPath = folder ? `${folder}/${fileName}` : fileName;
    } else if (key === "openNotesInNewTab" && typeof value === "boolean") {
      this.plugin.settings.openNotesInNewTab = value;
    } else {
      return;
    }

    await this.plugin.savePluginData();
    if (key === "language") {
      await this.plugin.updateSummary(false);
      this.plugin.refreshViews();
    }
  }

  display(): void {
    const { containerEl } = this;
    const t = this.plugin.t.bind(this.plugin);
    containerEl.empty();
    new Setting(containerEl).setName("Harada Grid").setHeading();

    const chooseFolder = (onChoose: (path: string) => Promise<void>) => {
      new FolderSuggestModal(
        this.app,
        t("folderPickerPlaceholder"),
        async (folder) => {
          await onChoose(folder.path);
          this.display();
        }
      ).open();
    };

    const setSummaryFolder = async (value: string) => {
      const folder = normalizeFolderPath(value);
      const fileName = getFileName(this.plugin.settings.summaryPath);
      this.plugin.settings.summaryPath = folder ? `${folder}/${fileName}` : fileName;
      await this.plugin.savePluginData();
    };

    new Setting(containerEl)
      .setName(t("settingsLanguage"))
      .setDesc(t("settingsLanguageDesc"))
      .addDropdown((dropdown) => dropdown
        .addOption("auto", t("languageAuto"))
        .addOption("en", t("languageEnglish"))
        .addOption("ru", t("languageRussian"))
        .setValue(this.plugin.settings.language)
        .onChange(async (value) => {
          this.plugin.settings.language = value as LanguagePreference;
          await this.plugin.savePluginData();
          await this.plugin.updateSummary(false);
          this.display();
          this.plugin.refreshViews();
        }));

    new Setting(containerEl)
      .setName(t("settingsNotesFolder"))
      .setDesc(t("settingsNotesFolderDesc"))
      .addText((text) => text
        .setPlaceholder(t("folderInputPlaceholder"))
        .setValue(this.plugin.settings.notesFolder)
        .onChange(async (value) => {
          this.plugin.settings.notesFolder = normalizeFolderPath(value || this.plugin.settings.notesFolder);
          await this.plugin.savePluginData();
        }))
      .addButton((button) => button
        .setButtonText(t("chooseFolder"))
        .onClick(() => chooseFolder(async (path) => {
          this.plugin.settings.notesFolder = path;
          await this.plugin.savePluginData();
        })));

    new Setting(containerEl)
      .setName(t("settingsSummaryFolder"))
      .setDesc(t("settingsSummaryFolderDesc"))
      .addText((text) => text
        .setPlaceholder(t("folderInputPlaceholder"))
        .setValue(getParentPath(this.plugin.settings.summaryPath))
        .onChange(async (value) => setSummaryFolder(value)))
      .addButton((button) => button
        .setButtonText(t("chooseFolder"))
        .onClick(() => chooseFolder(setSummaryFolder)));

    new Setting(containerEl)
      .setName(t("settingsSummaryFileName"))
      .setDesc(t("settingsSummaryFileNameDesc"))
      .addText((text) => text
        .setPlaceholder(this.plugin.language === "en" ? "Streaks.md" : "Стрики.md")
        .setValue(getFileName(this.plugin.settings.summaryPath))
        .onChange(async (value) => {
          const fileName = sanitizeSummaryFileName(value || getFileName(this.plugin.settings.summaryPath));
          const folder = getParentPath(this.plugin.settings.summaryPath);
          this.plugin.settings.summaryPath = folder ? `${folder}/${fileName}` : fileName;
          await this.plugin.savePluginData();
        }));

    new Setting(containerEl)
      .setName(t("settingsOpenNewTab"))
      .setDesc(t("settingsOpenNewTabDesc"))
      .addToggle((toggle) => toggle
        .setValue(this.plugin.settings.openNotesInNewTab)
        .onChange(async (value) => {
          this.plugin.settings.openNotesInNewTab = value;
          await this.plugin.savePluginData();
        }));

    new Setting(containerEl)
      .setName(t("openGrid"))
      .setDesc(t("openGridDesc"))
      .addButton((button) => button.setButtonText(t("open")).setCta().onClick(() => {
        void this.plugin.activateView();
      }));

    new Setting(containerEl)
      .setName(t("resetGrid"))
      .setDesc(t("resetGridDesc"))
      .addButton((button) => button.setButtonText(t("resetConfirm")).setWarning().onClick(() => {
        new ConfirmModal(
          this.app,
          t("resetGridTitle"),
          t("resetGridMessage"),
          t("resetConfirm"),
          async () => this.plugin.resetBoard(),
          this.plugin.language
        ).open();
      }));
  }
}

function normalizeFolderPath(value: string): string {
  return normalizePath(value.trim()).replace(/\/+$/g, "");
}

function getParentPath(path: string): string {
  const separator = path.lastIndexOf("/");
  return separator >= 0 ? path.slice(0, separator) : "";
}

function getFileName(path: string): string {
  const separator = path.lastIndexOf("/");
  return separator >= 0 ? path.slice(separator + 1) : path;
}

function sanitizeSummaryFileName(value: string): string {
  let fileName = value
    .replace(/[\\/:*?"<>|#[\]^]/g, "-")
    .replace(/[. ]+$/g, "")
    .trim();
  if (!fileName.toLowerCase().endsWith(".md")) fileName += ".md";
  return fileName;
}
