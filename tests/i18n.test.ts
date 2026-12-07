import assert from "node:assert/strict";
import test from "node:test";
import { buildSummary, createDefaultBoard, createDefaultSettings, normalizeData, normalizeSummaryPath } from "../src/core";
import { formatActionCount, resolveLanguage, translate } from "../src/i18n";

test("auto language follows Obsidian and explicit choices take priority", () => {
  assert.equal(resolveLanguage("auto", "ru-RU"), "ru");
  assert.equal(resolveLanguage("auto", "en-US"), "en");
  assert.equal(resolveLanguage("auto", "de"), "en");
  assert.equal(resolveLanguage("ru", "en-US"), "ru");
  assert.equal(resolveLanguage("en", "ru-RU"), "en");
});

test("English defaults localize the board and paths", () => {
  const board = createDefaultBoard("en");
  const settings = createDefaultSettings("en");
  assert.equal(board.goal, "My main goal");
  assert.deepEqual(board.directions.slice(0, 3).map((direction) => direction.title), [
    "Health",
    "Personal growth",
    "Relationships"
  ]);
  assert.equal(settings.notesFolder, "Harada/Habits");
  assert.equal(settings.summaryPath, "Harada/Streaks.md");
});

test("normalization adds new settings without changing saved content", () => {
  const board = createDefaultBoard("ru");
  board.goal = "Моя цель";
  const normalized = normalizeData({
    board,
    settings: { notesFolder: "My/Habits", summaryPath: "My/Summary.md" }
  }, "en");
  assert.equal(normalized.board.goal, "Моя цель");
  assert.equal(normalized.settings.notesFolder, "My/Habits");
  assert.equal(normalized.settings.summaryPath, "My/Summary.md");
  assert.equal(normalized.settings.language, "auto");
  assert.equal(normalized.settings.openNotesInNewTab, true);
});

test("legacy summary folder paths ending in a slash are migrated correctly", () => {
  assert.equal(
    normalizeSummaryPath("30_Areas/34_Life/Harada/", "ru"),
    "30_Areas/34_Life/Harada/Стрики.md"
  );
  assert.equal(
    normalizeSummaryPath("30_Areas/34_Life/Harada\\", "en"),
    "30_Areas/34_Life/Harada/Streaks.md"
  );
  assert.equal(normalizeSummaryPath("Harada/Report", "en"), "Harada/Report.md");
  assert.equal(normalizeSummaryPath("Harada/Report.md", "en"), "Harada/Report.md");
});

test("English summary and interpolation contain no Russian system labels", () => {
  const summary = buildSummary("My goal", [], "2026-12-07", "en");
  assert.match(summary, /# Habit streaks/);
  assert.match(summary, /\| Direction \| Habit \| Current streak \|/);
  assert.equal(translate("en", "noticeCompleted", { name: "Walk" }), "Completed: Walk");
  assert.equal(formatActionCount(1, "en"), "1 action");
  assert.equal(formatActionCount(9, "en"), "9 actions");
  assert.equal(formatActionCount(2, "ru"), "2 действия");
});
