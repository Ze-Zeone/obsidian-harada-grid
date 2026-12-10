# Harada Grid for Obsidian

[Русская версия](README.ru.md)

An expandable Harada method board for Obsidian. Break one main goal into eight directions and 64 actions, link every action to a Markdown note, and track daily habit streaks.

## Features

- A 9×9 board with one main goal, eight directions, and 64 initial actions.
- Independent `+` and `−` controls for every direction; the board is not limited to 64 actions.
- Clickable cells linked to regular Markdown notes.
- One-click daily completion with `- [x] YYYY-MM-DD` entries stored directly in habit notes.
- A generated streak summary with current streak, best streak, total days, last completion date, and internal links.
- English and Russian interfaces, including generated note templates and summaries.
- Custom accent colors for the main goal and every direction, with a graph-style display panel and palette reset.
- Automatic link updates when habit notes are renamed or moved.
- Safe file handling: existing notes are not overwritten, and removing a cell does not delete its note.
- Desktop and mobile support.

## Installation

### Manual installation

Requires Obsidian **1.13.0** or newer.

1. Download `main.js`, `manifest.json`, and `styles.css` from a release.
2. Create the folder `<your-vault>/.obsidian/plugins/harada-grid`.
3. Copy the three files into that folder.
4. Reload Obsidian and enable **Harada Grid** under **Settings → Community plugins**.

### Build from source

Requirements: Node.js 20 or newer and npm.

```sh
npm install
npm run build
```

The build creates `main.js` in the project root. Copy it together with `manifest.json` and `styles.css` into your vault's plugin folder.

For a vault located three directory levels above this project, you can also run:

```sh
npm run install:local
```

Alternatively, set the `VAULT_PATH` environment variable to your vault's absolute path before running the command.

## Usage

1. Click the grid icon in the ribbon or run **Open Harada grid** from the command palette.
2. Click the center cell to set your main goal.
3. Click a direction name to rename it.
4. Click an empty action cell, enter a habit name, and the plugin will create its note.
5. Click a habit name to open its note. Use the pencil to rename the cell or right-click for more actions.
6. Click **✓** to toggle completion for today.
7. Click **Open streak summary** to generate and open the report.
8. Use the sliders button in the upper-right corner to customize the main goal and direction colors. The gear button opens plugin settings.

Colors are saved in the vault and are not changed when the board is reset.

Removing a cell only removes it from the board. The linked Markdown note and its history remain in the vault.

## Settings

- **Interface language:** Auto, English, or Russian. Auto follows the Obsidian language. Existing user-defined goal and direction names are left unchanged.
- **Habit notes folder:** An existing vault folder for new habit notes. Enter a path such as `Personal/Habits/` or click **Choose** to select it from a folder list.
- **Streak summary folder:** An existing vault folder for the generated report. Folders are never created automatically; create the folder in Obsidian first.
- **Summary file name:** For example, `Streaks.md`. The file is created in the selected folder when the summary is generated. A file without the `harada_summary: true` marker is never overwritten.
- **Open notes in a new tab:** Controls habit notes and the summary.
- **Reset grid:** Restores the default 64 empty cells without deleting notes.

## Completion format and streak rules

Add a completed day to a habit note using this format:

```md
- [x] 2026-12-07
```

Unchecked tasks such as `- [ ] 2026-12-07` are preserved and can be completed with the grid button. Comments after the date are preserved.

The current streak includes today. If today is not marked yet, it is calculated through yesterday, so the streak does not reset before the day is over. Duplicate dates count once. The summary updates automatically after completion changes and can always be regenerated through the command palette.

## Development

```sh
npm run dev       # Watch and rebuild
npm run build     # Type-check and create a production build
npm test          # Unit and integration tests
```

The integration test exercises the built `main.js` against an in-memory Obsidian vault. No real vault files are required by the test suite.

## Versioning and releases

The plugin version is stored in `package.json` and `manifest.json`. `versions.json` maps plugin versions to the minimum compatible Obsidian version. Release tags use the exact semantic version without a `v` prefix, for example `1.1.0`.

Pushing a version tag runs the GitHub Actions release workflow. It installs dependencies, runs the tests, builds the plugin, creates GitHub artifact attestations, and publishes `main.js`, `manifest.json`, and `styles.css` as release assets.

## License

[MIT](LICENSE) © 2026 Zeone
