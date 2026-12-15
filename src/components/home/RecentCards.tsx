"use client";

import Link from "next/link";
import {
  Calendar,
  Grid2x2,
  Pencil,
  Play,
  Plus,
  Trash2,
  Trophy,
} from "lucide-react";
import type { BingoCard } from "@/features/cards/card.types";
import { calculateCardProgress } from "@/features/cards/card.utils";
import { EmptyState } from "@/components/ui/EmptyState";
import { formatShortDate } from "@/lib/utils";

export interface RecentCardsProps {
  cards: BingoCard[];
  isLoading: boolean;
  onRequestDelete: (card: BingoCard) => void;
}

export function RecentCards({
  cards,
  isLoading,
  onRequestDelete,
}: RecentCardsProps) {
  if (isLoading) {
    return (
      <section aria-label="Carregando cartelas" className="space-y-3">
        <div className="h-6 w-44 animate-pulse rounded bg-ink/10" />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[1, 2].map((item) => (
            <div
              key={item}
              className="print-sheet rounded-2xl p-5 space-y-4"
            >
              <div className="flex items-center justify-between">
                <div className="h-5 w-32 animate-pulse rounded bg-ink/10" />
                <div className="h-5 w-16 animate-pulse rounded bg-ink/10" />
              </div>
              <div className="h-3 w-full animate-pulse rounded bg-ink/10" />
              <div className="flex gap-2">
                <div className="h-11 flex-1 animate-pulse rounded-xl bg-ink/10" />
                <div className="h-11 w-11 animate-pulse rounded-xl bg-ink/10" />
                <div className="h-11 w-11 animate-pulse rounded-xl bg-ink/10" />
              </div>
            </div>
          ))}
        </div>
      </section>
    );
  }

  if (cards.length === 0) {
    return (
      <section aria-label="Cartelas recentes">
        <EmptyState
          icon={<Grid2x2 className="h-8 w-8" aria-hidden="true" />}
          title="Nenhuma cartela na mesa ainda"
          description="Tire uma foto da sua cartela física ou preencha manualmente para começar a carimbar os números sorteados."
          action={
            <Link
              href="/cartela/nova"
              className="inline-flex min-h-12 w-full sm:w-auto items-center justify-center gap-2 rounded-xl border-2 border-ink bg-riso-blue px-6 text-base font-bold text-paper-card shadow-[3px_3px_0_#1a1816] hover:bg-riso-blue-dark transition-all active:translate-x-[2px] active:translate-y-[2px] active:shadow-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-riso-blue focus-visible:ring-offset-2"
            >
              <Plus className="h-5 w-5" aria-hidden="true" />
              Criar primeira cartela
            </Link>
          }
        />
      </section>
    );
  }

  return (
    <section aria-labelledby="recent-cards-heading" className="space-y-3.5">
      <div className="flex items-center justify-between border-b-2 border-ink pb-2">
        <h2
          id="recent-cards-heading"
          className="font-display text-lg sm:text-xl uppercase tracking-tight text-ink"
        >
          Cartelas recentes
        </h2>
        <span className="font-mono text-xs font-bold uppercase text-ink-soft">
          Por uso
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {cards.map((card, index) => {
          const progress = calculateCardProgress(card);
          const isComplete = progress.markedCount === progress.totalCount;
          const serial = `Nº ${String(index + 1).padStart(3, "0")}`;

          return (
            <article
              key={card.id}
              className="print-sheet flex flex-col justify-between rounded-2xl p-5 transition-transform hover:-translate-y-0.5"
            >
              <div>
                <div className="flex items-start justify-between gap-2 border-b-2 border-dashed border-ink/20 pb-3">
                  <div className="min-w-0">
                    <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-ink-soft">
                      {serial}
                    </span>
                    <h3 className="truncate font-display text-lg text-ink leading-snug">
                      {card.name}
                    </h3>
                    <p className="mt-0.5 inline-flex items-center gap-1 font-mono text-[11px] font-bold text-ink-soft">
                      <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{formatShortDate(card.createdAt)}</span>
                    </p>
                  </div>

                  {isComplete ? (
                    <span className="inline-flex shrink-0 -rotate-2 items-center gap-1 rounded-md border-2 border-ink bg-riso-green px-2.5 py-1 font-mono text-xs font-bold text-ink shadow-[2px_2px_0_#1a1816]">
                      <Trophy className="h-3.5 w-3.5" aria-hidden="true" />
                      BINGO!
                    </span>
                  ) : (
                    <span className="inline-flex shrink-0 items-center rounded-md border-2 border-ink bg-paper-aged px-2.5 py-1 font-mono text-xs font-bold text-ink">
                      {progress.percentage}%
                    </span>
                  )}
                </div>

                <div className="mt-3.5">
                  <div className="flex items-center justify-between font-mono text-xs font-bold text-ink-soft">
                    <span>CARIMBADOS</span>
                    <span className="text-ink">
                      {progress.markedCount}/{progress.totalCount}
                    </span>
                  </div>
                  <div
                    className="mt-1.5 h-3 w-full overflow-hidden rounded-md border-2 border-ink bg-paper"
                    role="progressbar"
                    aria-valuenow={progress.percentage}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-label={`Progresso de ${card.name}`}
                  >
                    <div
                      className={`h-full transition-all duration-300 ${
                        isComplete ? "bg-riso-green" : "bg-riso-red"
                      }`}
                      style={{ width: `${progress.percentage}%` }}
                    />
                  </div>
                </div>
              </div>

              <div className="mt-5 flex items-center gap-2">
                <Link
                  href={`/cartela/${card.id}`}
                  className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl border-2 border-ink bg-riso-blue px-4 text-sm font-bold text-paper-card shadow-[2px_2px_0_#1a1816] transition-all hover:bg-riso-blue-dark active:translate-x-[1px] active:translate-y-[1px] active:shadow-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-riso-blue focus-visible:ring-offset-2"
                >
                  <Play className="h-4 w-4" aria-hidden="true" />
                  Abrir cartela
                </Link>

                <Link
                  href={`/cartela/nova?editar=${card.id}`}
                  aria-label={`Editar ${card.name}`}
                  className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border-2 border-ink bg-paper text-ink transition-colors hover:bg-riso-yellow focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-riso-blue"
                >
                  <Pencil className="h-4 w-4" aria-hidden="true" />
                </Link>

                <button
                  type="button"
                  onClick={() => onRequestDelete(card)}
                  aria-label={`Excluir ${card.name}`}
                  className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border-2 border-ink bg-riso-pink/70 text-ink transition-colors hover:bg-riso-red hover:text-paper-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-riso-blue cursor-pointer"
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
