import { App, FuzzySuggestModal, TFolder } from "obsidian";

export class FolderSuggestModal extends FuzzySuggestModal<TFolder> {
  constructor(
    app: App,
    private readonly placeholder: string,
    private readonly onChoose: (folder: TFolder) => void | Promise<void>
  ) {
    super(app);
  }

  onOpen(): void {
    super.onOpen();
    this.setPlaceholder(this.placeholder);
  }

  getItems(): TFolder[] {
    return this.app.vault.getAllLoadedFiles()
      .filter((file): file is TFolder => file instanceof TFolder && file.path !== "/")
      .sort((left, right) => left.path.localeCompare(right.path));
  }

  getItemText(folder: TFolder): string {
    return folder.path;
  }

  onChooseItem(folder: TFolder): void {
    void this.onChoose(folder);
  }
}
