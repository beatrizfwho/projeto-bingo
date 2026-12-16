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
import { ScreenBar } from "@/components/layout/ScreenBar";
import { Toast, type ToastMessage } from "@/components/ui/Toast";

type FlowStep = "choose" | "manual" | "photo";

/**
 * Com cacheComponents o Next esconde a rota em vez de desmontá-la, guardando
 * o estado. A chave bfcacheId recomeça o fluxo a cada entrada nova (link ou
 * router.push) e só restaura o rascunho no voltar/avançar do navegador, para
 * uma cartela já salva ou excluída não reaparecer no formulário.
 */
export function NewCardFlow() {
  const { bfcacheId } = useRouter();
  return <NewCardFlowContent key={bfcacheId} />;
}

function NewCardFlowContent() {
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

  const backToChoose = () => {
    setPrefilledGrid(undefined);
    setStep("choose");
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
      {/* No modo foto, cada etapa do scanner tem a própria barra */}
      {(step !== "photo" || editingCard) && (
        <ScreenBar
          title={
            editingCard
              ? `Editar ${editingCard.name}`
              : step === "manual"
                ? "Preencher cartela"
                : "Nova cartela"
          }
          backLabel={
            step === "choose" || editingCard
              ? "Voltar para o início"
              : "Voltar para escolha de cadastro"
          }
          onBack={step === "choose" || editingCard ? undefined : backToChoose}
        />
      )}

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
          onBack={backToChoose}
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
