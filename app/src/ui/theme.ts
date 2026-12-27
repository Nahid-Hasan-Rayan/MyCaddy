// NHR - Nahid Hasan Rayan
// theme.ts: labels, spacing, type scale and numerals; colours live in palettes.ts
import { Platform } from "react-native";
import type { ThemeName } from "../core/settings";
export { PALETTES, type Palette } from "./palettes";

// NHR: theme label
export const THEME_LABEL: Record<ThemeName, string> = { fairway: "Fairway", clubhouse: "Clubhouse", monsoon: "Monsoon", bungaraya: "Bunga Raya", aurora: "Aurora", contrast: "High contrast" };

// NHR: spacing and type scale; body 17, scores 34 or larger (A1 design rules)
export const space = { xs: 4, sm: 8, md: 12, lg: 18, xl: 28 };
// NHR: radius
export const radius = { sm: 10, md: 18, lg: 28, pill: 999 };
// NHR: type
export const type = { body: 17, small: 14, label: 12, h2: 26, h1: 34, score: 36 };
// NHR: touch
export const TOUCH = 48;
// NHR: narrow system numerals, so a three-digit distance can be very large beside the map
export const NUMERALS = Platform.select({ android: "sans-serif-condensed", ios: "AvenirNextCondensed-Bold", default: "Roboto Condensed" })!;
