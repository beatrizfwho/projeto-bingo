"use client";

import type { BingoGrid } from "@/features/cards/card.types";
import {
  BINGO_COLUMNS,
  GRID_SIZE,
  cellKey,
  isFreeCell,
} from "@/features/cards/card.utils";
import { BingoCell } from "./BingoCell";

export interface BingoCardBoardProps {
  numbers: BingoGrid;
  markedNumbers: number[];
  completedCellKeys: Set<string>;
  lastMarked: number | null;
  onToggleNumber: (value: number) => void;
}

const COLUMN_HEADER_STYLES = [
  "bg-riso-blue text-paper-card",
  "bg-riso-red text-paper-card",
  "bg-riso-yellow text-ink",
  "bg-riso-green text-paper-card",
  "bg-ink text-paper-card",
] as const;

export function BingoCardBoard({
  numbers,
  markedNumbers,
  completedCellKeys,
  lastMarked,
  onToggleNumber,
}: BingoCardBoardProps) {
  const markedSet = new Set(markedNumbers);

  return (
    <section
      aria-label="Cartela de bingo"
      className="print-sheet relative mx-auto w-full max-w-lg p-3 pt-4 sm:p-5"
    >
      <p className="relative z-10 -mb-1 ml-auto w-fit -rotate-3 pr-2 font-script text-3xl leading-none text-riso-blue">
        Boa sorte!
      </p>

      <div className="border-2 border-ink">
        {/* Cabeçalho B-I-N-G-O, cada letra com um pincel */}
        <div className="grid grid-cols-5">
          {BINGO_COLUMNS.map((col, idx) => (
            <div
              key={col.letter}
              className={`inked flex h-16 items-center justify-center text-5xl leading-none sm:h-20 sm:text-6xl ${
                idx % 2 === 0 ? "font-display" : "font-script"
              } ${COLUMN_HEADER_STYLES[idx]}`}
            >
              {col.letter}
            </div>
          ))}
        </div>

        {/* Grade 5x5 com divisórias finas de impressão */}
        <div className="grid grid-cols-5 border-t-2 border-ink">
          {Array.from({ length: GRID_SIZE }, (_, row) =>
            Array.from({ length: GRID_SIZE }, (_, col) => {
              const key = cellKey(row, col);
              const free = isFreeCell(row, col);
              const value = numbers[row]?.[col] ?? null;
              const isMarked = !free && value !== null && markedSet.has(value);

              return (
                <BingoCell
                  key={key}
                  value={value}
                  row={row}
                  col={col}
                  columnLetter={BINGO_COLUMNS[col].letter}
                  isFree={free}
                  isMarked={isMarked}
                  isInCompletedLine={completedCellKeys.has(key)}
                  isLastMarked={value !== null && value === lastMarked}
                  onToggle={onToggleNumber}
                />
              );
            })
          )}
        </div>
      </div>
    </section>
  );
}
