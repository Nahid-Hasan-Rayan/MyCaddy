// NHR - Nahid Hasan Rayan
// oneTop.ts: which of the open sheets is on top
export interface Up {
  id: number;
  alert: boolean;
}

// NHR: the newest alert if there is one, otherwise the newest sheet
export const topOf = (l: readonly Up[]): number | null => (l.filter((x) => x.alert).pop() ?? l[l.length - 1])?.id ?? null;
