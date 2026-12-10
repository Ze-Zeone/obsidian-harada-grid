import assert from "node:assert/strict";
import test from "node:test";
import { COLOR_PRESETS, getMatchingColorPreset } from "../src/palettes";

test("five custom palettes plus the default palette are available", () => {
  assert.equal(COLOR_PRESETS.length, 6);
  assert.deepEqual(COLOR_PRESETS.map((preset) => preset.id), [
    "default",
    "monochrome",
    "rainbow",
    "ocean",
    "sunset",
    "forest"
  ]);
});

test("every palette contains a goal and eight valid direction colors", () => {
  for (const preset of COLOR_PRESETS) {
    assert.match(preset.goalColor, /^#[0-9a-f]{6}$/);
    assert.equal(preset.directionColors.length, 8);
    for (const color of preset.directionColors) assert.match(color, /^#[0-9a-f]{6}$/);
  }
});

test("preset detection recognizes exact palettes and manual customizations", () => {
  for (const preset of COLOR_PRESETS) {
    assert.equal(getMatchingColorPreset(preset.goalColor, preset.directionColors), preset.id);
  }
  const rainbow = COLOR_PRESETS.find((preset) => preset.id === "rainbow");
  assert.ok(rainbow);
  const customColors = [...rainbow.directionColors];
  customColors[0] = "#000000";
  assert.equal(getMatchingColorPreset(rainbow.goalColor, customColors), "custom");
});
