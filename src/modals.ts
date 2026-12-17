import { App, Modal, Setting } from "obsidian";
import { translate } from "./i18n";
import type { Language } from "./types";

export class TextPromptModal extends Modal {
  private submitted = false;

  constructor(
    app: App,
    private readonly heading: string,
    private readonly initialValue: string,
    private readonly placeholder: string,
    private readonly onSubmit: (value: string) => void | Promise<void>,
    private readonly language: Language = "ru"
  ) {
    super(app);
  }

  onOpen(): void {
    this.titleEl.setText(this.heading);
    let inputValue = this.initialValue;

    const nameSetting = new Setting(this.contentEl)
      .setName(translate(this.language, "modalName"));
    nameSetting.settingEl.addClass("harada-text-prompt-setting");
    nameSetting.addText((text) => {
        text.setPlaceholder(this.placeholder).setValue(this.initialValue);
        text.onChange((value) => {
          inputValue = value;
        });
        text.inputEl.addEventListener("keydown", (event) => {
          if (event.key === "Enter") {
            event.preventDefault();
            void this.submit(inputValue);
          }
        });
        window.setTimeout(() => {
          text.inputEl.focus();
          text.inputEl.select();
        }, 0);
      });

    new Setting(this.contentEl)
      .addButton((button) => button.setButtonText(translate(this.language, "cancel")).onClick(() => this.close()))
      .addButton((button) => button
        .setButtonText(translate(this.language, "save"))
        .setCta()
        .onClick(() => void this.submit(inputValue)));
  }

  private async submit(value: string): Promise<void> {
    const trimmed = value.trim();
    if (!trimmed || this.submitted) return;
    this.submitted = true;
    await this.onSubmit(trimmed);
    this.close();
  }
}

export class ConfirmModal extends Modal {
  constructor(
    app: App,
    private readonly heading: string,
    private readonly message: string,
    private readonly confirmText: string,
    private readonly onConfirm: () => void | Promise<void>,
    private readonly language: Language = "ru"
  ) {
    super(app);
  }

  onOpen(): void {
    this.titleEl.setText(this.heading);
    this.contentEl.createEl("p", { text: this.message });
    new Setting(this.contentEl)
      .addButton((button) => button.setButtonText(translate(this.language, "cancel")).onClick(() => this.close()))
      .addButton((button) => button
        .setButtonText(this.confirmText)
        .setDestructive()
        .onClick(async () => {
          await this.onConfirm();
          this.close();
        }));
  }
}
