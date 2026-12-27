// NHR - Nahid Hasan Rayan
// icons.tsx: the app's line icons and the flag-and-green logo mark
import React, { memo } from "react";
import Svg, { Path, Rect } from "react-native-svg";

const PATHS = {
  run: "M8 5l11 7-11 7z",
  pause: "M8 5v14M16 5v14",
  play: "M7 21V3l11 5-11 5",
  improve: "M4 20V10M12 20V4M20 20v-7",
  caddy: "M4 5h16v11H10l-6 4z",
  me: "M12 12a4 4 0 100-8 4 4 0 000 8zM4 21c1-4 4-6 8-6s7 2 8 6",
  shield: "M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z",
  back: "M15 5l-7 7 7 7",
  next: "M9 5l7 7-7 7",
  down: "M5 9l7 7 7-7",
  up: "M5 15l7-7 7 7",
  plus: "M12 5v14M5 12h14",
  minus: "M5 12h14",
  close: "M6 6l12 12M18 6L6 18",
  check: "M5 13l4 4 10-11",
  bolt: "M13 3L5 14h6l-1 7 8-11h-6z",
  sun: "M12 16a4 4 0 100-8 4 4 0 000 8zM12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2",
  heat: "M10 14V5a2 2 0 014 0v9a4 4 0 11-4 0z",
  phone: "M5 4h4l2 5-2.5 1.5a11 11 0 005 5L15 13l5 2v4a1 1 0 01-1 1A15 15 0 014 5a1 1 0 011-1z",
  sound: "M4 9v6h4l5 4V5L8 9zM17 9a4 4 0 010 6",
  mute: "M4 9v6h4l5 4V5L8 9zM17 10l4 4M21 10l-4 4",
  card: "M5 3h14v18H5zM5 9h14M12 9v12",
  send: "M4 12l16-8-5 16-4-6z",
  mic: "M12 3a3 3 0 00-3 3v6a3 3 0 006 0V6a3 3 0 00-3-3zM5 11a7 7 0 0014 0M12 18v3",
  refresh: "M20 11a8 8 0 10-2.3 6.2M20 5v6h-6",
  list: "M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01",
  target: "M12 19a7 7 0 100-14 7 7 0 000 14zM12 2v5M12 17v5M2 12h5M17 12h5",
  zoom: "M10.5 17a6.5 6.5 0 100-13 6.5 6.5 0 000 13zM20 20l-4.8-4.8M8 10.5h5M10.5 8v5",
  walk: "M13 4a1.5 1.5 0 110 3 1.5 1.5 0 010-3zM10 21l2-6 2 2v4M9 11l2-3 3 1 2 3M12 8l-1 7",
} as const;

// NHR: icon name type
export type IconName = keyof typeof PATHS;

// NHR: icon component
export const Icon = memo(function Icon({ name, size = 22, color, width = 2 }: { name: IconName; size?: number; color: string; width?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d={PATHS[name]} stroke={color} strokeWidth={width} fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
});

// NHR: the logo mark; a flag on a green that also reads as plus or minus
export function Mark({ size = 48, ink, flag }: { size?: number; ink: string; flag: string }) {
  return (
    <Svg width={size} height={size} viewBox="16 10 70 79" accessibilityLabel="MyCaddy">
      <Rect x={21} y={35.5} width={30} height={9} rx={4.5} fill={ink} />
      <Path d="M56 28.2L79.6 38.4a1.8 1.8 0 010 3.2L56 51.8z" fill={flag} />
      <Rect x={45.5} y={15} width={9} height={50} rx={4.5} fill={ink} />
      <Rect x={21} y={75} width={58} height={9} rx={4.5} fill={ink} />
    </Svg>
  );
}
