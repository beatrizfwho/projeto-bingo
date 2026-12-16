"use client";

import { useEffect, useRef, useState } from "react";
import { AlertCircle, Keyboard, RefreshCw } from "lucide-react";
import type { BingoCard, BingoGrid } from "@/features/cards/card.types";
import {
  scanBingoCardImage,
  type ScanProgressInfo,
} from "@/features/scanner/scanner.service";
import {
  DEFAULT_CORNERS,
  type QuadCorners,
  type ScanPostValidationResult,
} from "@/features/scanner/scanner.utils";
import { ImagePicker } from "./ImagePicker";
import { CornerAdjuster } from "./CornerAdjuster";
import { ScanProgress } from "./ScanProgress";
import { ScanReview } from "./ScanReview";
import { ScreenBar } from "@/components/layout/ScreenBar";
import { Button } from "@/components/ui/Button";

export interface CardScannerFlowProps {
  existingCards: BingoCard[];
  initialName: string;
  onSaveCard: (data: { name: string; numbers: BingoGrid }) => void;
  onBack: () => void;
  onSwitchToManual: (partialGrid?: BingoGrid) => void;
}

type ScannerStep = "pick" | "corners" | "scanning" | "review" | "error";

export function CardScannerFlow({
  existingCards,
  initialName,
  onSaveCard,
  onBack,
  onSwitchToManual,
}: CardScannerFlowProps) {
  const [step, setStep] = useState<ScannerStep>("pick");
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [imageEl, setImageEl] = useState<HTMLImageElement | null>(null);
  const [corners, setCorners] = useState<QuadCorners>(DEFAULT_CORNERS);
  const [hasHeader, setHasHeader] = useState(true);
  const [progress, setProgress] = useState<ScanProgressInfo>({
    completedCells: 0,
    totalCells: 24,
    stage: "preparing",
  });
  const [scanResult, setScanResult] = useState<ScanPostValidationResult | null>(
    null
  );
  const [errorMessage, setErrorMessage] = useState<string>("");

  const abortRef = useRef<AbortController | null>(null);
  const imageUrlRef = useRef<string | null>(null);

  useEffect(() => {
    imageUrlRef.current = imageUrl;
  }, [imageUrl]);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
      if (imageUrlRef.current) {
        URL.revokeObjectURL(imageUrlRef.current);
      }
    };
  }, []);

  const resetToPick = () => {
    abortRef.current?.abort();
    if (imageUrl) {
      URL.revokeObjectURL(imageUrl);
    }
    setImageUrl(null);
    setImageEl(null);
    setScanResult(null);
    setErrorMessage("");
    setCorners(DEFAULT_CORNERS);
    setStep("pick");
  };

  const handleImageSelected = (url: string, img: HTMLImageElement) => {
    if (imageUrl) {
      URL.revokeObjectURL(imageUrl);
    }
    setImageUrl(url);
    setImageEl(img);
    setCorners(DEFAULT_CORNERS);
    setStep("corners");
  };

  const handleConfirmCorners = async (
    selectedCorners: QuadCorners,
    selectedHasHeader: boolean
  ) => {
    if (!imageEl) return;
    setCorners(selectedCorners);
    setHasHeader(selectedHasHeader);
    setStep("scanning");
    setProgress({ completedCells: 0, totalCells: 24, stage: "preparing" });

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const output = await scanBingoCardImage({
        image: imageEl,
        corners: selectedCorners,
        hasHeader: selectedHasHeader,
        onProgress: setProgress,
        signal: controller.signal,
      });

      setScanResult(output.validation);
      setStep("review");
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") {
        setStep("corners");
        return;
      }
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Não foi possível ler os números da cartela."
      );
      setStep("error");
    }
  };

  const handleCancelScan = () => {
    abortRef.current?.abort();
    setStep("corners");
  };

  if (step === "pick") {
    return (
      <>
        <ScreenBar
          title="Fotografar cartela"
          backLabel="Voltar para escolha de cadastro"
          onBack={onBack}
        />
        <ImagePicker
          onImageSelected={handleImageSelected}
          onFallbackManual={() => onSwitchToManual()}
        />
      </>
    );
  }

  if (step === "corners" && imageUrl && imageEl) {
    return (
      <>
      <ScreenBar title="Enquadrar" backLabel="Trocar foto" onBack={resetToPick} />
      <CornerAdjuster
        imageUrl={imageUrl}
        imageWidth={imageEl.naturalWidth || imageEl.width}
        imageHeight={imageEl.naturalHeight || imageEl.height}
        initialCorners={corners}
        initialHasHeader={hasHeader}
        onConfirm={handleConfirmCorners}
        onChangeImage={resetToPick}
      />
      </>
    );
  }

  if (step === "scanning") {
    return (
      <>
        <ScreenBar
          title="Lendo números"
          backLabel="Cancelar leitura"
          onBack={handleCancelScan}
        />
        <ScanProgress progress={progress} onCancel={handleCancelScan} />
      </>
    );
  }

  if (step === "review" && scanResult) {
    return (
      <ScanReview
        scanResult={scanResult}
        existingCards={existingCards}
        initialName={initialName}
        onStart={onSaveCard}
        onRescan={resetToPick}
      />
    );
  }

  return (
    <>
    <ScreenBar title="Não deu certo" backLabel="Tentar outra foto" onBack={resetToPick} />
    <div
      role="alert"
      className="print-sheet rounded-2xl p-6 text-center space-y-4"
    >
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-xl border-2 border-ink bg-riso-pink text-ink">
        <AlertCircle className="h-7 w-7" aria-hidden="true" />
      </div>
      <div className="space-y-1.5">
        <h2 className="font-display text-lg uppercase text-ink">
          Não foi possível concluir a leitura
        </h2>
        <p className="text-sm text-ink-soft max-w-md mx-auto">
          {errorMessage ||
            "Houve um problema ao processar a fotografia da cartela."}
        </p>
      </div>
      <div className="flex flex-col sm:flex-row justify-center gap-2.5 pt-2">
        <Button variant="secondary" onClick={resetToPick}>
          <RefreshCw className="h-4 w-4" aria-hidden="true" />
          Tentar outra foto
        </Button>
        <Button variant="primary" onClick={() => onSwitchToManual()}>
          <Keyboard className="h-4 w-4" aria-hidden="true" />
          Preencher manualmente
        </Button>
      </div>
    </div>
    </>
  );
}
