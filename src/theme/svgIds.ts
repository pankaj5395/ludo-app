import { useRef } from "react";

let seq = 0;

/**
 * Per-instance SVG ids. On web every mounted screen stays in the DOM, so a fixed
 * gradient id can resolve to a hidden screen's copy and render blank.
 */
export function useSvgIds<K extends string>(...names: K[]): Record<K, string> {
  const ref = useRef<Record<K, string> | null>(null);
  if (!ref.current) {
    const n = ++seq;
    ref.current = Object.fromEntries(names.map((k) => [k, `${k}-${n}`])) as Record<K, string>;
  }
  return ref.current;
}
