"use client";

import { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  BellRing,
  Pencil,
  RotateCcw,
  Sparkles,
  Trophy,
  Undo2,
} from "lucide-react";
import { useBingoGame } from "@/hooks/useBingoGame";
import { useWakeLock } from "@/hooks/useWakeLock";
import { formatBingoCall } from "@/features/game/game.utils";
import { BingoCardBoard } from "./BingoCard";
import { CardProgress } from "./CardProgress";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { EmptyState } from "@/components/ui/EmptyState";
import { Toast, type ToastMessage } from "@/components/ui/Toast";

export function BingoGameScreen() {
  const params = useParams<{ id: string }>();
  const cardId = typeof params?.id === "string" ? params.id : "";

  const {
    card,
    isLoading,
    storageError,
    clearStorageError,
    progress,
    evaluation,
    lastMarked,
    toggleNumber,
    undoLast,
    clearMarks,
  } = useBingoGame(cardId);

  const { isActive: wakeLockActive } = useWakeLock(Boolean(card));
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const handleToggle = (num: number) => {
    const { wasMarked, ok } = toggleNumber(num);
    if (!ok) return;

    if (wasMarked) {
      setToast({
        id: `mark-${num}-${Date.now()}`,
        text: `${formatBingoCall(num)} carimbado`,
        tone: "default",
        actionLabel: "Desfazer",
        onAction: () => {
          undoLast();
        },
        durationMs: 3500,
      });
    } else {
      setToast({
        id: `unmark-${num}-${Date.now()}`,
        text: `${formatBingoCall(num)} desmarcado`,
        tone: "default",
        durationMs: 2500,
      });
    }
  };

  const handleUndo = () => {
    const { removed, ok } = undoLast();
    if (ok && removed !== null) {
      setToast({
        id: `undo-${removed}-${Date.now()}`,
        text: `Carimbo ${formatBingoCall(removed)} desfeito`,
        tone: "default",
        durationMs: 2500,
      });
    }
  };

  const handleConfirmClear = () => {
    const ok = clearMarks();
    setConfirmClearOpen(false);
    if (ok) {
      setToast({
        id: `clear-${Date.now()}`,
        text: "Todas as marcações foram limpas.",
        tone: "default",
        durationMs: 3000,
      });
    }
  };

  if (isLoading) {
    return (
      <div className="mx-auto w-full max-w-lg space-y-4">
        <div className="flex items-center gap-3">
          <div className="h-11 w-11 animate-pulse rounded-xl bg-ink/10" />
          <div className="h-7 w-40 animate-pulse rounded bg-ink/10" />
        </div>
        <div className="print-sheet aspect-square w-full animate-pulse rounded-2xl" />
        <div className="print-sheet h-32 w-full animate-pulse rounded-2xl" />
      </div>
    );
  }

  if (!card || !evaluation) {
    return (
      <div className="mx-auto w-full max-w-lg py-6">
        <EmptyState
          icon={<Sparkles className="h-8 w-8" aria-hidden="true" />}
          title="Cartela não encontrada"
          description="Não encontramos esta cartela salva neste navegador. Ela pode ter sido excluída ou o link está incorreto."
          action={
            <Link
              href="/"
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border-2 border-ink bg-riso-blue px-6 text-base font-bold text-paper-card shadow-[3px_3px_0_#1a1816] hover:bg-riso-blue-dark"
            >
              <ArrowLeft className="h-5 w-5" aria-hidden="true" />
              Voltar para o início
            </Link>
          }
        />
      </div>
    );
  }

  const activeToast: ToastMessage | null =
    toast ??
    (storageError
      ? {
          id: "storage-err",
          text: storageError,
          tone: "error",
          durationMs: 6000,
        }
      : null);

  return (
    <div className="mx-auto w-full max-w-lg space-y-4">
      {/* Header bar */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <Link
            href="/"
            aria-label="Voltar para a tela inicial"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border-2 border-ink bg-paper-card text-ink shadow-[2px_2px_0_#1a1816] hover:bg-riso-yellow focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-riso-blue"
          >
            <ArrowLeft className="h-5 w-5" aria-hidden="true" />
          </Link>
          <div className="min-w-0">
            <h1 className="truncate font-display text-xl sm:text-2xl uppercase tracking-tight text-ink leading-tight">
              {card.name}
            </h1>
            <p className="font-mono text-[11px] font-bold uppercase text-ink-soft">
              Toque nos números para carimbar
            </p>
          </div>
        </div>

        <Link
          href={`/cartela/nova?editar=${card.id}`}
          aria-label={`Editar ${card.name}`}
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border-2 border-ink bg-paper-card text-ink shadow-[2px_2px_0_#1a1816] hover:bg-riso-yellow focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-riso-blue"
        >
          <Pencil className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>

      {/* Non-blocking celebration / one-away banner */}
      <div aria-live="polite" className="space-y-2">
        {evaluation.isFullCard && (
          <div className="animate-celebrate flex items-center gap-3 rounded-2xl border-2 border-ink bg-riso-green p-4 text-ink shadow-[4px_4px_0_#1a1816]">
            <div className="flex h-11 w-11 shrink-0 -rotate-3 items-center justify-center rounded-xl border-2 border-ink bg-riso-yellow text-ink">
              <Trophy className="h-6 w-6" aria-hidden="true" />
            </div>
            <div>
              <p className="font-display text-lg uppercase leading-tight">
                BINGO! Cartela completa!
              </p>
              <p className="text-xs sm:text-sm font-medium">
                Todos os 24 números foram carimbados. Você ainda pode revisar ou
                limpar quando quiser.
              </p>
            </div>
          </div>
        )}

        {!evaluation.isFullCard && evaluation.oneAwayMessage && (
          <div className="animate-celebrate flex items-center gap-2.5 rounded-xl border-2 border-ink bg-riso-yellow px-4 py-3 text-ink shadow-[3px_3px_0_#1a1816]">
            <BellRing className="h-5 w-5 shrink-0" aria-hidden="true" />
            <p className="font-display text-sm uppercase tracking-tight">
              {evaluation.oneAwayMessage}
            </p>
          </div>
        )}
      </div>

      {/* Main 5x5 printed Bingo Card */}
      <BingoCardBoard
        numbers={card.numbers}
        markedNumbers={card.markedNumbers}
        completedCellKeys={evaluation.completedCellKeys}
        lastMarked={lastMarked}
        onToggleNumber={handleToggle}
      />

      {/* Quick match actions */}
      <div className="grid grid-cols-2 gap-2.5">
        <Button
          variant="secondary"
          size="md"
          onClick={handleUndo}
          disabled={card.markedNumbers.length === 0}
        >
          <Undo2 className="h-4 w-4" aria-hidden="true" />
          Desfazer
        </Button>

        <Button
          variant="coral"
          size="md"
          onClick={() => setConfirmClearOpen(true)}
          disabled={card.markedNumbers.length === 0}
        >
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
          Limpar tudo
        </Button>
      </div>

      {/* Progress & stats */}
      <CardProgress
        progress={progress}
        lastMarked={lastMarked}
        completedLinesCount={evaluation.completedLines.length}
        wakeLockActive={wakeLockActive}
      />

      {/* Confirm clear modal */}
      <Modal
        open={confirmClearOpen}
        onClose={() => setConfirmClearOpen(false)}
        title="Limpar marcações?"
        description="Todos os números carimbados desta cartela serão apagados para iniciar uma nova partida."
        footer={
          <>
            <Button
              variant="secondary"
              onClick={() => setConfirmClearOpen(false)}
              fullWidth
              className="sm:w-auto"
            >
              Cancelar
            </Button>
            <Button
              variant="coral"
              onClick={handleConfirmClear}
              fullWidth
              className="sm:w-auto"
            >
              Limpar marcações
            </Button>
          </>
        }
      />

      <Toast
        toast={activeToast}
        onDismiss={() => {
          setToast(null);
          if (storageError) clearStorageError();
        }}
      />
    </div>
  );
}
