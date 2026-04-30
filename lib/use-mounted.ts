"use client";

import { useSyncExternalStore } from "react";

const subscribe = () => () => {};
const getSnapshot = () => true;
const getServerSnapshot = () => false;

/**
 * Returns false during SSR + first hydration paint, then true.
 * Avoids the `react-hooks/set-state-in-effect` lint by using
 * useSyncExternalStore instead of useEffect+setState.
 */
export function useMounted(): boolean {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
