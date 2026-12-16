"use client";

import type { CSSProperties } from "react";
import type { BingoColumnLetter } from "@/features/cards/card.types";
import { FreeMascot } from "@/components/bingo/FreeMascot";
import { cn } from "@/lib/utils";

export interface BingoCellProps {
  value: number | null;
  row: number;
  col: number;
  columnLetter: BingoColumnLetter;
  isFree: boolean;
  isMarked: boolean;
  isInCompletedLine: boolean;
  isLastMarked: boolean;
  /** Sem onMark, a casa é só leitura. */
  onMark?: (value: number) => void;
}

/** Tinta dos carimbos que fazem parte de uma combinação fechada. */
const COMPLETED_MARKER_COLOR = "#2fa85c";

/** Carimbos mais cheios do sprite 6 x 3: os muito falhados somem atrás do número. */
const STAMPS = [1, 3, 4, 6, 8, 10, 13, 16, 17];

/** Sorteia o pincel pelo número: espalha as fontes sem trocar a cada toque na tela. */
function usesThinBrush(value: number): boolean {
  return (value * value * 3 + value * 3) % 13 < 6.5;
}

/** Cada número recebe sempre o mesmo carimbo, com giro e desvio de mão próprios. */
function stampStyle(value: number): CSSProperties {
  const stamp = STAMPS[(value * 7) % STAMPS.length];
  return {
    "--cx": `${(stamp % 6) * 20}%`,
    "--cy": `${Math.floor(stamp / 6) * 50}%`,
    rotate: `${(value * 47) % 360}deg`,
    translate: `${((value * 13) % 9) - 4}% ${((value * 29) % 9) - 4}%`,
  } as CSSProperties;
}

export function BingoCell({
  value,
  row,
  col,
  columnLetter,
  isFree,
  isMarked,
  isInCompletedLine,
  isLastMarked,
  onMark,
}: BingoCellProps) {
  const lines = cn(
    "border-ink/55",
    col < 4 && "border-r-[1.5px]",
    row < 4 && "border-b-[1.5px]"
  );

  if (isFree || value === null) {
    return (
      <div
        role="img"
        aria-label="Casa livre, sempre marcada"
        className={cn(
          "inked flex aspect-square items-center justify-center select-none",
          lines
        )}
      >
        <FreeMascot className="h-[92%] w-[92%]" />
      </div>
    );
  }

  const cellClass = cn(
    "relative isolate flex aspect-square w-full items-center justify-center select-none",
    lines
  );

  const content = (
    <>
      {isMarked && (
        <span
          aria-hidden="true"
          style={{
            ...stampStyle(value),
            // Combinação fechada: carimbo verde, qualquer que seja a cor escolhida
            ...(isInCompletedLine
              ? ({ "--marker-color": COMPLETED_MARKER_COLOR } as CSSProperties)
              : {}),
          }}
          className="carimbo animate-stamp pointer-events-none absolute -inset-[2%]"
        />
      )}

      {/* Círculo de caneta no último número cantado */}
      {isLastMarked && isMarked && (
        <svg
          aria-hidden="true"
          viewBox="0 0 100 100"
          className="pointer-events-none absolute -inset-[9%] z-10 h-[118%] w-[118%] fill-none stroke-riso-blue stroke-[5] [stroke-linecap:round]"
        >
          <path d="M62 7C35 1 8 20 6 49c-2 28 20 46 46 45 27-1 44-21 42-47C92 22 72 6 46 9" />
        </svg>
      )}

      <span
        className={cn(
          "relative leading-none text-ink",
          usesThinBrush(value)
            ? "font-script text-[11.2cqw]"
            : "font-display text-[12.4cqw]"
        )}
      >
        {value}
      </span>
    </>
  );

  if (!onMark) return <div className={cellClass}>{content}</div>;

  return (
    <button
      type="button"
      // Toque marca; tocar de novo numa casa carimbada desmarca
      onClick={() => onMark(value)}
      aria-pressed={isMarked}
      aria-label={`${columnLetter} ${value}, ${isMarked ? "marcado" : "não marcado"}`}
      className={cn(
        cellClass,
        "focus-visible:z-20 focus-visible:outline-3 focus-visible:outline-riso-blue",
        "cursor-pointer",
        !isMarked && "hover:bg-riso-yellow/25"
      )}
    >
      {content}
    </button>
  );
}
