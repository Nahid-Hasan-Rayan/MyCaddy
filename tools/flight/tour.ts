// NHR - Nahid Hasan Rayan
// tour.ts: published launch monitor averages, used to fit the ball flight (PGA Tour) and to test it (LPGA Tour and curve examples)

// NHR: one club: ball speed (mph), launch (deg), spin (rpm), height (m), landing angle (deg), carry (m), club speed (mph), attack (deg)
export type Row = [club: string, ball: number, up: number, spin: number, height: number, land: number, carry: number, head: number, attack: number];

// NHR: PGA Tour averages, metres table: support.trackmangolf.com, article attachment 7349802113051, read 26 December 2026
export const PGA: Row[] = [
  ["Driver", 167, 10.9, 2686, 29, 38, 251, 113, -1.3], ["3-wood", 158, 9.2, 3655, 27, 43, 222, 107, -2.9], ["5-wood", 152, 9.4, 4350, 28, 47, 210, 103, -3.3], ["Hybrid", 146, 10.2, 4437, 27, 47, 206, 100, -3.5],
  ["3-iron", 142, 10.4, 4630, 25, 46, 194, 98, -3.1], ["4-iron", 137, 11, 4836, 26, 48, 186, 96, -3.4], ["5-iron", 132, 12.1, 5361, 28, 49, 177, 94, -3.7], ["6-iron", 127, 14.1, 6231, 27, 50, 167, 92, -4.1],
  ["7-iron", 120, 16.3, 7097, 29, 50, 157, 90, -4.3], ["8-iron", 115, 18.1, 7998, 28, 50, 146, 87, -4.5], ["9-iron", 109, 20.4, 8647, 27, 51, 135, 85, -4.7], ["PW", 102, 24.2, 9304, 27, 52, 124, 83, -5],
];
// NHR: LPGA Tour averages, metres table: article attachment 7349801987483, read 26 December 2026; never used for fitting
export const LPGA: Row[] = [
  ["Driver", 140, 13.2, 2611, 23, 37, 199, 94, 3], ["3-wood", 132, 11.2, 2704, 21, 39, 178, 90, -0.9], ["5-wood", 128, 12.1, 4501, 24, 43, 169, 88, -1.8], ["7-wood", 123, 12.7, 4693, 23, 46, 159, 85, -3],
  ["4-iron", 116, 14.3, 4801, 22, 43, 155, 80, -1.7], ["5-iron", 112, 14.8, 5081, 21, 45, 147, 79, -1.9], ["6-iron", 109, 17.1, 5943, 23, 46, 139, 78, -2.3], ["7-iron", 104, 19, 6699, 24, 47, 129, 76, -2.3],
  ["8-iron", 100, 20.8, 7494, 23, 47, 119, 74, -3.1], ["9-iron", 93, 23.9, 7589, 24, 47, 109, 72, -3.1], ["PW", 86, 25.7, 8403, 21, 48, 98, 70, -2.8],
];
// NHR: how far a ball bends for a face that is open to the path, in yards, centred hits: trackman.com/blog/face-to-path, read 26 December 2026
export const CURVES: { tour: "PGA" | "LPGA"; club: string; faceToPath: number; yards: number }[] = [
  { tour: "PGA", club: "Driver", faceToPath: -2, yards: -19 }, { tour: "PGA", club: "Driver", faceToPath: 5, yards: 44 }, { tour: "PGA", club: "6-iron", faceToPath: 2, yards: 8 }, { tour: "PGA", club: "6-iron", faceToPath: -5, yards: -20 },
  { tour: "LPGA", club: "Driver", faceToPath: 2, yards: 14 }, { tour: "LPGA", club: "Driver", faceToPath: -5, yards: -32 }, { tour: "LPGA", club: "6-iron", faceToPath: -2, yards: -6 }, { tour: "LPGA", club: "6-iron", faceToPath: 5, yards: 14 },
];
