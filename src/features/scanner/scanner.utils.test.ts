import { describe, expect, it } from "vitest";
import { cellKey } from "@/features/cards/card.utils";
import { makeValidGrid } from "@/features/cards/card.utils.test";
import {
  extractValidNumbersForManualFallback,
  isolateCellDigits,
  otsuThreshold,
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

/** Builds a grayscale cell: background colour plus filled rectangles. */
function makeCell(
  size: number,
  background: number,
  rects: { x: number; y: number; w: number; h: number; value: number }[]
): Uint8Array {
  const gray = new Uint8Array(size * size).fill(background);
  for (const r of rects) {
    for (let y = r.y; y < r.y + r.h; y += 1) {
      for (let x = r.x; x < r.x + r.w; x += 1) {
        gray[y * size + x] = r.value;
      }
    }
  }
  return gray;
}

describe("cell digit isolation", () => {
  it("finds a threshold between two intensity groups", () => {
    const gray = makeCell(20, 220, [{ x: 5, y: 5, w: 5, h: 10, value: 30 }]);
    const t = otsuThreshold(gray);
    expect(t).toBeGreaterThanOrEqual(30);
    expect(t).toBeLessThan(220);
  });

  it("returns null for a blank cell", () => {
    expect(isolateCellDigits(makeCell(100, 230, []), 100, 100)).toBeNull();
  });

  it("keeps both digits and drops grid lines touching the edge", () => {
    const gray = makeCell(100, 230, [
      { x: 0, y: 0, w: 100, h: 3, value: 10 }, // top grid line
      { x: 0, y: 0, w: 3, h: 100, value: 10 }, // left grid line
      { x: 30, y: 30, w: 12, h: 40, value: 20 }, // first digit
      { x: 50, y: 30, w: 14, h: 40, value: 20 }, // second digit
      { x: 85, y: 85, w: 2, h: 2, value: 20 }, // speck of dust
    ]);
    const result = isolateCellDigits(gray, 100, 100);
    expect(result?.box).toEqual({ x: 30, y: 30, width: 34, height: 40 });
    expect(result?.mask[1 * 100 + 50]).toBe(0); // grid line pixel dropped
  });

  it("handles light digits printed on a dark cell", () => {
    const gray = makeCell(100, 40, [{ x: 40, y: 25, w: 18, h: 50, value: 240 }]);
    const result = isolateCellDigits(gray, 100, 100);
    expect(result?.box).toEqual({ x: 40, y: 25, width: 18, height: 50 });
  });
});
