import type { BingoCard, BingoColumnLetter, BingoGrid } from "@/features/cards/card.types";
import {
  BINGO_COLUMNS,
  GRID_SIZE,
  cellKey,
  isFreeCell,
} from "@/features/cards/card.utils";
import type {
  CellCoordinate,
  GameEvaluation,
  PatternMatchResult,
  PendingNotice,
  WinPatternDefinition,
} from "./game.types";

function buildStandardLinePatterns(): WinPatternDefinition[] {
  const patterns: WinPatternDefinition[] = [];

  for (let row = 0; row < GRID_SIZE; row += 1) {
    const cells: CellCoordinate[] = [];
    for (let col = 0; col < GRID_SIZE; col += 1) {
      cells.push({ row, col });
    }
    patterns.push({
      id: `row-${row}`,
      kind: "row",
      label: `Linha ${row + 1}`,
      cells,
    });
  }

  for (let col = 0; col < GRID_SIZE; col += 1) {
    const cells: CellCoordinate[] = [];
    for (let row = 0; row < GRID_SIZE; row += 1) {
      cells.push({ row, col });
    }
    patterns.push({
      id: `col-${col}`,
      kind: "column",
      label: `Coluna ${BINGO_COLUMNS[col].letter}`,
      cells,
    });
  }

  patterns.push({
    id: "diag-main",
    kind: "diagonal",
    label: "Diagonal principal",
    cells: Array.from({ length: GRID_SIZE }, (_, i) => ({ row: i, col: i })),
  });

  patterns.push({
    id: "diag-anti",
    kind: "diagonal",
    label: "Diagonal secundária",
    cells: Array.from({ length: GRID_SIZE }, (_, i) => ({
      row: i,
      col: GRID_SIZE - 1 - i,
    })),
  });

  const last = GRID_SIZE - 1;
  patterns.push({
    id: "corners",
    kind: "corners",
    label: "Quatro cantos",
    cells: [
      { row: 0, col: 0 },
      { row: 0, col: last },
      { row: last, col: 0 },
      { row: last, col: last },
    ],
  });

  return patterns;
}

/**
 * Standard 75-ball patterns: 5 rows, 5 columns, 2 diagonals and the four corners.
 */
export const STANDARD_LINE_PATTERNS: readonly WinPatternDefinition[] =
  buildStandardLinePatterns();

export function toggleMarkedNumber(
  markedNumbers: number[],
  target: number
): { nextMarked: number[]; wasMarked: boolean } {
  const index = markedNumbers.indexOf(target);
  if (index !== -1) {
    const nextMarked = [
      ...markedNumbers.slice(0, index),
      ...markedNumbers.slice(index + 1),
    ];
    return { nextMarked, wasMarked: false };
  }
  return { nextMarked: [...markedNumbers, target], wasMarked: true };
}

export function undoLastMarkedNumber(markedNumbers: number[]): {
  nextMarked: number[];
  removed: number | null;
} {
  if (markedNumbers.length === 0) {
    return { nextMarked: [], removed: null };
  }
  const removed = markedNumbers[markedNumbers.length - 1];
  return {
    nextMarked: markedNumbers.slice(0, -1),
    removed,
  };
}

export function getLastMarkedNumber(markedNumbers: number[]): number | null {
  if (markedNumbers.length === 0) return null;
  return markedNumbers[markedNumbers.length - 1];
}

export function getColumnLetterForNumber(
  value: number
): BingoColumnLetter | null {
  const found = BINGO_COLUMNS.find(
    (col) => value >= col.min && value <= col.max
  );
  return found?.letter ?? null;
}

export function formatBingoCall(value: number): string {
  const letter = getColumnLetterForNumber(value);
  return letter ? `${letter} ${value}` : String(value);
}

export function evaluatePattern(
  grid: BingoGrid,
  markedSet: Set<number>,
  pattern: WinPatternDefinition
): PatternMatchResult {
  let matchedCount = 0;
  const missingNumbers: number[] = [];

  for (const { row, col } of pattern.cells) {
    if (isFreeCell(row, col)) {
      matchedCount += 1;
      continue;
    }
    const num = grid[row]?.[col];
    if (typeof num === "number" && markedSet.has(num)) {
      matchedCount += 1;
    } else if (typeof num === "number") {
      missingNumbers.push(num);
    }
  }

  const totalCount = pattern.cells.length;
  const isComplete = matchedCount === totalCount;
  const isOneAway = !isComplete && missingNumbers.length === 1;

  return {
    pattern,
    matchedCount,
    totalCount,
    missingNumbers,
    isComplete,
    isOneAway,
  };
}

export function evaluateCardState(
  card: Pick<BingoCard, "numbers" | "markedNumbers">,
  patterns: readonly WinPatternDefinition[] = STANDARD_LINE_PATTERNS
): GameEvaluation {
  const markedSet = new Set(card.markedNumbers);
  const completedLines: PatternMatchResult[] = [];
  const oneAwayLines: PatternMatchResult[] = [];
  const completedCellKeys = new Set<string>();

  for (const pattern of patterns) {
    const result = evaluatePattern(card.numbers, markedSet, pattern);
    if (result.isComplete) {
      completedLines.push(result);
      for (const cell of pattern.cells) {
        completedCellKeys.add(cellKey(cell.row, cell.col));
      }
    } else if (result.isOneAway) {
      oneAwayLines.push(result);
    }
  }

  // Evaluate full card (24 markable numbers)
  let totalNumbers = 0;
  let markedCount = 0;
  const fullCardMissingNumbers: number[] = [];
  for (let row = 0; row < GRID_SIZE; row += 1) {
    for (let col = 0; col < GRID_SIZE; col += 1) {
      if (isFreeCell(row, col)) continue;
      const num = card.numbers[row]?.[col];
      if (typeof num === "number") {
        totalNumbers += 1;
        if (markedSet.has(num)) {
          markedCount += 1;
        } else {
          fullCardMissingNumbers.push(num);
        }
      }
    }
  }

  const isFullCard = totalNumbers > 0 && markedCount === totalNumbers;
  const isOneAwayFromFullCard =
    totalNumbers > 0 && totalNumbers - markedCount === 1;

  let oneAwayMessage: string | null = null;
  if (!isFullCard) {
    if (isOneAwayFromFullCard) {
      oneAwayMessage = "Falta 1 número para o BINGO!";
    } else if (oneAwayLines.length > 0) {
      const first = oneAwayLines[0];
      const kindLabel =
        first.pattern.kind === "row"
          ? "uma linha"
          : first.pattern.kind === "column"
            ? "uma coluna"
            : first.pattern.kind === "corners"
              ? "os quatro cantos"
              : "uma diagonal";
      oneAwayMessage = `Falta 1 número para completar ${kindLabel}!`;
    }
  }

  return {
    completedLines,
    oneAwayLines,
    completedCellKeys,
    isFullCard,
    isOneAwayFromFullCard,
    fullCardMissingNumbers,
    oneAwayMessage,
  };
}

/**
 * Every combination that is one number away from completion. When the whole
 * card is one number away, only that notice is shown (every other pending
 * combination waits for the same number).
 */
export function getPendingNotices(evaluation: GameEvaluation): PendingNotice[] {
  if (evaluation.isFullCard) return [];
  if (evaluation.isOneAwayFromFullCard) {
    return [
      {
        id: "full-card",
        label: "Cartela cheia",
        missingNumber: evaluation.fullCardMissingNumbers[0],
      },
    ];
  }
  const notices: PendingNotice[] = [];
  for (const line of evaluation.oneAwayLines) {
    notices.push({
      id: line.pattern.id,
      label: line.pattern.label,
      missingNumber: line.missingNumbers[0],
    });
  }
  return notices;
}
