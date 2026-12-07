import { App, FuzzySuggestModal, TFolder } from "obsidian";

export class FolderSuggestModal extends FuzzySuggestModal<TFolder> {
  constructor(
    app: App,
    private readonly placeholder: string,
    private readonly onChoose: (folder: TFolder) => void | Promise<void>
  ) {
    super(app);
  }

  async onOpen(): Promise<void> {
    await super.onOpen();
    this.setPlaceholder(this.placeholder);
  }

  getItems(): TFolder[] {
    return this.app.vault.getAllFolders(false)
      .sort((left, right) => left.path.localeCompare(right.path));
  }

  getItemText(folder: TFolder): string {
    return folder.path;
  }

  onChooseItem(folder: TFolder): void {
    void this.onChoose(folder);
  }
}
