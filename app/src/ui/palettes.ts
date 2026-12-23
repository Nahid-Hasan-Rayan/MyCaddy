// NHR - Nahid Hasan Rayan
// palettes.ts: the six colour themes as plain data, so contrast can be tested
import type { ThemeName } from "../core/settings";

// NHR: palette type
export interface Palette {
  bg: string;
  surface: string;
  surface2: string;
  ink: string;
  muted: string;
  line: string;
  accent: string;
  onAccent: string;
  gold: string;
  danger: string;
  pin: string;
  rough: string;
  fairway: string;
  green: string;
  sand: string;
  water: string;
  dark: boolean;
}

// NHR: palettes
export const PALETTES: Record<ThemeName, Palette> = {
  fairway: { bg: "#edf2ef", surface: "#ffffff", surface2: "#dfe8e3", ink: "#0b1f19", muted: "#465a52", line: "#ccd9d3", accent: "#0a5a45", onAccent: "#ffffff", gold: "#7a5200", danger: "#b81f2a", pin: "#c9202f", rough: "#c6e2bf", fairway: "#9fd094", green: "#58b96a", sand: "#f1e1b3", water: "#74b4e2", dark: false },
  clubhouse: { bg: "#10231e", surface: "#18312a", surface2: "#23443a", ink: "#f0f6f2", muted: "#abc2b9", line: "#2f5246", accent: "#e8c36a", onAccent: "#1d1503", gold: "#f0cf85", danger: "#ff8f86", pin: "#ff8f86", rough: "#1f4030", fairway: "#2d5b40", green: "#3f8a55", sand: "#97844f", water: "#2f6d9c", dark: true },
  monsoon: { bg: "#101c2b", surface: "#19293c", surface2: "#233a53", ink: "#ebf3fa", muted: "#a5bad0", line: "#304a66", accent: "#86c8f5", onAccent: "#06192a", gold: "#f2c766", danger: "#ff9188", pin: "#ff9188", rough: "#1d3b3c", fairway: "#2b5852", green: "#3d8a6b", sand: "#8f8159", water: "#2c72a6", dark: true },
  bungaraya: { bg: "#faf1f3", surface: "#ffffff", surface2: "#f3dfe4", ink: "#2a0d15", muted: "#6b4953", line: "#e9ced5", accent: "#a60f38", onAccent: "#ffffff", gold: "#7a5200", danger: "#9c3200", pin: "#a60f38", rough: "#cfe6c8", fairway: "#a6d39b", green: "#5fbb6d", sand: "#f1e1b3", water: "#7db8e3", dark: false },
  aurora: { bg: "#070b12", surface: "#101825", surface2: "#1c2738", ink: "#eef6ff", muted: "#a3b4c9", line: "#2b3a50", accent: "#5ef2b8", onAccent: "#03140d", gold: "#ffd166", danger: "#ff8a8a", pin: "#ff7a8c", rough: "#0b2420", fairway: "#134538", green: "#1fa877", sand: "#8d7f54", water: "#1f62ad", dark: true },
  contrast: { bg: "#000000", surface: "#0d0d0d", surface2: "#262626", ink: "#ffffff", muted: "#dedede", line: "#6a6a6a", accent: "#ffd400", onAccent: "#000000", gold: "#7fe0ff", danger: "#ff8078", pin: "#ffd400", rough: "#0c2a0c", fairway: "#1f5c1f", green: "#2f9a2f", sand: "#a08a3a", water: "#1e5fb3", dark: true },
};
