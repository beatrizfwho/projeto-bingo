import { describe, expect, it } from "vitest";
import { cellKey } from "@/features/cards/card.utils";
import { makeValidGrid } from "@/features/cards/card.utils.test";
import {
  extractValidNumbersForManualFallback,
  parseOcrNumber,
  postValidateScannedGrid,
} from "./scanner.utils";

describe("scanner.utils", () => {
  it("parses OCR text into valid integers or null", () => {
    expect(parseOcrNumber(" 42 \n")).toBe(42);
    expect(parseOcrNumber("B7")).toBe(7);
    expect(parseOcrNumber("abc")).toBeNull();
    expect(parseOcrNumber("")).toBeNull();
  });

  it("flags out-of-range, duplicate, and empty cells as uncertain", () => {
    const raw = makeValidGrid();
    raw[0][0] = 25; // out of range for B (1..15)
    raw[1][1] = 16; // duplicates [0][1] = 16
    raw[4][4] = null; // unreadable / empty

    const result = postValidateScannedGrid(raw);

    expect(result.cells[cellKey(0, 0)]?.uncertain).toBe(true);
    expect(result.cells[cellKey(0, 0)]?.reason).toBe("out_of_range");

    expect(result.cells[cellKey(0, 1)]?.uncertain).toBe(true);
    expect(result.cells[cellKey(0, 1)]?.reason).toBe("duplicate");
    expect(result.cells[cellKey(1, 1)]?.uncertain).toBe(true);
    expect(result.cells[cellKey(1, 1)]?.reason).toBe("duplicate");

    expect(result.cells[cellKey(4, 4)]?.uncertain).toBe(true);
    expect(result.cells[cellKey(4, 4)]?.reason).toBe("empty");

    // Center cell is always free and not uncertain
    expect(result.cells[cellKey(2, 2)]?.uncertain).toBe(false);
    expect(result.cells[cellKey(2, 2)]?.value).toBeNull();

    // Valid cells remain certain
    expect(result.cells[cellKey(0, 2)]?.uncertain).toBe(false);
    expect(result.uncertainCount).toBe(4);
  });

  it("keeps only valid non-duplicate numbers for manual fallback", () => {
    const raw = makeValidGrid();
    raw[0][0] = 99; // invalid for B
    raw[1][1] = 16; // duplicate of [0][1]

    const validated = postValidateScannedGrid(raw);
    const fallback = extractValidNumbersForManualFallback(validated);

    expect(fallback[0][0]).toBeNull();
    expect(fallback[0][1]).toBeNull();
    expect(fallback[1][1]).toBeNull();
    expect(fallback[0][2]).toBe(31); // preserved!
    expect(fallback[2][2]).toBeNull(); // free cell
  });
});
