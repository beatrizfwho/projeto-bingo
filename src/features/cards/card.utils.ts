import type {
  BingoCard,
  BingoColumnConfig,
  BingoGrid,
  CardProgress,
  CardValidationResult,
  CellValidationError,
} from "./card.types";

export const GRID_SIZE = 5;
export const FREE_CELL_ROW = 2;
export const FREE_CELL_COL = 2;
export const TOTAL_MARKABLE_NUMBERS = 24;

export const BINGO_COLUMNS: readonly BingoColumnConfig[] = [
  { index: 0, letter: "B", min: 1, max: 15 },
  { index: 1, letter: "I", min: 16, max: 30 },
  { index: 2, letter: "N", min: 31, max: 45 },
  { index: 3, letter: "G", min: 46, max: 60 },
  { index: 4, letter: "O", min: 61, max: 75 },
] as const;

export function cellKey(row: number, col: number): string {
  return `${row}-${col}`;
}

export function isFreeCell(row: number, col: number): boolean {
  return row === FREE_CELL_ROW && col === FREE_CELL_COL;
}

export function createEmptyGrid(): BingoGrid {
  return Array.from({ length: GRID_SIZE }, () =>
    Array.from({ length: GRID_SIZE }, () => null)
  );
}

export function cloneGrid(grid: BingoGrid): BingoGrid {
  return grid.map((row) => [...row]);
}

export function isNumberInColumnRange(value: number, col: number): boolean {
  const config = BINGO_COLUMNS[col];
  if (!config || !Number.isInteger(value)) return false;
  return value >= config.min && value <= config.max;
}

export function getColumnNumbers(col: number): number[] {
  const config = BINGO_COLUMNS[col];
  if (!config) return [];
  const nums: number[] = [];
  for (let n = config.min; n <= config.max; n += 1) {
    nums.push(n);
  }
  return nums;
}

export function validateCardGrid(grid: BingoGrid): CardValidationResult {
  const cellErrors: Record<string, CellValidationError> = {};

  if (
    !Array.isArray(grid) ||
    grid.length !== GRID_SIZE ||
    grid.some((row) => !Array.isArray(row) || row.length !== GRID_SIZE)
  ) {
    return {
      valid: false,
      structureError: "A cartela precisa ter exatamente 5 linhas e 5 colunas.",
      cellErrors,
    };
  }

  const seen = new Map<number, { row: number; col: number }[]>();

  for (let row = 0; row < GRID_SIZE; row += 1) {
    for (let col = 0; col < GRID_SIZE; col += 1) {
      const value = grid[row][col];
      const key = cellKey(row, col);

      if (isFreeCell(row, col)) {
        if (value !== null) {
          cellErrors[key] = {
            row,
            col,
            code: "free_cell_invalid",
            message: "A casa central deve permanecer livre.",
          };
        }
        continue;
      }

      if (value === null || value === undefined || Number.isNaN(value)) {
        cellErrors[key] = {
          row,
          col,
          code: "empty",
          message: "Preencha este número.",
        };
        continue;
      }

      const config = BINGO_COLUMNS[col];
      if (!isNumberInColumnRange(value, col)) {
        cellErrors[key] = {
          row,
          col,
          code: "out_of_range",
          message: `Coluna ${config.letter} aceita de ${config.min} a ${config.max}.`,
        };
        continue;
      }

      const list = seen.get(value) ?? [];
      list.push({ row, col });
      seen.set(value, list);
    }
  }

  for (const [num, positions] of seen.entries()) {
    if (positions.length > 1) {
      for (const pos of positions) {
        const key = cellKey(pos.row, pos.col);
        cellErrors[key] = {
          row: pos.row,
          col: pos.col,
          code: "duplicate",
          message: `Número ${num} repetido na cartela.`,
        };
      }
    }
  }

  return {
    valid: Object.keys(cellErrors).length === 0,
    cellErrors,
  };
}

export function getCardNumbersSet(grid: BingoGrid): Set<number> {
  const result = new Set<number>();
  for (let row = 0; row < GRID_SIZE; row += 1) {
    for (let col = 0; col < GRID_SIZE; col += 1) {
      const value = grid[row]?.[col];
      if (typeof value === "number" && Number.isInteger(value)) {
        result.add(value);
      }
    }
  }
  return result;
}

export function hasIdenticalNumbers(gridA: BingoGrid, gridB: BingoGrid): boolean {
  for (let row = 0; row < GRID_SIZE; row += 1) {
    for (let col = 0; col < GRID_SIZE; col += 1) {
      if (gridA[row]?.[col] !== gridB[row]?.[col]) {
        return false;
      }
    }
  }
  return true;
}

export function findDuplicateCard(
  cards: BingoCard[],
  grid: BingoGrid,
  excludeCardId?: string
): BingoCard | undefined {
  return cards.find(
    (card) => card.id !== excludeCardId && hasIdenticalNumbers(card.numbers, grid)
  );
}

export function getNextDefaultCardName(cards: BingoCard[]): string {
  const usedNames = new Set(cards.map((c) => c.name.trim().toLowerCase()));
  let index = cards.length + 1;
  while (usedNames.has(`cartela ${index}`)) {
    index += 1;
  }
  return `Cartela ${index}`;
}

export function calculateCardProgress(card: BingoCard): CardProgress {
  const validSet = getCardNumbersSet(card.numbers);
  const uniqueMarked = new Set(
    card.markedNumbers.filter((num) => validSet.has(num))
  );
  const markedCount = Math.min(uniqueMarked.size, TOTAL_MARKABLE_NUMBERS);
  const percentage = Math.round((markedCount / TOTAL_MARKABLE_NUMBERS) * 100);

  return {
    markedCount,
    totalCount: TOTAL_MARKABLE_NUMBERS,
    percentage,
  };
}
