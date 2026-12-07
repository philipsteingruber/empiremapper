import { type RefObject, useRef, useState } from "react";

/**
 * State that rendering reads, mirrored into a ref for callbacks registered
 * once with MapLibre, which would otherwise keep the value from their first
 * render. Setting it updates both.
 */
export function useStateWithRef<T>(
  initial: T,
): [T, RefObject<T>, (next: T) => void] {
  const [value, setValue] = useState(initial);
  const ref = useRef(initial);
  function set(next: T) {
    ref.current = next;
    setValue(next);
  }
  return [value, ref, set];
}
