"use client";

import type { CSSProperties } from "react";
import type { BingoGrid } from "@/features/cards/card.types";
import { useMarkerColor } from "@/hooks/useMarkerColor";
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
  /** Sem onMarkNumber, a cartela é só para conferir. */
  onMarkNumber?: (value: number) => void;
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
  onMarkNumber,
}: BingoCardBoardProps) {
  const markedSet = new Set(markedNumbers);
  const [markerColor] = useMarkerColor();

  return (
    <section
      aria-label="Cartela de bingo"
      // A largura também respeita a altura da tela, para caber sem rolagem
      className="print-sheet relative mx-auto w-full max-w-[min(32rem,calc((100dvh-20rem)/1.17))] p-3"
      style={{ "--marker-color": markerColor.value } as CSSProperties}
    >
      <div className="border-2 border-ink [container-type:inline-size]">
        {/* Cabeçalho B-I-N-G-O, cada letra com um pincel */}
        <div className="grid grid-cols-5">
          {BINGO_COLUMNS.map((col, idx) => (
            <div
              key={col.letter}
              className={`inked flex h-[16cqw] items-center justify-center text-[14cqw] leading-none ${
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
                  onMark={onMarkNumber}
                />
              );
            })
          )}
        </div>
      </div>
    </section>
  );
}
