import { describe, expect, it } from "vitest";
import { cn, formatShortDate, generateId } from "./utils";

describe("lib/utils", () => {
  it("joins truthy class names", () => {
    expect(cn("a", undefined, false, "b", null)).toBe("a b");
  });

  it("generates unique ids", () => {
    const first = generateId();
    const second = generateId();
    expect(first).toBeTruthy();
    expect(first).not.toBe(second);
  });

  it("handles invalid dates gracefully", () => {
    expect(formatShortDate("invalid-date")).toBe("");
    expect(formatShortDate("2026-12-15T12:00:00.000Z")).toBeTruthy();
  });
});
