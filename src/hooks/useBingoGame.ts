"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { BingoCard } from "@/features/cards/card.types";
import {
  CARDS_CHANGED_EVENT,
  CARDS_STORAGE_KEY,
  clearMarkedNumbers,
  getCardById,
  updateMarkedNumbers,
} from "@/features/cards/card.storage";
import {
  evaluateCardState,
  getLastMarkedNumber,
  toggleMarkedNumber,
  undoLastMarkedNumber,
} from "@/features/game/game.utils";

function triggerHapticFeedback(): void {
  try {
    if (
      typeof navigator !== "undefined" &&
      typeof navigator.vibrate === "function"
    ) {
      navigator.vibrate(14);
    }
  } catch {
    // Silent fallback (e.g., iOS Safari)
  }
}

export function useBingoGame(cardId: string) {
  const [card, setCard] = useState<BingoCard | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [storageError, setStorageError] = useState<string | null>(null);

  const loadCard = useCallback(() => {
    const found = getCardById(cardId);
    setCard(found);
    setIsLoading(false);
  }, [cardId]);

  useEffect(() => {
    const frameId = window.requestAnimationFrame(() => {
      loadCard();
    });

    const handleStorage = (event: StorageEvent) => {
      if (event.key === null || event.key === CARDS_STORAGE_KEY) {
        loadCard();
      }
    };

    const handleLocalChange = () => {
      loadCard();
    };

    window.addEventListener("storage", handleStorage);
    window.addEventListener(CARDS_CHANGED_EVENT, handleLocalChange);

    return () => {
      window.cancelAnimationFrame(frameId);
      window.removeEventListener("storage", handleStorage);
      window.removeEventListener(CARDS_CHANGED_EVENT, handleLocalChange);
    };
  }, [loadCard]);

  /**
   * Parte sempre do que está salvo, não do card da última renderização: toques
   * seguidos que chegam antes de a tela redesenhar não desfazem uns aos outros.
   */
  const readLatestCard = useCallback(
    (): BingoCard | null => (card ? (getCardById(card.id) ?? card) : null),
    [card]
  );

  const toggleNumber = useCallback(
    (
      num: number
    ): {
      wasMarked: boolean;
      ok: boolean;
      before: BingoCard | null;
      after: BingoCard | null;
    } => {
      const latest = readLatestCard();
      if (!latest) {
        return { wasMarked: false, ok: false, before: null, after: null };
      }
      const { nextMarked, wasMarked } = toggleMarkedNumber(
        latest.markedNumbers,
        num
      );
      if (wasMarked) {
        triggerHapticFeedback();
      }
      const res = updateMarkedNumbers(latest.id, nextMarked);
      if (res.ok && res.data) {
        setCard(res.data);
        return { wasMarked, ok: true, before: latest, after: res.data };
      }
      if (res.error) setStorageError(res.error);
      return { wasMarked, ok: false, before: latest, after: null };
    },
    [readLatestCard]
  );

  const undoLast = useCallback((): { removed: number | null; ok: boolean } => {
    const latest = readLatestCard();
    if (!latest) return { removed: null, ok: false };
    const { nextMarked, removed } = undoLastMarkedNumber(latest.markedNumbers);
    if (removed === null) return { removed: null, ok: false };

    const res = updateMarkedNumbers(latest.id, nextMarked);
    if (res.ok && res.data) {
      setCard(res.data);
      return { removed, ok: true };
    }
    if (res.error) setStorageError(res.error);
    return { removed: null, ok: false };
  }, [readLatestCard]);

  /** Limpa a cartela e devolve as marcações que havia, para poder desfazer. */
  const clearMarks = useCallback((): { ok: boolean; previous: number[] } => {
    const latest = readLatestCard();
    if (!latest) return { ok: false, previous: [] };
    const previous = [...latest.markedNumbers];
    const res = clearMarkedNumbers(latest.id);
    if (res.ok && res.data) {
      setCard(res.data);
      return { ok: true, previous };
    }
    if (res.error) setStorageError(res.error);
    return { ok: false, previous };
  }, [readLatestCard]);

  /**
   * Volta as marcações de antes da limpeza, na ordem original, mantendo
   * números marcados depois dela.
   */
  const restoreMarks = useCallback(
    (previous: number[]): boolean => {
      const latest = readLatestCard();
      if (!latest) return false;
      const restored = [
        ...previous,
        ...latest.markedNumbers.filter((n) => !previous.includes(n)),
      ];
      const res = updateMarkedNumbers(latest.id, restored);
      if (res.ok && res.data) {
        setCard(res.data);
        return true;
      }
      if (res.error) setStorageError(res.error);
      return false;
    },
    [readLatestCard]
  );

  const evaluation = useMemo(
    () => (card ? evaluateCardState(card) : null),
    [card]
  );

  const lastMarked = useMemo(
    () => (card ? getLastMarkedNumber(card.markedNumbers) : null),
    [card]
  );

  return {
    card,
    isLoading,
    storageError,
    clearStorageError: () => setStorageError(null),
    evaluation,
    lastMarked,
    toggleNumber,
    undoLast,
    clearMarks,
    restoreMarks,
  };
}
