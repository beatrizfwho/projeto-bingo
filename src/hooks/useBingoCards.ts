"use client";

import { useCallback, useEffect, useState } from "react";
import type {
  BingoCard,
  BingoGrid,
  StorageOperationResult,
} from "@/features/cards/card.types";
import {
  CARDS_CHANGED_EVENT,
  CARDS_STORAGE_KEY,
  clearMarkedNumbers,
  createCard,
  deleteCard,
  listCards,
  updateCard,
} from "@/features/cards/card.storage";

export function useBingoCards() {
  const [cards, setCards] = useState<BingoCard[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [storageError, setStorageError] = useState<string | null>(null);

  const refresh = useCallback(() => {
    const result = listCards();
    setCards(result.data ?? []);
    if (!result.ok && result.error) {
      setStorageError(result.error);
    }
    setIsLoading(false);
  }, []);

  useEffect(() => {
    const frameId = window.requestAnimationFrame(() => {
      refresh();
    });

    const handleStorage = (event: StorageEvent) => {
      if (event.key === null || event.key === CARDS_STORAGE_KEY) {
        refresh();
      }
    };

    const handleLocalChange = () => {
      refresh();
    };

    window.addEventListener("storage", handleStorage);
    window.addEventListener(CARDS_CHANGED_EVENT, handleLocalChange);

    return () => {
      window.cancelAnimationFrame(frameId);
      window.removeEventListener("storage", handleStorage);
      window.removeEventListener(CARDS_CHANGED_EVENT, handleLocalChange);
    };
  }, [refresh]);

  const handleCreateCard = useCallback(
    (input: { name: string; numbers: BingoGrid }): StorageOperationResult<BingoCard> => {
      const result = createCard(input);
      if (!result.ok && result.error) {
        setStorageError(result.error);
      }
      return result;
    },
    []
  );

  const handleUpdateCard = useCallback(
    (
      id: string,
      input: { name: string; numbers: BingoGrid }
    ): StorageOperationResult<BingoCard> => {
      const result = updateCard(id, input);
      if (!result.ok && result.error) {
        setStorageError(result.error);
      }
      return result;
    },
    []
  );

  const handleDeleteCard = useCallback((id: string): StorageOperationResult => {
    const result = deleteCard(id);
    if (!result.ok && result.error) {
      setStorageError(result.error);
    }
    return result;
  }, []);

  const handleClearMarks = useCallback(
    (id: string): StorageOperationResult<BingoCard> => {
      const result = clearMarkedNumbers(id);
      if (!result.ok && result.error) {
        setStorageError(result.error);
      }
      return result;
    },
    []
  );

  const clearStorageError = useCallback(() => {
    setStorageError(null);
  }, []);

  return {
    cards,
    isLoading,
    storageError,
    clearStorageError,
    refresh,
    createCard: handleCreateCard,
    updateCard: handleUpdateCard,
    deleteCard: handleDeleteCard,
    clearMarks: handleClearMarks,
  };
}
