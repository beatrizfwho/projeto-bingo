export type WinPatternKind =
  | "row"
  | "column"
  | "diagonal"
  | "corners"
  | "full_card";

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
  /** Numbers still unmarked on the whole card. */
  fullCardMissingNumbers: number[];
  oneAwayMessage: string | null;
}

/** One "falta 1 número" notice shown under the card. */
export interface PendingNotice {
  id: string;
  label: string;
  missingNumber: number;
}
