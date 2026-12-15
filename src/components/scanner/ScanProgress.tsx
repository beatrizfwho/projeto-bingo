"use client";

import { Loader2, X } from "lucide-react";
import type { ScanProgressInfo } from "@/features/scanner/scanner.service";
import { Button } from "@/components/ui/Button";

export interface ScanProgressProps {
  progress: ScanProgressInfo;
  onCancel: () => void;
}

const STAGE_LABELS: Record<ScanProgressInfo["stage"], string> = {
  preparing: "Corrigindo perspectiva e preparando células...",
  loading_ocr: "Carregando mecanismo de leitura (OCR)...",
  reading: "Lendo números da cartela...",
  done: "Finalizando validação...",
};

export function ScanProgress({ progress, onCancel }: ScanProgressProps) {
  const percent =
    progress.stage === "preparing"
      ? 8
      : progress.stage === "loading_ocr"
        ? 15
        : Math.min(
            100,
            Math.round(
              15 + (progress.completedCells / progress.totalCells) * 85
            )
          );

  return (
    <div
      className="print-sheet rounded-2xl p-6 text-center space-y-5"
      role="status"
      aria-live="polite"
    >
      <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-xl border-2 border-ink bg-riso-yellow text-ink shadow-[3px_3px_0_#1a1816]">
        <Loader2 className="h-8 w-8 animate-spin" aria-hidden="true" />
      </div>

      <div className="space-y-1.5">
        <h2 className="font-display text-lg sm:text-xl uppercase text-ink">
          {STAGE_LABELS[progress.stage]}
        </h2>
        <p className="font-mono text-xs sm:text-sm font-bold text-ink-soft">
          {progress.stage === "reading"
            ? `${progress.completedCells} de ${progress.totalCells} casas analisadas`
            : "Isso pode levar alguns segundos na primeira vez."}
        </p>
      </div>

      <div className="mx-auto max-w-sm">
        <div
          className="h-3.5 w-full overflow-hidden rounded-md border-2 border-ink bg-paper"
          role="progressbar"
          aria-valuenow={percent}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Progresso da leitura OCR"
        >
          <div
            className="h-full bg-riso-blue transition-all duration-200"
            style={{ width: `${percent}%` }}
          />
        </div>
        <p className="mt-1.5 font-mono text-xs font-bold text-ink">
          {percent}%
        </p>
      </div>

      <Button variant="secondary" onClick={onCancel}>
        <X className="h-4 w-4" aria-hidden="true" />
        Cancelar leitura
      </Button>
    </div>
  );
}
