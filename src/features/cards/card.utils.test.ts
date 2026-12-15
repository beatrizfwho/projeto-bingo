import { describe, expect, it } from "vitest";
import type { BingoCard, BingoGrid } from "./card.types";
import {
  calculateCardProgress,
  cellKey,
  createEmptyGrid,
  hasIdenticalNumbers,
  validateCardGrid,
} from "./card.utils";

export function makeValidGrid(): BingoGrid {
  return [
    [1, 16, 31, 46, 61],
    [2, 17, 32, 47, 62],
    [3, 18, null, 48, 63],
    [4, 19, 34, 49, 64],
    [5, 20, 35, 50, 65],
  ];
}

describe("card.utils", () => {
  it("validates a correct 5x5 card grid", () => {
    const result = validateCardGrid(makeValidGrid());
    expect(result.valid).toBe(true);
    expect(Object.keys(result.cellErrors)).toHaveLength(0);
  });

  it("rejects wrong grid dimensions", () => {
    const result = validateCardGrid([[1, 2, 3]]);
    expect(result.valid).toBe(false);
    expect(result.structureError).toBeTruthy();
  });

  it("flags empty cells", () => {
    const grid = createEmptyGrid();
    const result = validateCardGrid(grid);
    expect(result.valid).toBe(false);
    expect(Object.keys(result.cellErrors)).toHaveLength(24);
    expect(result.cellErrors[cellKey(0, 0)]?.code).toBe("empty");
    expect(result.cellErrors[cellKey(2, 2)]).toBeUndefined();
  });

  it("flags out-of-range numbers per column", () => {
    const grid = makeValidGrid();
    grid[0][0] = 20; // B only accepts 1..15
    grid[0][4] = 80; // O only accepts 61..75
    const result = validateCardGrid(grid);
    expect(result.valid).toBe(false);
    expect(result.cellErrors[cellKey(0, 0)]?.code).toBe("out_of_range");
    expect(result.cellErrors[cellKey(0, 4)]?.code).toBe("out_of_range");
  });

  it("flags duplicate numbers in both cells", () => {
    const grid = makeValidGrid();
    grid[1][0] = 1; // duplicates [0][0] = 1
    const result = validateCardGrid(grid);
    expect(result.valid).toBe(false);
    expect(result.cellErrors[cellKey(0, 0)]?.code).toBe("duplicate");
    expect(result.cellErrors[cellKey(1, 0)]?.code).toBe("duplicate");
  });

  it("flags non-null center free cell", () => {
    const grid = makeValidGrid();
    grid[2][2] = 33;
    const result = validateCardGrid(grid);
    expect(result.valid).toBe(false);
    expect(result.cellErrors[cellKey(2, 2)]?.code).toBe("free_cell_invalid");
  });

  it("detects identical grids", () => {
    const a = makeValidGrid();
    const b = makeValidGrid();
    expect(hasIdenticalNumbers(a, b)).toBe(true);
    b[0][0] = 15;
    expect(hasIdenticalNumbers(a, b)).toBe(false);
  });

  it("calculates progress percentage accurately", () => {
    const card: BingoCard = {
      id: "c1",
      name: "Cartela 1",
      numbers: makeValidGrid(),
      markedNumbers: [1, 16, 31, 46, 61, 2], // 6 of 24 = 25%
      createdAt: "2026-12-15T12:00:00.000Z",
      updatedAt: "2026-12-15T12:00:00.000Z",
    };
    const progress = calculateCardProgress(card);
    expect(progress).toEqual({
      markedCount: 6,
      totalCount: 24,
      percentage: 25,
    });
  });
});
