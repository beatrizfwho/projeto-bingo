"use client";

import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  Check,
  Palette,
  Pencil,
  RotateCcw,
  Sparkles,
  Undo2,
} from "lucide-react";
import { useBingoGame } from "@/hooks/useBingoGame";
import { useWakeLock } from "@/hooks/useWakeLock";
import { useMarkerColor } from "@/hooks/useMarkerColor";
import { MARKER_COLORS } from "@/features/game/markerColor";
import { takeUndoTip } from "@/features/game/undoTip";
import {
  evaluateCardState,
  formatBingoCall,
  getPendingNotices,
} from "@/features/game/game.utils";
import { BingoCardBoard } from "./BingoCard";
import { Confetti } from "./Confetti";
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
    restoreMarks,
  } = useBingoGame(cardId);

  useWakeLock(Boolean(card));
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);
  const [colorPickerOpen, setColorPickerOpen] = useState(false);
  // Marcações de antes do "Limpar tudo", enquanto ainda dá para desfazer.
  const [clearedMarks, setClearedMarks] = useState<number[] | null>(null);
  const [showClearedToast, setShowClearedToast] = useState(false);
  const dismissClearedToast = useCallback(() => setShowClearedToast(false), []);
  const [markerColor, setMarkerColor] = useMarkerColor();
  const [showUndoTip, setShowUndoTip] = useState(false);
  const [confetti, setConfetti] = useState<{ key: number; pieces: number } | null>(
    null
  );

  // Som da cartela cheia, carregado antes para tocar sem atraso no toque.
  const bingoAudioRef = useRef<HTMLAudioElement | null>(null);
  useEffect(() => {
    const audio = new Audio("/audio-bingo.mp3");
    audio.preload = "auto";
    bingoAudioRef.current = audio;
    return () => {
      audio.pause();
      bingoAudioRef.current = null;
    };
  }, []);

  const playBingoSound = () => {
    const audio = bingoAudioRef.current;
    if (!audio) return;
    audio.currentTime = 0;
    // Pode falhar se o navegador bloquear o áudio; a festa segue sem som.
    audio.play().catch(() => {});
  };

  useEffect(() => {
    if (!showUndoTip) return;
    const timeout = window.setTimeout(() => setShowUndoTip(false), 8000);
    return () => window.clearTimeout(timeout);
  }, [showUndoTip]);

  const handleMark = (num: number) => {
    const { ok, wasMarked, before, after } = toggleNumber(num);
    if (!ok || !before || !after) return;
    // Uma nova jogada encerra a chance de desfazer a limpeza.
    setClearedMarks(null);
    setShowClearedToast(false);
    if (!wasMarked) {
      // Desmarcou: nada a comemorar nem a ensinar.
      setShowUndoTip(false);
      return;
    }
    // Compara antes e depois deste toque (e não a tela), para comemorar certo
    // mesmo com toques seguidos.
    const prevEval = evaluateCardState(before);
    const nextEval = evaluateCardState(after);
    const completesCard = !prevEval.isFullCard && nextEval.isFullCard;
    const closedBefore = new Set(prevEval.completedLines.map((l) => l.pattern.id));
    const completesCombination = nextEval.completedLines.some(
      (l) => !closedBefore.has(l.pattern.id)
    );
    if (completesCard || completesCombination) {
      setConfetti((prev) => ({
        key: (prev?.key ?? 0) + 1,
        pieces: completesCard ? 180 : 70,
      }));
    }
    if (completesCard) {
      playBingoSound();
      setShowUndoTip(false);
    } else if (takeUndoTip()) {
      setShowUndoTip(true);
    }
  };

  const handleUndoClear = () => {
    if (clearedMarks && restoreMarks(clearedMarks)) {
      setClearedMarks(null);
      setShowClearedToast(false);
    }
  };

  const handleUndo = () => {
    setShowUndoTip(false);
    if (clearedMarks && card?.markedNumbers.length === 0) {
      handleUndoClear();
      return;
    }
    undoLast();
  };

  const handleConfirmClear = () => {
    const { ok, previous } = clearMarks();
    setConfirmClearOpen(false);
    setShowUndoTip(false);
    if (ok && previous.length > 0) {
      setClearedMarks(previous);
      setShowClearedToast(true);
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
  const clearedToast: ToastMessage | null =
    showClearedToast && clearedMarks
      ? {
          id: "cleared",
          text: "Cartela limpa.",
          actionLabel: "Desfazer",
          onAction: handleUndoClear,
          durationMs: 8000,
        }
      : null;
  const canUndo = card.markedNumbers.length > 0 || clearedMarks !== null;
  const completed = evaluation.completedLines;
  const completedMessage =
    completed.length === 1
      ? completed[0].pattern.kind === "corners"
        ? "Quatro cantos fechados!"
        : `${completed[0].pattern.label} fechada!`
      : `${completed.length} combinações fechadas!`;
  const pendingNotices = getPendingNotices(evaluation);

  return (
    <div className="mx-auto flex min-h-[calc(100dvh-2.5rem)] w-full max-w-lg flex-col gap-3">
      <ScreenBar
        title={card.name}
        backLabel="Voltar para a tela inicial"
        action={
          <>
            <button
              type="button"
              onClick={() => setColorPickerOpen(true)}
              aria-label={`Cor do marcador: ${markerColor.label}`}
              className={screenBarButton}
            >
              <Palette className="h-5 w-5" aria-hidden="true" />
            </button>
            <Link
              href={`/cartela/nova?editar=${card.id}`}
              aria-label={`Editar ${card.name}`}
              className={screenBarButton}
            >
              <Pencil className="h-5 w-5" aria-hidden="true" />
            </Link>
          </>
        }
      />

      {/* Recado da partida. Ocupa o mesmo espaço flexível que os avisos de
          baixo, para a cartela ficar no centro e não pular. */}
      <div
        aria-live="polite"
        className="flex min-h-16 flex-1 basis-0 items-end justify-center text-center font-display text-xl leading-none"
      >
        {evaluation.isFullCard ? (
          <p className="cut inked animate-celebrate w-full bg-riso-green px-4 py-3 text-3xl text-paper-card">
            Bingo! Cartela cheia!
          </p>
        ) : showUndoTip ? (
          <p className="cut inked animate-celebrate w-full bg-riso-blue px-4 py-4 text-paper-card">
            Errou? Toque no número de novo
          </p>
        ) : completed.length > 0 ? (
          <p className="cut inked animate-celebrate w-full bg-riso-green px-4 py-4 text-paper-card">
            {completedMessage}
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

      {/* Um aviso para cada combinação que está a 1 número de fechar */}
      <div
        aria-live="polite"
        aria-label="Combinações a um número de fechar"
        className="min-h-16 flex-1 basis-0 overflow-y-auto"
      >
        {pendingNotices.length > 0 && (
          <ul className="grid grid-cols-2 gap-2 p-0.5">
            {pendingNotices.map((notice) => (
              <li
                key={notice.id}
                className={`cut inked animate-celebrate flex flex-col px-3 py-1.5 ${
                  notice.id === "full-card"
                    ? "col-span-2 bg-riso-red text-paper-card"
                    : "bg-riso-yellow text-ink"
                }`}
              >
                <span className="font-sans text-xs font-semibold uppercase tracking-wide">
                  {notice.label}
                </span>
                <span className="font-sans text-lg font-bold leading-tight">
                  Falta o {formatBingoCall(notice.missingNumber)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Quick match actions */}
      <div className="grid grid-cols-2 gap-2.5">
        <Button
          variant="secondary"
          size="md"
          onClick={handleUndo}
          disabled={!canUndo}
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

      {/* Escolha da cor do carimbo */}
      <Modal
        open={colorPickerOpen}
        onClose={() => setColorPickerOpen(false)}
        title="Cor do marcador"
        description="Vale para todas as cartelas deste aparelho."
      >
        <div role="radiogroup" aria-label="Cor do marcador" className="grid grid-cols-3 gap-2.5">
          {MARKER_COLORS.map((color) => {
            const selected = color.id === markerColor.id;
            return (
              <button
                key={color.id}
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={() => {
                  setMarkerColor(color.id);
                  setColorPickerOpen(false);
                }}
                className={`relative flex flex-col items-center gap-1 rounded-xl border-2 bg-paper-card px-2 py-2.5 font-sans text-sm font-semibold text-ink cursor-pointer ${
                  selected ? "border-ink" : "border-ink/20 hover:border-ink/50"
                }`}
              >
                <span
                  aria-hidden="true"
                  className="carimbo block h-12 w-12"
                  style={
                    {
                      "--marker-color": color.value,
                      "--cx": "20%",
                      "--cy": "0%",
                    } as CSSProperties
                  }
                />
                {color.label}
                {selected && (
                  <Check
                    className="absolute right-1.5 top-1.5 h-4 w-4 stroke-[3]"
                    aria-hidden="true"
                  />
                )}
              </button>
            );
          })}
        </div>
      </Modal>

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

      {errorToast ? (
        <Toast toast={errorToast} onDismiss={clearStorageError} />
      ) : (
        <Toast toast={clearedToast} onDismiss={dismissClearedToast} />
      )}

      {confetti && (
        <Confetti
          burstKey={confetti.key}
          pieces={confetti.pieces}
          onDone={() => setConfetti(null)}
        />
      )}
    </div>
  );
}
