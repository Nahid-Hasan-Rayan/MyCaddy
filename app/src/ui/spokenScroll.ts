// NHR - Nahid Hasan Rayan
// spokenScroll.ts: lets "scroll down" move whichever page or sheet is on top
import { useEffect, useRef } from "react";
import type { FlatList, NativeScrollEvent, NativeSyntheticEvent, ScrollView } from "react-native";

interface Area {
  move(to: "down" | "up" | "top" | "bottom"): boolean;
}
const areas: Area[] = [];

// NHR: scroll the page on top; false when nothing can move that way
export function spokenScroll(to: "down" | "up" | "top" | "bottom"): boolean {
  return areas[areas.length - 1]?.move(to) ?? false;
}

// NHR: props for a ScrollView that can be moved by voice while it is on show
export function useSpokenScroll(shown: boolean) {
  const ref = useRef<ScrollView>(null);
  const at = useRef({ y: 0, view: 0, content: 0 });
  useEffect(() => {
    if (!shown) return;
    const a: Area = {
      move(to) {
        const { y, view, content } = at.current;
        const end = Math.max(0, content - view);
        const want = to === "top" ? 0 : to === "bottom" ? end : Math.max(0, Math.min(end, y + (to === "down" ? 0.75 : -0.75) * view));
        if (Math.abs(want - y) < 2) return false;
        ref.current?.scrollTo({ y: want, animated: true });
        at.current.y = want;
        return true;
      },
    };
    areas.push(a);
    return () => {
      areas.splice(areas.indexOf(a), 1);
    };
  }, [shown]);
  return {
    ref,
    scrollEventThrottle: 100,
    onScroll: (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      at.current = { y: e.nativeEvent.contentOffset.y, view: e.nativeEvent.layoutMeasurement.height, content: e.nativeEvent.contentSize.height };
    },
    onLayout: (e: { nativeEvent: { layout: { height: number } } }) => {
      at.current.view = e.nativeEvent.layout.height;
    },
    onContentSizeChange: (_w: number, h: number) => {
      at.current.content = h;
    },
  };
}

// NHR: the same for a list that grows from the bottom: there "up" goes back in time
export function useSpokenList<V>(shown: boolean) {
  const ref = useRef<FlatList<V>>(null);
  const at = useRef({ y: 0, view: 0, content: 0 });
  useEffect(() => {
    if (!shown) return;
    const a: Area = {
      move(to) {
        const { y, view, content } = at.current;
        const end = Math.max(0, content - view);
        const want = to === "bottom" ? 0 : to === "top" ? end : Math.max(0, Math.min(end, y + (to === "up" ? 0.75 : -0.75) * view));
        if (Math.abs(want - y) < 2) return false;
        ref.current?.scrollToOffset({ offset: want, animated: true });
        at.current.y = want;
        return true;
      },
    };
    areas.push(a);
    return () => {
      areas.splice(areas.indexOf(a), 1);
    };
  }, [shown]);
  return {
    ref,
    scrollEventThrottle: 100,
    onScroll: (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      at.current = { y: e.nativeEvent.contentOffset.y, view: e.nativeEvent.layoutMeasurement.height, content: e.nativeEvent.contentSize.height };
    },
    onContentSizeChange: (_w: number, h: number) => {
      at.current.content = h;
    },
  };
}
