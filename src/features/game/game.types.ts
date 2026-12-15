export type WinPatternKind = "row" | "column" | "diagonal" | "full_card";

export interface CellCoordinate {
  row: number;
  col: number;
}

export interface WinPatternDefinition {
  id: string;
  kind: WinPatternKind;
  label: string;
  cells: readonly CellCoordinate[];
}

export interface PatternMatchResult {
  pattern: WinPatternDefinition;
  matchedCount: number;
  totalCount: number;
  missingNumbers: number[];
  isComplete: boolean;
  isOneAway: boolean;
}

export interface GameEvaluation {
  completedLines: PatternMatchResult[];
  oneAwayLines: PatternMatchResult[];
  completedCellKeys: Set<string>;
  isFullCard: boolean;
  isOneAwayFromFullCard: boolean;
  oneAwayMessage: string | null;
}
