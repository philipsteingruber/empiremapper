import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createRestingPointer } from "./restingPointer.ts";

const REST_DELAY_MS = 250;

describe("createRestingPointer", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("reports a feature once the pointer has rested on it for the delay", () => {
    const onRest = vi.fn();
    const pointer = createRestingPointer(REST_DELAY_MS, onRest);

    pointer.over("Poland");
    vi.advanceTimersByTime(REST_DELAY_MS);

    expect(onRest).toHaveBeenCalledExactlyOnceWith("Poland");
  });

  it("reports only the last of several features swept across faster than the delay", () => {
    const onRest = vi.fn();
    const pointer = createRestingPointer(REST_DELAY_MS, onRest);

    for (const country of ["France", "Belgium", "Germany", "Poland"]) {
      pointer.over(country);
      vi.advanceTimersByTime(REST_DELAY_MS / 5);
    }
    pointer.over("Lithuania");
    vi.advanceTimersByTime(REST_DELAY_MS);

    expect(onRest).toHaveBeenCalledExactlyOnceWith("Lithuania");
  });

  it("keeps counting while the pointer moves around within one feature", () => {
    const onRest = vi.fn();
    const pointer = createRestingPointer(REST_DELAY_MS, onRest);

    pointer.over("Poland");
    vi.advanceTimersByTime(REST_DELAY_MS / 2);
    pointer.over("Poland");
    vi.advanceTimersByTime(REST_DELAY_MS / 2);

    expect(onRest).toHaveBeenCalledExactlyOnceWith("Poland");
  });

  it("reports nothing once the pointer leaves every feature", () => {
    const onRest = vi.fn();
    const pointer = createRestingPointer(REST_DELAY_MS, onRest);

    pointer.over("Poland");
    pointer.over(null);
    vi.advanceTimersByTime(REST_DELAY_MS);

    expect(onRest).not.toHaveBeenCalled();
  });
});
