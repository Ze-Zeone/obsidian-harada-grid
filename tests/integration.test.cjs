const assert = require("node:assert/strict");
const test = require("node:test");
const Module = require("node:module");

class TFile {
  constructor(path) {
    this.path = path;
  }
}

class TFolder {
  constructor(path) {
    this.path = path;
  }
}

class Notice {
  static messages = [];
  constructor(message) {
    Notice.messages.push(message);
  }
}

class EmptyClass {}
const obsidianStub = {
  App: EmptyClass,
  FuzzySuggestModal: EmptyClass,
  ItemView: EmptyClass,
  Menu: EmptyClass,
  Modal: EmptyClass,
  Notice,
  Plugin: EmptyClass,
  PluginSettingTab: EmptyClass,
  Setting: EmptyClass,
  TFile,
  TFolder,
  getLanguage: () => "ru",
  normalizePath: (path) => path.replace(/\\/g, "/").replace(/\/+/g, "/").replace(/^\.\//, ""),
  setIcon: () => undefined
};

const originalLoad = Module._load;
Module._load = function (request, parent, isMain) {
  if (request === "obsidian") return obsidianStub;
  return originalLoad.call(this, request, parent, isMain);
};
const HaradaPlugin = require("../main.js").default;
Module._load = originalLoad;

global.window = { setTimeout, clearTimeout };

class FakeVault {
  constructor() {
    this.files = new Map();
    this.folders = new Set();
    this.handlers = new Map();
  }

  on(event, callback) {
    this.handlers.set(event, callback);
    return { event, callback };
  }

  getFileByPath(path) {
    return this.files.get(path) ?? null;
  }

  getAbstractFileByPath(path) {
    return this.files.get(path) ?? [...this.folders].find((folder) => folder.path === path) ?? null;
  }

  async createFolder(path) {
    this.folders.add(new TFolder(path));
  }

  async create(path, content) {
    assert.equal(this.files.has(path), false, `File already exists: ${path}`);
    const file = new TFile(path);
    this.files.set(path, file);
    file.content = content;
    return file;
  }

  async read(file) {
    return file.content;
  }

  async cachedRead(file) {
    return file.content;
  }

  async modify(file, content) {
    file.content = content;
    const handler = this.handlers.get("modify");
    if (handler) handler(file);
  }
}

class FakeFileManager {
  constructor(vault) {
    this.vault = vault;
    this.renames = [];
    this.failNextRename = false;
  }

  async renameFile(file, newPath) {
    if (this.failNextRename) {
      this.failNextRename = false;
      throw new Error("Rename failed");
    }
    assert.equal(this.vault.files.has(newPath), false, `File already exists: ${newPath}`);
    const oldPath = file.path;
    this.vault.files.delete(oldPath);
    file.path = newPath;
    this.vault.files.set(newPath, file);
    this.renames.push({ oldPath, newPath });
    const handler = this.vault.handlers.get("rename");
    if (handler) handler(file, oldPath);
  }
}

function createApp() {
  const vault = new FakeVault();
  const fileManager = new FakeFileManager(vault);
  const opened = [];
  const workspace = {
    getLeavesOfType: () => [],
    getLeaf: () => ({
      openFile: async (file) => opened.push(file.path),
      setViewState: async () => undefined
    }),
    revealLeaf: async () => undefined,
    detachLeavesOfType: () => undefined
  };
  return { app: { vault, fileManager, workspace }, vault, fileManager, opened };
}

test("built plugin creates and renames notes, expands directions, tracks streaks and protects user files", async () => {
  const { app, vault, fileManager, opened } = createApp();
  const plugin = new HaradaPlugin();
  plugin.app = app;
  plugin.loadData = async () => null;
  plugin.saveData = async () => undefined;
  plugin.registerView = () => undefined;
  plugin.addRibbonIcon = () => undefined;
  plugin.addCommand = () => undefined;
  plugin.addSettingTab = () => undefined;
  plugin.registerEvent = () => undefined;
  await plugin.onload();

  assert.equal(plugin.board.directions.length, 8);
  assert.equal(plugin.board.directions[0].habits.length, 8);
  assert.equal(vault.folders.size, 0, "Loading the plugin must not create folders");
  assert.equal(vault.files.size, 0, "Loading the plugin must not create notes");

  const createdWithoutFolder = await plugin.setHabitTitle(0, 0, "Прогулка");
  assert.equal(createdWithoutFolder, false);
  assert.equal(plugin.board.directions[0].habits[0].title, "");
  assert.equal(vault.folders.size, 0, "A missing folder must not be created automatically");
  assert.equal(vault.files.size, 0);
  assert.match(Notice.messages.at(-1), /не существует/);

  await vault.createFolder("Harada");
  await vault.createFolder("Harada/Привычки");
  assert.equal(await plugin.setHabitTitle(0, 0, "Прогулка"), true);
  const habit = plugin.board.directions[0].habits[0];
  const note = vault.getFileByPath(habit.notePath);
  assert.ok(note instanceof TFile);
  assert.match(note.content, /# Прогулка/);
  assert.match(note.content, /harada_habit:/);
  assert.doesNotMatch(note.content, /harada_direction:/);

  await plugin.openHabit(0, 0);
  assert.deepEqual(opened, [habit.notePath]);

  await plugin.toggleHabit(0, 0);
  assert.match(note.content, /- \[x\] \d{4}-\d{2}-\d{2}/);
  await plugin.updateSummary();
  const summary = vault.getFileByPath(plugin.settings.summaryPath);
  assert.match(summary.content, /\[\[Harada\/Привычки\/Прогулка\\\|Прогулка\]\]/);
  assert.match(summary.content, /\| Здоровье \| .* \| 1 \| 1 \| 1 \|/);

  await plugin.toggleHabit(0, 0);
  assert.match(note.content, /- \[ \] \d{4}-\d{2}-\d{2}/);
  await plugin.updateSummary();
  assert.match(summary.content, /\| Здоровье \| .* \| 0 \| 0 \| 0 \| — \|/);

  const previousPath = habit.notePath;
  const previousContent = note.content;
  assert.equal(await plugin.setHabitTitle(0, 0, "Утренняя прогулка"), true);
  const renamedPath = "Harada/Привычки/Утренняя прогулка.md";
  assert.equal(habit.title, "Утренняя прогулка");
  assert.equal(habit.notePath, renamedPath);
  assert.equal(note.path, renamedPath);
  assert.equal(vault.getFileByPath(previousPath), null);
  assert.equal(vault.getFileByPath(renamedPath), note);
  assert.equal(note.content, previousContent.replace("# Прогулка", "# Утренняя прогулка"));
  assert.deepEqual(fileManager.renames, [{ oldPath: previousPath, newPath: renamedPath }]);
  assert.match(summary.content, /\[\[Harada\/Привычки\/Утренняя прогулка\\\|Утренняя прогулка\]\]/);
  await plugin.openHabit(0, 0);
  assert.deepEqual(opened, [previousPath, renamedPath]);

  await vault.create("Harada/Привычки/Занято.md", "Чужая заметка");
  assert.equal(await plugin.setHabitTitle(0, 0, "Занято"), false);
  assert.equal(habit.title, "Утренняя прогулка");
  assert.equal(habit.notePath, renamedPath);
  assert.equal(note.content, previousContent.replace("# Прогулка", "# Утренняя прогулка"));
  assert.equal(vault.getFileByPath("Harada/Привычки/Занято.md").content, "Чужая заметка");
  assert.match(Notice.messages.at(-1), /уже существует/);

  fileManager.failNextRename = true;
  assert.equal(await plugin.setHabitTitle(0, 0, "Неудачное имя"), false);
  assert.equal(habit.title, "Утренняя прогулка");
  assert.equal(habit.notePath, renamedPath);
  assert.equal(note.path, renamedPath);
  assert.equal(note.content, previousContent.replace("# Прогулка", "# Утренняя прогулка"));
  assert.match(Notice.messages.at(-1), /Не удалось переименовать/);

  await plugin.addHabit(0);
  assert.equal(plugin.board.directions[0].habits.length, 9);
  assert.equal(plugin.board.directions[1].habits.length, 8);
  await plugin.removeHabit(0, 8);
  assert.equal(plugin.board.directions[0].habits.length, 8);
  assert.ok(vault.getFileByPath(habit.notePath));

  await vault.create("Harada/Привычки/Чтение.md", "Чужая заметка");
  await plugin.setHabitTitle(0, 1, "Чтение");
  const secondHabit = plugin.board.directions[0].habits[1];
  assert.notEqual(secondHabit.notePath, "Harada/Привычки/Чтение.md");
  assert.equal(vault.getFileByPath("Harada/Привычки/Чтение.md").content, "Чужая заметка");

  const originalHabitContent = note.content;
  plugin.settings.summaryPath = habit.notePath;
  const result = await plugin.updateSummary();
  assert.equal(result, null);
  assert.equal(note.content, originalHabitContent);
  assert.match(Notice.messages.at(-1), /является обычной заметкой/);

  plugin.settings.summaryPath = "Missing/Streaks.md";
  assert.equal(await plugin.updateSummary(), null);
  assert.equal(vault.getAbstractFileByPath("Missing"), null);
  assert.equal(vault.getFileByPath("Missing/Streaks.md"), null);
  assert.match(Notice.messages.at(-1), /не существует/);

  plugin.onunload();
});
