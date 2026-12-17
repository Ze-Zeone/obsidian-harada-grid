import assert from "node:assert/strict";
import test from "node:test";
import {
  buildSummary,
  calculateStreak,
  createDefaultBoard,
  extractCompletionDates,
  localDate,
  normalizeData,
  renameHabitHeading,
  shiftDate,
  toggleCompletion
} from "../src/core";

test("default board has one goal, eight directions and 64 actions", () => {
  const board = createDefaultBoard();
  assert.equal(board.directions.length, 8);
  assert.equal(board.directions.reduce((sum, direction) => sum + direction.habits.length, 0), 64);
  assert.equal(new Set(board.directions.flatMap((direction) => direction.habits.map((habit) => habit.id))).size, 64);
});

test("normalization preserves expanded directions and fills missing data", () => {
  const board = createDefaultBoard();
  board.goal = "Тестовая цель";
  board.directions[0].habits.push({ id: "extra", title: "Девятое действие", notePath: "Harada/Extra.md" });
  const normalized = normalizeData({ board, settings: { notesFolder: "", summaryPath: "Summary" } });
  assert.equal(normalized.board.goal, "Тестовая цель");
  assert.equal(normalized.board.directions[0].habits.length, 9);
  assert.equal(normalized.board.directions[0].habits[8].notePath, "Harada/Extra.md");
  assert.equal(normalized.board.directions[1].habits.length, 8);
  assert.equal(normalized.settings.notesFolder, "Harada/Привычки");
  assert.equal(normalized.settings.summaryPath, "Summary.md");
});

test("completion parser accepts valid checkboxes and ignores unchecked or invalid dates", () => {
  const content = [
    "- [x] 2026-12-05",
    "* [X] 2026-12-06 тренировка",
    "- [ ] 2026-12-07",
    "- [x] 2026-02-30",
    "- [x] 2026-12-05",
    "обычный текст 2026-12-08"
  ].join("\n");
  assert.deepEqual([...extractCompletionDates(content)].sort(), ["2026-12-05", "2026-12-06"]);
});

test("current streak includes today", () => {
  const content = "- [x] 2026-12-05\n- [x] 2026-12-06\n- [x] 2026-12-07";
  assert.deepEqual(calculateStreak(content, "2026-12-07"), {
    current: 3,
    best: 3,
    total: 3,
    last: "2026-12-07"
  });
});

test("current streak survives an unmarked today and counts the best historical run", () => {
  const content = [
    "- [x] 2026-11-01",
    "- [x] 2026-11-02",
    "- [x] 2026-11-03",
    "- [x] 2026-11-04",
    "- [x] 2026-12-05",
    "- [x] 2026-12-06"
  ].join("\n");
  assert.deepEqual(calculateStreak(content, "2026-12-07"), {
    current: 2,
    best: 4,
    total: 6,
    last: "2026-12-06"
  });
});

test("current streak is zero when yesterday and today are missing", () => {
  const streak = calculateStreak("- [x] 2026-12-05", "2026-12-07");
  assert.equal(streak.current, 0);
  assert.equal(streak.best, 1);
});

test("date arithmetic handles month and leap-year boundaries", () => {
  assert.equal(shiftDate("2027-01-01", -1), "2026-12-31");
  assert.equal(shiftDate("2028-02-28", 1), "2028-02-29");
  const streak = calculateStreak("- [x] 2028-02-28\n- [x] 2028-02-29\n- [x] 2028-03-01", "2028-03-01");
  assert.equal(streak.current, 3);
});

test("habit heading rename updates only the exact matching top-level heading", () => {
  const original = [
    "# Sleep  ",
    "Sleep remains ordinary text.",
    "## Sleep",
    "# Custom title",
    "- [x] 2026-12-07"
  ].join("\n");
  const renamed = renameHabitHeading(original, "Sleep", "Sleeping");
  assert.equal(renamed, original.replace("# Sleep  ", "# Sleeping  "));
  assert.equal(renameHabitHeading("# Custom title\n", "Sleep", "Sleeping"), "# Custom title\n");
});

test("habit heading rename escapes regular expression characters", () => {
  assert.equal(
    renameHabitHeading("# Sleep [deep] (v1.0)\n", "Sleep [deep] (v1.0)", "Sleeping"),
    "# Sleeping\n"
  );
});

test("toggle adds and removes only the selected day", () => {
  const original = "# Привычка\n\n## Выполнения\n- [x] 2026-12-06\n";
  const added = toggleCompletion(original, "2026-12-07");
  assert.equal(added.completed, true);
  assert.match(added.content, /- \[x\] 2026-12-06/);
  assert.match(added.content, /- \[x\] 2026-12-07/);
  const removed = toggleCompletion(added.content, "2026-12-07");
  assert.equal(removed.completed, false);
  assert.doesNotMatch(removed.content, /- \[x\] 2026-12-07/);
  assert.match(removed.content, /- \[x\] 2026-12-06/);
});

test("toggle completes an unchecked task without deleting its comment", () => {
  const original = "# Привычка\n- [ ] 2026-12-07 запланировано\n";
  const completed = toggleCompletion(original, "2026-12-07");
  assert.equal(completed.completed, true);
  assert.equal(completed.content, "# Привычка\n- [x] 2026-12-07 запланировано\n");
  const uncompleted = toggleCompletion(completed.content, "2026-12-07");
  assert.equal(uncompleted.completed, false);
  assert.equal(uncompleted.content, original);
});

test("summary contains internal links and streak values", () => {
  const markdown = buildSummary("Главная цель", [{
    direction: "Здоровье",
    habit: "Прогулка",
    notePath: "Harada/Привычки/Прогулка.md",
    streak: { current: 4, best: 8, total: 12, last: "2026-12-07" }
  }], "2026-12-07");
  assert.match(markdown, /\[\[Harada\/Привычки\/Прогулка\\\|Прогулка\]\]/);
  assert.match(markdown, /\| Здоровье \| .* \| 4 \| 8 \| 12 \| 2026-12-07 \|/);
});

test("localDate uses local calendar fields", () => {
  assert.equal(localDate(new Date(2026, 11, 7, 23, 30)), "2026-12-07");
});
