/**
 * Tells when the pointer has stayed on one thing for `delayMs`, so slow work
 * (a Wikipedia request) waits until the reader is actually looking at it.
 */
export function createRestingPointer<Key>(
  delayMs: number,
  onRest: (key: Key) => void,
) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  let current: Key | null = null;

  return {
    /**
     * The pointer is over `key`, or over nothing when `key` is null. Pointer
     * moves within the same key keep the running count.
     */
    over(key: Key | null): void {
      if (key === current) {
        return;
      }
      current = key;
      clearTimeout(timer);
      if (key !== null) {
        timer = setTimeout(() => onRest(key), delayMs);
      }
    },
  };
}
