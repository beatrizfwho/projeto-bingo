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
  "bg-riso-green text-ink",
  "bg-riso-sky text-ink",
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
      className="print-sheet relative mx-auto w-full max-w-lg rounded-2xl p-3 sm:p-4"
    >
      {/* Cabeçalho impresso estilo cartela de papel brasileira */}
      <div className="mb-2.5 flex items-center justify-between px-1">
        <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-ink-soft">
          CARTELA OFICIAL • 75 BOLAS
        </span>
        <span className="font-script text-xl font-bold leading-none text-riso-blue -rotate-2">
          Boa sorte!
        </span>
      </div>

      {/* Quadro principal com grade de tinta preta */}
      <div className="overflow-hidden rounded-xl border-2 border-ink bg-ink">
        {/* Cabeçalho B-I-N-G-O */}
        <div className="grid grid-cols-5 gap-[2px] bg-ink border-b-2 border-ink">
          {BINGO_COLUMNS.map((col, idx) => (
            <div
              key={col.letter}
              className={`flex h-11 sm:h-13 items-center justify-center font-display text-2xl sm:text-3xl tracking-tight ${COLUMN_HEADER_STYLES[idx]}`}
            >
              {col.letter}
            </div>
          ))}
        </div>

        {/* Grade 5x5 com divisórias finas de impressão */}
        <div className="grid grid-cols-5 gap-[2px] bg-ink">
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

      {/* Rodapé tipográfico de cartela */}
      <div className="mt-2 flex items-center justify-between px-1 font-mono text-[10px] font-bold uppercase tracking-wider text-ink-soft">
        <span>TOQUE PARA CARIMBAR</span>
        <span>LINHA • COLUNA • CARTELA CHEIA</span>
      </div>
    </section>
  );
}
