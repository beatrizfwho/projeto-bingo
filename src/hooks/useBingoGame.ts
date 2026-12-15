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
import { calculateCardProgress } from "@/features/cards/card.utils";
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

  const toggleNumber = useCallback(
    (num: number): { wasMarked: boolean; ok: boolean } => {
      if (!card) return { wasMarked: false, ok: false };
      const { nextMarked, wasMarked } = toggleMarkedNumber(
        card.markedNumbers,
        num
      );
      if (wasMarked) {
        triggerHapticFeedback();
      }
      const res = updateMarkedNumbers(card.id, nextMarked);
      if (res.ok && res.data) {
        setCard(res.data);
        return { wasMarked, ok: true };
      }
      if (res.error) setStorageError(res.error);
      return { wasMarked, ok: false };
    },
    [card]
  );

  const undoLast = useCallback((): { removed: number | null; ok: boolean } => {
    if (!card) return { removed: null, ok: false };
    const { nextMarked, removed } = undoLastMarkedNumber(card.markedNumbers);
    if (removed === null) return { removed: null, ok: false };

    const res = updateMarkedNumbers(card.id, nextMarked);
    if (res.ok && res.data) {
      setCard(res.data);
      return { removed, ok: true };
    }
    if (res.error) setStorageError(res.error);
    return { removed: null, ok: false };
  }, [card]);

  const clearMarks = useCallback((): boolean => {
    if (!card) return false;
    const res = clearMarkedNumbers(card.id);
    if (res.ok && res.data) {
      setCard(res.data);
      return true;
    }
    if (res.error) setStorageError(res.error);
    return false;
  }, [card]);

  const progress = useMemo(
    () =>
      card
        ? calculateCardProgress(card)
        : { markedCount: 0, totalCount: 24, percentage: 0 },
    [card]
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
    progress,
    evaluation,
    lastMarked,
    toggleNumber,
    undoLast,
    clearMarks,
  };
}
