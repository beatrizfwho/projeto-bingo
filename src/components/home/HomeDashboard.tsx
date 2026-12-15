"use client";

import { useCallback, useState } from "react";
import type { BingoCard } from "@/features/cards/card.types";
import { useBingoCards } from "@/hooks/useBingoCards";
import { WelcomeSection } from "./WelcomeSection";
import { NewCardButton } from "./NewCardButton";
import { RecentCards } from "./RecentCards";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Toast, type ToastMessage } from "@/components/ui/Toast";

export function HomeDashboard() {
  const { cards, isLoading, storageError, clearStorageError, deleteCard } =
    useBingoCards();
  const [cardToDelete, setCardToDelete] = useState<BingoCard | null>(null);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const handleConfirmDelete = useCallback(() => {
    if (!cardToDelete) return;
    const name = cardToDelete.name;
    const result = deleteCard(cardToDelete.id);
    setCardToDelete(null);

    if (result.ok) {
      setToast({
        id: `delete-${Date.now()}`,
        text: `Cartela "${name}" excluída.`,
        tone: "default",
      });
    } else {
      setToast({
        id: `delete-err-${Date.now()}`,
        text: result.error ?? "Não foi possível excluir a cartela.",
        tone: "error",
      });
    }
  }, [cardToDelete, deleteCard]);

  const activeToast: ToastMessage | null =
    toast ??
    (storageError
      ? {
          id: "storage-error",
          text: storageError,
          tone: "error",
          durationMs: 6000,
        }
      : null);

  return (
    <div className="space-y-6 pb-20 md:pb-5">
      <WelcomeSection totalCards={cards.length} isLoading={isLoading} />
      <NewCardButton />
      <RecentCards
        cards={cards}
        isLoading={isLoading}
        onRequestDelete={setCardToDelete}
      />

      <Modal
        open={Boolean(cardToDelete)}
        onClose={() => setCardToDelete(null)}
        title="Excluir cartela?"
        description={
          cardToDelete
            ? `Tem certeza que deseja excluir "${cardToDelete.name}"? Esta ação não pode ser desfeita.`
            : undefined
        }
        footer={
          <>
            <Button
              variant="secondary"
              onClick={() => setCardToDelete(null)}
              fullWidth
              className="sm:w-auto"
            >
              Cancelar
            </Button>
            <Button
              variant="coral"
              onClick={handleConfirmDelete}
              fullWidth
              className="sm:w-auto"
            >
              Excluir cartela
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
