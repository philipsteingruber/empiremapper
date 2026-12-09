import { describe, expect, it } from "vitest";
import { readableName } from "./placeName.ts";

describe("readableName", () => {
  it("keeps a native name written in Latin script, even when an English name exists", () => {
    expect(readableName({ name: "Warszawa", "name:en": "Warsaw" })).toBe(
      "Warszawa",
    );
  });

  it("uses the English name when the native name is not in Latin script", () => {
    expect(readableName({ name: "Москва", "name:en": "Moscow" })).toBe(
      "Moscow",
    );
  });

  it("romanises a Russian Cyrillic name that has no English name", () => {
    expect(readableName({ name: "Сталинград" })).toBe("Stalingrad");
  });

  it("romanises a Ukrainian name by Ukrainian rules, where г is h", () => {
    expect(readableName({ name: "Чернігів" })).toBe("Chernihiv");
  });

  it("romanises a Greek name, dropping its accents", () => {
    expect(readableName({ name: "Θεσσαλονίκη" })).toBe("Thessaloniki");
  });
});
