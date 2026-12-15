export type BingoColumnLetter = "B" | "I" | "N" | "G" | "O";

export interface BingoColumnConfig {
  index: number;
  letter: BingoColumnLetter;
  min: number;
  max: number;
}

/** 5x5 grid where row 2, col 2 is always null (casa livre). */
export type BingoGrid = (number | null)[][];

export type BingoCard = {
  id: string;
  name: string;
  numbers: BingoGrid;
  markedNumbers: number[]; // preserva a ordem de marcação
  createdAt: string;
  updatedAt: string;
};

export type CellValidationErrorCode =
  | "empty"
  | "out_of_range"
  | "duplicate"
  | "free_cell_invalid";

export interface CellValidationError {
  row: number;
  col: number;
  code: CellValidationErrorCode;
  message: string;
}

export interface CardValidationResult {
  valid: boolean;
  structureError?: string;
  cellErrors: Record<string, CellValidationError>;
}

export interface CardProgress {
  markedCount: number;
  totalCount: number;
  percentage: number;
}

export interface StorageOperationResult<T = void> {
  ok: boolean;
  data?: T;
  error?: string;
}
