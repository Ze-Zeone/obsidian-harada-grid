import { App, PluginSettingTab, normalizePath, type SettingDefinitionItem } from "obsidian";
import { ConfirmModal } from "./modals";
import type HaradaPlugin from "./main";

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
      },
      {
        name: t("openGrid"),
        desc: t("openGridDesc"),
        action: () => {
          void this.plugin.activateView();
        }
      },
      {
        name: t("resetGrid"),
        desc: t("resetGridDesc"),
        action: () => {
          new ConfirmModal(
            this.app,
            t("resetGridTitle"),
            t("resetGridMessage"),
            t("resetConfirm"),
            async () => this.plugin.resetBoard(),
            this.plugin.language
          ).open();
        }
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
      const currentName = getFileName(this.plugin.settings.summaryPath);
      const fileName = sanitizeSummaryFileName(value.trim() ? value : currentName);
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
