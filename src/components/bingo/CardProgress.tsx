import { Sun } from "lucide-react";
import type { CardProgress as CardProgressData } from "@/features/cards/card.types";
import { formatBingoCall } from "@/features/game/game.utils";

export interface CardProgressProps {
  progress: CardProgressData;
  lastMarked: number | null;
  completedLinesCount: number;
  wakeLockActive: boolean;
}

export function CardProgress({
  progress,
  lastMarked,
  completedLinesCount,
  wakeLockActive,
}: CardProgressProps) {
  return (
    <section
      aria-label="Resumo da partida"
      className="print-sheet mx-auto w-full max-w-lg rounded-2xl p-4 sm:p-5 space-y-3.5"
    >
      <div className="grid grid-cols-3 gap-2">
        <div className="p-1 text-center">
          <p className="font-mono text-sm font-bold text-ink-soft">
            Carimbados
          </p>
          <p className="mt-0.5 font-display text-3xl leading-none text-ink">
            {progress.markedCount}
            <span className="font-mono text-xs font-bold text-ink-soft">
              /{progress.totalCount}
            </span>
          </p>
        </div>

        <div className="p-1 text-center">
          <p className="font-mono text-sm font-bold text-ink-soft">
            Último
          </p>
          <p className="mt-0.5 inline-flex items-center justify-center font-display text-3xl leading-none text-riso-red">
            {lastMarked !== null ? (
              formatBingoCall(lastMarked)
            ) : (
              <span className="font-sans text-ink-muted">—</span>
            )}
          </p>
        </div>

        <div className="p-1 text-center">
          <p className="font-mono text-sm font-bold text-ink-soft">
            Linhas
          </p>
          <p className="mt-0.5 inline-flex items-center justify-center gap-1 font-display text-3xl leading-none text-riso-blue">
            {completedLinesCount}
          </p>
        </div>
      </div>

      {/* Progress Bar */}
      <div>
        <div className="flex items-center justify-between font-mono text-xs font-bold text-ink-soft">
          <span className="inline-flex items-center gap-1">
            Progresso
          </span>
          <span className="text-ink">{progress.percentage}%</span>
        </div>
        <div
          className="mt-1.5 h-3.5 w-full overflow-hidden rounded-md bg-ink/15"
          role="progressbar"
          aria-valuenow={progress.percentage}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Progresso da cartela"
        >
          <div
            className={`h-full transition-all duration-300 ${
              progress.percentage === 100 ? "bg-riso-green" : "bg-riso-red"
            }`}
            style={{ width: `${progress.percentage}%` }}
          />
        </div>
      </div>

      {wakeLockActive && (
        <p className="inline-flex items-center gap-1.5 font-mono text-xs font-bold text-ink-soft">
          <Sun className="h-3.5 w-3.5 text-riso-blue" aria-hidden="true" />
          Tela mantida acesa durante a partida
        </p>
      )}
    </section>
  );
}
