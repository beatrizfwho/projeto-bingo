"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, Camera, Keyboard } from "lucide-react";
import type { BingoGrid } from "@/features/cards/card.types";
import { getNextDefaultCardName } from "@/features/cards/card.utils";
import { useBingoCards } from "@/hooks/useBingoCards";
import { ManualCardForm } from "@/components/manual/ManualCardForm";
import { CardScannerFlow } from "@/components/scanner/CardScannerFlow";
import { Toast, type ToastMessage } from "@/components/ui/Toast";

type FlowStep = "choose" | "manual" | "photo";

export function NewCardFlow() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const modeParam = searchParams.get("modo");
  const editId = searchParams.get("editar");

  const { cards, isLoading, createCard, updateCard } = useBingoCards();

  const [step, setStep] = useState<FlowStep>(() => {
    if (editId || modeParam === "manual") return "manual";
    if (modeParam === "foto") return "photo";
    return "choose";
  });
  const [prefilledGrid, setPrefilledGrid] = useState<BingoGrid | undefined>(
    undefined
  );
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const editingCard = editId
    ? cards.find((card) => card.id === editId)
    : undefined;

  const defaultName = getNextDefaultCardName(cards);

  const handleSave = (data: { name: string; numbers: BingoGrid }) => {
    if (editingCard) {
      const res = updateCard(editingCard.id, data);
      if (res.ok && res.data) {
        router.push(`/cartela/${res.data.id}`);
        return;
      }
      setToast({
        id: `err-${Date.now()}`,
        text: res.error ?? "Não foi possível salvar as alterações.",
        tone: "error",
      });
      return;
    }

    const res = createCard(data);
    if (res.ok && res.data) {
      router.push(`/cartela/${res.data.id}`);
      return;
    }
    setToast({
      id: `err-${Date.now()}`,
      text: res.error ?? "Não foi possível salvar a cartela.",
      tone: "error",
    });
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="h-8 w-44 animate-pulse rounded bg-ink/10" />
        <div className="print-sheet h-72 w-full animate-pulse rounded-2xl" />
      </div>
    );
  }

  if (editId && !editingCard) {
    return (
      <div className="print-sheet rounded-2xl p-6 text-center space-y-4">
        <h1 className="font-display text-xl text-ink">
          Cartela não encontrada
        </h1>
        <p className="text-sm text-ink-soft">
          A cartela que você tentou editar não existe mais neste navegador.
        </p>
        <Link
          href="/"
          className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border-2 border-ink bg-riso-blue px-5 text-sm font-bold text-paper-card"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Voltar ao início
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Top bar */}
      <div className="flex items-center gap-3">
        {step !== "choose" && !editingCard ? (
          <button
            type="button"
            onClick={() => {
              setPrefilledGrid(undefined);
              setStep("choose");
            }}
            aria-label="Voltar para escolha de cadastro"
            className="flex h-11 w-11 items-center justify-center cut inked bg-paper-card text-ink hover:bg-riso-yellow cursor-pointer"
          >
            <ArrowLeft className="h-5 w-5" aria-hidden="true" />
          </button>
        ) : (
          <Link
            href="/"
            aria-label="Voltar para o início"
            className="flex h-11 w-11 items-center justify-center cut inked bg-paper-card text-ink hover:bg-riso-yellow"
          >
            <ArrowLeft className="h-5 w-5" aria-hidden="true" />
          </Link>
        )}

        <div>
          <h1 className="font-display text-3xl text-ink leading-none">
            {editingCard
              ? `Editar ${editingCard.name}`
              : step === "manual"
                ? "Preencher cartela"
                : step === "photo"
                  ? "Fotografar cartela"
                  : "Nova cartela"}
          </h1>
          <p className="text-xs sm:text-sm font-medium text-ink-soft">
            {editingCard
              ? "Atualize o nome ou os números da sua cartela"
              : step === "manual"
                ? "Digite ou escolha os 24 números respeitando cada coluna"
                : step === "photo"
                  ? "Tire uma foto ou escolha da galeria para leitura assistida"
                  : "Escolha como deseja cadastrar sua cartela física"}
          </p>
        </div>
      </div>

      {/* Step: Choose */}
      {step === "choose" && !editingCard && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <button
            type="button"
            onClick={() => setStep("photo")}
            className="print-sheet group flex flex-col items-start rounded-2xl p-6 text-left transition-all hover:-translate-y-0.5 hover:bg-paper cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-riso-blue"
          >
            <div className="flex h-14 w-14 -rotate-3 items-center justify-center cut inked bg-riso-red text-paper-card">
              <Camera className="h-7 w-7" aria-hidden="true" />
            </div>
            <h2 className="mt-4 font-display text-3xl leading-none text-ink">
              Fotografar cartela
            </h2>
            <p className="mt-1.5 text-base text-ink-soft leading-snug">
              Use a câmera ou uma foto da galeria com leitura automática
              e revise antes de salvar.
            </p>
          </button>

          <button
            type="button"
            onClick={() => setStep("manual")}
            className="print-sheet group flex flex-col items-start rounded-2xl p-6 text-left transition-all hover:-translate-y-0.5 hover:bg-paper cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-riso-blue"
          >
            <div className="flex h-14 w-14 rotate-2 items-center justify-center cut inked bg-riso-blue text-paper-card">
              <Keyboard className="h-7 w-7" aria-hidden="true" />
            </div>
            <h2 className="mt-4 font-display text-3xl leading-none text-ink">
              Preencher manualmente
            </h2>
            <p className="mt-1.5 text-base text-ink-soft leading-snug">
              Digite ou toque nos números da grade 5×5 com validação em tempo
              real para cada coluna B-I-N-G-O.
            </p>
          </button>
        </div>
      )}

      {/* Step: Manual */}
      {(step === "manual" || editingCard) && (
        <ManualCardForm
          key={editingCard?.id ?? (prefilledGrid ? "prefilled" : "manual")}
          existingCards={cards}
          initialName={editingCard?.name ?? defaultName}
          initialGrid={prefilledGrid}
          editingCard={editingCard}
          onSubmit={handleSave}
          onCancel={() => router.push("/")}
        />
      )}

      {/* Step: Photo */}
      {step === "photo" && !editingCard && (
        <CardScannerFlow
          existingCards={cards}
          initialName={defaultName}
          onSaveCard={handleSave}
          onSwitchToManual={(partialGrid) => {
            setPrefilledGrid(partialGrid);
            setStep("manual");
          }}
        />
      )}

      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
