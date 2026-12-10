export type Language = "en" | "ru";
export type LanguagePreference = Language | "auto";

export interface Habit {
  id: string;
  title: string;
  notePath?: string;
}

export interface Direction {
  id: string;
  title: string;
  habits: Habit[];
}

export interface BoardData {
  version: 1;
  goal: string;
  directions: Direction[];
}

export interface HaradaSettings {
  language: LanguagePreference;
  notesFolder: string;
  summaryPath: string;
  openNotesInNewTab: boolean;
  goalColor: string;
  directionColors: string[];
}

export interface PluginData {
  settings: HaradaSettings;
  board: BoardData;
}

export interface HabitStreak {
  current: number;
  best: number;
  total: number;
  last: string | null;
}
