"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  Pencil,
  RotateCcw,
  Sparkles,
  Undo2,
} from "lucide-react";
import { useBingoGame } from "@/hooks/useBingoGame";
import { useWakeLock } from "@/hooks/useWakeLock";
import { takeUndoTip } from "@/features/game/undoTip";
import { BingoCardBoard } from "./BingoCard";
import { ScreenBar, screenBarButton } from "@/components/layout/ScreenBar";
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
    evaluation,
    lastMarked,
    toggleNumber,
    undoLast,
    clearMarks,
  } = useBingoGame(cardId);

  useWakeLock(Boolean(card));
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);
  const [showUndoTip, setShowUndoTip] = useState(false);

  useEffect(() => {
    if (!showUndoTip) return;
    const timeout = window.setTimeout(() => setShowUndoTip(false), 8000);
    return () => window.clearTimeout(timeout);
  }, [showUndoTip]);

  const handleMark = (num: number) => {
    if (toggleNumber(num).ok && takeUndoTip()) setShowUndoTip(true);
  };

  const handleUndo = () => {
    undoLast();
    setShowUndoTip(false);
  };

  const handleConfirmClear = () => {
    clearMarks();
    setConfirmClearOpen(false);
    setShowUndoTip(false);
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
              className="inline-flex min-h-12 items-center justify-center gap-2 inked cut bg-riso-blue px-6 font-display text-xl text-paper-card hover:bg-riso-blue-dark"
            >
              <ArrowLeft className="h-5 w-5" aria-hidden="true" />
              Voltar para o início
            </Link>
          }
        />
      </div>
    );
  }

  const errorToast: ToastMessage | null = storageError
    ? { id: "storage-err", text: storageError, tone: "error", durationMs: 6000 }
    : null;
  const lineCount = evaluation.completedLines.length;

  return (
    <div className="mx-auto flex min-h-[calc(100dvh-2.5rem)] w-full max-w-lg flex-col gap-3">
      <ScreenBar
        title={card.name}
        backLabel="Voltar para a tela inicial"
        action={
          <Link
            href={`/cartela/nova?editar=${card.id}`}
            aria-label={`Editar ${card.name}`}
            className={screenBarButton}
          >
            <Pencil className="h-5 w-5" aria-hidden="true" />
          </Link>
        }
      />

      {/* Recado da partida: um lugar fixo só, para a cartela não pular */}
      <div
        aria-live="polite"
        className="my-auto flex h-16 shrink-0 items-center justify-center text-center font-display text-xl leading-none"
      >
        {evaluation.isFullCard ? (
          <p className="cut inked animate-celebrate w-full bg-riso-green px-4 py-3 text-3xl text-paper-card">
            Bingo! Cartela cheia!
          </p>
        ) : showUndoTip ? (
          <p className="cut inked animate-celebrate w-full bg-riso-blue px-4 py-4 text-paper-card">
            Errou? Toque em Desfazer
          </p>
        ) : evaluation.oneAwayMessage ? (
          <p className="cut inked animate-celebrate w-full bg-riso-yellow px-3 py-3 text-ink">
            {evaluation.oneAwayMessage}
          </p>
        ) : lineCount > 0 ? (
          <p className="cut inked animate-celebrate w-full bg-riso-green px-4 py-4 text-paper-card">
            {lineCount === 1 ? "Uma linha fechada!" : `${lineCount} linhas fechadas!`}
          </p>
        ) : (
          <p className="-rotate-3 font-script text-4xl text-riso-blue">Boa sorte!</p>
        )}
      </div>

      <BingoCardBoard
        numbers={card.numbers}
        markedNumbers={card.markedNumbers}
        completedCellKeys={evaluation.completedCellKeys}
        lastMarked={lastMarked}
        onMarkNumber={handleMark}
      />

      {/* Quick match actions */}
      <div className="mt-auto grid grid-cols-2 gap-2.5">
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

      <Toast toast={errorToast} onDismiss={clearStorageError} />
    </div>
  );
}
