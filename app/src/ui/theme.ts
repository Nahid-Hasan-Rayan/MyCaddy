// NHR - Nahid Hasan Rayan
// theme.ts: design tokens for the five themes; every screen reads colours from here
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
  rough: string;
  fairway: string;
  green: string;
  sand: string;
  water: string;
  dark: boolean;
}

// NHR: palettes
export const PALETTES: Record<ThemeName, Palette> = {
  fairway: { bg: "#f4f5f1", surface: "#ffffff", surface2: "#eef1ec", ink: "#111611", muted: "#5d685f", line: "#e2e6e0", accent: "#0f5132", onAccent: "#ffffff", gold: "#9a6c00", danger: "#c8352a", rough: "#cfe6c6", fairway: "#a8d697", green: "#71c86c", sand: "#ecdcaa", water: "#7fb8e6", dark: false },
  clubhouse: { bg: "#0b0e0c", surface: "#141a16", surface2: "#1b231e", ink: "#edf2ee", muted: "#97a39b", line: "#25302a", accent: "#4cc38a", onAccent: "#06140c", gold: "#d9b55a", danger: "#f07b70", rough: "#1f3a24", fairway: "#2f5a33", green: "#3f8a45", sand: "#8c7a4a", water: "#2b5f8f", dark: true },
  monsoon: { bg: "#0a1418", surface: "#112027", surface2: "#16303a", ink: "#e5f1f4", muted: "#93aab3", line: "#1f3943", accent: "#56c2d9", onAccent: "#04161c", gold: "#f2c14e", danger: "#ff7a6e", rough: "#1d3b36", fairway: "#2c5b4f", green: "#3e8a6c", sand: "#8f8159", water: "#2a6f9e", dark: true },
  bungaraya: { bg: "#fbf7f6", surface: "#ffffff", surface2: "#f6ecea", ink: "#1d1214", muted: "#6c5a5d", line: "#efe1df", accent: "#b3122e", onAccent: "#ffffff", gold: "#1f6b45", danger: "#b3122e", rough: "#d6eacb", fairway: "#abd79b", green: "#74c96e", sand: "#efddb0", water: "#86bce6", dark: false },
  contrast: { bg: "#000000", surface: "#000000", surface2: "#111111", ink: "#ffffff", muted: "#d8d8d8", line: "#5a5a5a", accent: "#ffd400", onAccent: "#000000", gold: "#7fe0ff", danger: "#ff5a4f", rough: "#0c2a0c", fairway: "#1f5c1f", green: "#2f9a2f", sand: "#a08a3a", water: "#1e5fb3", dark: true },
};

// NHR: theme label
export const THEME_LABEL: Record<ThemeName, string> = { fairway: "Fairway", clubhouse: "Clubhouse", monsoon: "Monsoon", bungaraya: "Bunga Raya", contrast: "High contrast" };

// NHR: spacing and type scale; body 17, scores 34 or larger (A1 design rules)
export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24 };
// NHR: radius
export const radius = { sm: 10, md: 16, lg: 22, pill: 999 };
// NHR: type
export const type = { body: 17, small: 14, label: 12, h2: 24, h1: 30, score: 36 };
// NHR: touch
export const TOUCH = 48;
