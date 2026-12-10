import type { TranslationKey } from "./i18n";

export const DEFAULT_GOAL_COLOR = "#8a5cf5";
export const DEFAULT_DIRECTION_COLORS = [
  "#e06c75",
  "#e5a54b",
  "#d6bd4f",
  "#72b879",
  "#4fb6ae",
  "#61afef",
  "#9b7ede",
  "#c678dd"
];

export interface ColorPreset {
  id: string;
  labelKey: TranslationKey;
  goalColor: string;
  directionColors: string[];
}

export const COLOR_PRESETS: ColorPreset[] = [
  {
    id: "default",
    labelKey: "paletteDefault",
    goalColor: DEFAULT_GOAL_COLOR,
    directionColors: DEFAULT_DIRECTION_COLORS
  },
  {
    id: "monochrome",
    labelKey: "paletteMonochrome",
    goalColor: "#6f6f6f",
    directionColors: [
      "#1f1f1f",
      "#383838",
      "#515151",
      "#6a6a6a",
      "#838383",
      "#9c9c9c",
      "#b5b5b5",
      "#cecece"
    ]
  },
  {
    id: "rainbow",
    labelKey: "paletteRainbow",
    goalColor: "#8a5cf5",
    directionColors: [
      "#f26d6d",
      "#f59e55",
      "#e7c95c",
      "#69c987",
      "#4fc3b1",
      "#5797e8",
      "#8c7ae6",
      "#c074d8"
    ]
  },
  {
    id: "ocean",
    labelKey: "paletteOcean",
    goalColor: "#177e9f",
    directionColors: [
      "#174a7c",
      "#1d6094",
      "#2376a8",
      "#298bb5",
      "#35a0bd",
      "#4db3c4",
      "#72c6ce",
      "#9bd9da"
    ]
  },
  {
    id: "sunset",
    labelKey: "paletteSunset",
    goalColor: "#c95d8c",
    directionColors: [
      "#a9405b",
      "#c34c55",
      "#dc6252",
      "#ed7a4d",
      "#f19752",
      "#eeb35f",
      "#d99a75",
      "#bd7f91"
    ]
  },
  {
    id: "forest",
    labelKey: "paletteForest",
    goalColor: "#4f7d4a",
    directionColors: [
      "#2f4a35",
      "#3d6340",
      "#4f7d4a",
      "#669553",
      "#83aa5f",
      "#9ab872",
      "#a5a06a",
      "#8b7652"
    ]
  }
];

export function getMatchingColorPreset(goalColor: string, directionColors: string[]): string {
  const preset = COLOR_PRESETS.find((candidate) =>
    candidate.goalColor === goalColor.toLowerCase()
    && candidate.directionColors.every((color, index) => color === directionColors[index]?.toLowerCase())
  );
  return preset?.id ?? "custom";
}
