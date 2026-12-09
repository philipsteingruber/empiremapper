import { describe, expect, it } from "vitest";
import { placeMinZoom } from "./placeMinZoom";

const smallCity = { population: 50_000, capital: false };
const millionCity = { population: 1_200_000, capital: false };

describe("placeMinZoom", () => {
  it("shows a small capital as early as a city of millions", () => {
    expect(
      placeMinZoom({ population: 300_000, capital: true }),
    ).toBeLessThanOrEqual(placeMinZoom(millionCity));
  });

  it("shows a larger city at a lower zoom than a smaller one", () => {
    expect(placeMinZoom(millionCity)).toBeLessThan(placeMinZoom(smallCity));
  });

  it("shows a city of unknown population no earlier than a small city", () => {
    expect(
      placeMinZoom({ population: 0, capital: false }),
    ).toBeGreaterThanOrEqual(placeMinZoom(smallCity));
  });
});
