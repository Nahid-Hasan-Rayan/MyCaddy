// NHR - Nahid Hasan Rayan
// onTop.ts: an iPhone shows one sheet at a time and silently ignores a second, so there only the newest one is up, and a safety alert always wins
import { useEffect, useRef, useState } from "react";
import { Platform } from "react-native";
import { signal, useSignal } from "../live";
import { topOf, type Up } from "../core/oneTop";

const ups = signal<readonly Up[]>([]);
// NHR: an iPhone needs the old sheet to be gone before the next can rise
const GONE_MS = 450;
let count = 0;

// NHR: whether a sheet that wants to be open may be on screen now; on Android it always may
export function useOnTop(open: boolean, alert = false): boolean {
  const id = useRef(0);
  if (!id.current) id.current = ++count;
  const list = useSignal(ups);
  const many = Platform.OS === "ios";
  const mine = open && (!many || topOf(list) === id.current);
  const [late, setLate] = useState(false);
  useEffect(() => {
    if (!many || !open) return;
    const me = { id: id.current, alert };
    ups.set([...ups.get(), me]);
    return () => ups.set(ups.get().filter((x) => x !== me));
  }, [open]);
  const others = list.length > 1;
  useEffect(() => {
    if (!mine) return setLate(false);
    const t = setTimeout(() => setLate(true), many && others ? GONE_MS : 0);
    return () => clearTimeout(t);
  }, [mine]);
  return many ? mine && late : open;
}
