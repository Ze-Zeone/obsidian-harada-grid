import { App, PluginSettingTab, Setting, normalizePath } from "obsidian";
import { ConfirmModal } from "./modals";
import type HaradaPlugin from "./main";
import type { LanguagePreference } from "./types";

export class HaradaSettingTab extends PluginSettingTab {
  constructor(app: App, private readonly plugin: HaradaPlugin) {
    super(app, plugin);
  }

  display(): void {
    const { containerEl } = this;
    const t = this.plugin.t.bind(this.plugin);
    containerEl.empty();
    containerEl.createEl("h2", { text: "Harada Grid" });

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
          await this.plugin.updateSummary();
          this.display();
          this.plugin.refreshViews();
        }));

    new Setting(containerEl)
      .setName(t("settingsNotesFolder"))
      .setDesc(t("settingsNotesFolderDesc"))
      .addText((text) => text
        .setPlaceholder(this.plugin.settings.notesFolder)
        .setValue(this.plugin.settings.notesFolder)
        .onChange(async (value) => {
          this.plugin.settings.notesFolder = normalizePath(value.trim() || this.plugin.settings.notesFolder);
          await this.plugin.savePluginData();
        }));

    new Setting(containerEl)
      .setName(t("settingsSummaryPath"))
      .setDesc(t("settingsSummaryPathDesc"))
      .addText((text) => text
        .setPlaceholder(this.plugin.settings.summaryPath)
        .setValue(this.plugin.settings.summaryPath)
        .onChange(async (value) => {
          let path = normalizePath(value.trim() || this.plugin.settings.summaryPath);
          if (!path.toLowerCase().endsWith(".md")) path += ".md";
          this.plugin.settings.summaryPath = path;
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
