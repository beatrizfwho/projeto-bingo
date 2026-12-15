"use client";

import { Check, Star } from "lucide-react";
import type { BingoColumnLetter } from "@/features/cards/card.types";
import { cn } from "@/lib/utils";

export interface BingoCellProps {
  value: number | null;
  columnLetter: BingoColumnLetter;
  isFree: boolean;
  isMarked: boolean;
  isInCompletedLine: boolean;
  isLastMarked: boolean;
  onToggle?: (value: number) => void;
}

export function BingoCell({
  value,
  columnLetter,
  isFree,
  isMarked,
  isInCompletedLine,
  isLastMarked,
  onToggle,
}: BingoCellProps) {
  if (isFree || value === null) {
    return (
      <div
        role="img"
        aria-label="Casa livre, sempre marcada"
        className={cn(
          "relative flex aspect-square items-center justify-center p-1 select-none",
          isInCompletedLine ? "bg-riso-yellow" : "bg-riso-yellow/80"
        )}
      >
        <div className="flex h-full w-full -rotate-3 flex-col items-center justify-center rounded-md border-2 border-dashed border-ink bg-riso-yellow/90 px-0.5 text-ink">
          <Star className="h-3.5 w-3.5 sm:h-4 sm:w-4 fill-ink" aria-hidden="true" />
          <span className="mt-0.5 font-mono text-[9px] sm:text-[11px] font-bold tracking-wider uppercase leading-none">
            LIVRE
          </span>
        </div>
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={() => onToggle?.(value)}
      aria-pressed={isMarked}
      aria-label={`${columnLetter} ${value}, ${isMarked ? "marcado" : "não marcado"}`}
      className={cn(
        "relative flex aspect-square min-h-11 w-full items-center justify-center transition-colors duration-100 cursor-pointer select-none overflow-hidden",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-riso-blue",
        isInCompletedLine
          ? "bg-riso-yellow/75"
          : "bg-paper-card hover:bg-paper-aged/80"
      )}
    >
      {/* Carimbo vermelho (dauber ink blotch) quando marcado */}
      {isMarked && (
        <span
          aria-hidden="true"
          className={cn(
            "animate-stamp pointer-events-none absolute inset-[10%] rounded-full border-2",
            isInCompletedLine
              ? "bg-riso-red border-ink shadow-[1px_1px_0_#1a1816]"
              : "bg-riso-red/92 border-riso-red-dark"
          )}
        />
      )}

      {/* Aro de marcador azul caneta para destacar o último número marcado */}
      {isLastMarked && isMarked && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-[4%] rounded-full border-2 border-dashed border-riso-blue -rotate-6"
        />
      )}

      {/* Número impresso em tipografia de cartaz */}
      <span
        className={cn(
          "relative z-10 font-display text-xl sm:text-3xl leading-none tracking-tight transition-transform",
          isMarked ? "text-paper-card scale-95" : "text-ink"
        )}
      >
        {value}
      </span>

      {/* Indicador não cromático de acessibilidade (check no canto) */}
      {isMarked && (
        <span
          aria-hidden="true"
          className="absolute top-0.5 right-0.5 sm:top-1 sm:right-1 z-20 flex h-4 w-4 items-center justify-center rounded-full border border-ink bg-paper-card text-ink"
        >
          <Check className="h-2.5 w-2.5 stroke-[3.2]" />
        </span>
      )}
    </button>
  );
}
