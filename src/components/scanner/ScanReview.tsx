"use client";

import { useMemo, useState } from "react";
import {
  AlertCircle,
  AlertTriangle,
  Check,
  Keyboard,
  RefreshCw,
  Star,
} from "lucide-react";
import type { BingoCard, BingoGrid } from "@/features/cards/card.types";
import {
  BINGO_COLUMNS,
  GRID_SIZE,
  cellKey,
  cloneGrid,
  findDuplicateCard,
  isFreeCell,
  validateCardGrid,
} from "@/features/cards/card.utils";
import {
  extractValidNumbersForManualFallback,
  getUncertainReasonLabel,
  type ScanPostValidationResult,
} from "@/features/scanner/scanner.utils";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { cn } from "@/lib/utils";

export interface ScanReviewProps {
  scanResult: ScanPostValidationResult;
  warpedPreviewUrl: string;
  existingCards: BingoCard[];
  initialName: string;
  onConfirmSave: (data: { name: string; numbers: BingoGrid }) => void;
  onRescan: () => void;
  onFallbackManual: (partialGrid: BingoGrid) => void;
}

export function ScanReview({
  scanResult,
  warpedPreviewUrl,
  existingCards,
  initialName,
  onConfirmSave,
  onRescan,
  onFallbackManual,
}: ScanReviewProps) {
  const [name, setName] = useState(initialName);
  const [rawInputs, setRawInputs] = useState<string[][]>(() =>
    Array.from({ length: GRID_SIZE }, (_, row) =>
      Array.from({ length: GRID_SIZE }, (_, col) => {
        if (isFreeCell(row, col)) return "";
        const val = scanResult.grid[row]?.[col];
        return typeof val === "number" ? String(val) : "";
      })
    )
  );
  const [touchedCells, setTouchedCells] = useState<Set<string>>(() => new Set());
  const [selectedCell, setSelectedCell] = useState<{
    row: number;
    col: number;
  } | null>(() => {
    const firstUncertain = Object.values(scanResult.cells).find(
      (c) => c.uncertain
    );
    return firstUncertain
      ? { row: firstUncertain.row, col: firstUncertain.col }
      : { row: 0, col: 0 };
  });
  const [showAllErrors, setShowAllErrors] = useState(false);
  const [duplicateModalCard, setDuplicateModalCard] = useState<BingoCard | null>(
    null
  );

  const grid: BingoGrid = useMemo(
    () =>
      Array.from({ length: GRID_SIZE }, (_, row) =>
        Array.from({ length: GRID_SIZE }, (_, col) => {
          if (isFreeCell(row, col)) return null;
          const text = rawInputs[row][col].trim();
          if (!text) return null;
          const parsed = Number.parseInt(text, 10);
          return Number.isNaN(parsed) ? null : parsed;
        })
      ),
    [rawInputs]
  );

  const validation = useMemo(() => validateCardGrid(grid), [grid]);

  const updateCell = (row: number, col: number, value: string) => {
    const digitsOnly = value.replace(/\D/g, "").slice(0, 2);
    setRawInputs((prev) => {
      const next = prev.map((r) => [...r]);
      next[row][col] = digitsOnly;
      return next;
    });
    setTouchedCells((prev) => {
      const next = new Set(prev);
      next.add(cellKey(row, col));
      return next;
    });
  };

  const finalizeSubmit = () => {
    onConfirmSave({
      name: name.trim() || initialName,
      numbers: cloneGrid(grid),
    });
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    setShowAllErrors(true);
    if (!validation.valid) return;

    const duplicate = findDuplicateCard(existingCards, grid);
    if (duplicate) {
      setDuplicateModalCard(duplicate);
      return;
    }

    finalizeSubmit();
  };

  const selectedKey = selectedCell
    ? cellKey(selectedCell.row, selectedCell.col)
    : null;
  const selectedMeta = selectedKey ? scanResult.cells[selectedKey] : undefined;
  const selectedError = selectedKey
    ? validation.cellErrors[selectedKey]
    : undefined;

  const remainingUncertainCount = useMemo(() => {
    let count = 0;
    for (let r = 0; r < GRID_SIZE; r += 1) {
      for (let c = 0; c < GRID_SIZE; c += 1) {
        if (isFreeCell(r, c)) continue;
        const key = cellKey(r, c);
        const hasValidationError = Boolean(validation.cellErrors[key]);
        const initiallyUncertain =
          Boolean(scanResult.cells[key]?.uncertain) && !touchedCells.has(key);
        if (hasValidationError || initiallyUncertain) {
          count += 1;
        }
      }
    }
    return count;
  }, [scanResult.cells, touchedCells, validation.cellErrors]);

  return (
    <form onSubmit={handleSubmit} className="space-y-5" noValidate>
      {/* Review Banner */}
      <div
        className={cn(
          "flex items-start gap-3 rounded-2xl border-2 border-ink p-4 shadow-[3px_3px_0_#1a1816]",
          remainingUncertainCount > 0 ? "bg-riso-yellow" : "bg-riso-green"
        )}
      >
        {remainingUncertainCount > 0 ? (
          <AlertTriangle
            className="h-5 w-5 shrink-0 mt-0.5 text-ink"
            aria-hidden="true"
          />
        ) : (
          <Check
            className="h-5 w-5 shrink-0 mt-0.5 text-ink"
            aria-hidden="true"
          />
        )}
        <div className="text-ink">
          <p className="font-display text-sm sm:text-base uppercase">
            {remainingUncertainCount > 0
              ? `Revise ${remainingUncertainCount} ${
                  remainingUncertainCount === 1
                    ? "casa destacada"
                    : "casas destacadas"
                } antes de salvar`
              : "Todos os números parecem válidos! Confira e salve."}
          </p>
          <p className="text-xs sm:text-sm font-medium">
            Toque em qualquer número para corrigir e compare com a foto abaixo.
          </p>
        </div>
      </div>

      {/* Card Name */}
      <div className="print-sheet rounded-2xl p-4 sm:p-5">
        <label
          htmlFor="scan-card-name"
          className="block font-mono text-xs font-bold uppercase tracking-wider text-ink-soft"
        >
          Nome da cartela
        </label>
        <input
          id="scan-card-name"
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder={initialName}
          maxLength={48}
          className="mt-2 h-12 w-full rounded-xl border-2 border-ink bg-paper px-4 text-base font-bold text-ink focus:bg-paper-card focus:outline-none focus:ring-2 focus:ring-riso-blue"
        />
      </div>

      {/* Side-by-side on desktop, stacked on mobile */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
        {/* Editable 5x5 Grid */}
        <div className="print-sheet rounded-2xl p-3.5 sm:p-5 space-y-3">
          <div className="grid grid-cols-5 gap-1.5 sm:gap-2">
            {BINGO_COLUMNS.map((col) => (
              <div
                key={col.letter}
                className="flex flex-col items-center rounded-lg border-2 border-ink bg-paper-aged py-1.5 text-center"
              >
                <span className="font-display text-base text-ink leading-none">
                  {col.letter}
                </span>
                <span className="mt-0.5 font-mono text-[10px] font-bold text-ink-soft leading-none">
                  {col.min}–{col.max}
                </span>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-5 gap-1.5 sm:gap-2">
            {Array.from({ length: GRID_SIZE }, (_, row) =>
              Array.from({ length: GRID_SIZE }, (_, col) => {
                const key = cellKey(row, col);
                if (isFreeCell(row, col)) {
                  return (
                    <div
                      key={key}
                      className="flex aspect-square flex-col items-center justify-center rounded-lg border-2 border-ink bg-riso-yellow text-ink select-none"
                    >
                      <Star className="h-4 w-4 fill-ink" aria-hidden="true" />
                      <span className="font-mono text-[10px] font-bold">
                        LIVRE
                      </span>
                    </div>
                  );
                }

                const err = validation.cellErrors[key];
                const meta = scanResult.cells[key];
                const isUntouchedUncertain =
                  Boolean(meta?.uncertain) && !touchedCells.has(key);
                const showError =
                  Boolean(err) && (showAllErrors || err.code !== "empty");
                const isHighlightedUncertain =
                  showError || isUntouchedUncertain || Boolean(err);
                const isSelected =
                  selectedCell?.row === row && selectedCell?.col === col;

                return (
                  <div key={key} className="relative aspect-square">
                    <input
                      type="text"
                      inputMode="numeric"
                      pattern="[0-9]*"
                      maxLength={2}
                      value={rawInputs[row][col]}
                      onFocus={() => setSelectedCell({ row, col })}
                      onChange={(e) => updateCell(row, col, e.target.value)}
                      aria-label={`Coluna ${BINGO_COLUMNS[col].letter}, linha ${row + 1}${
                        isHighlightedUncertain ? ", revisão recomendada" : ""
                      }`}
                      aria-invalid={showError}
                      placeholder="?"
                      className={cn(
                        "h-full w-full rounded-lg border-2 text-center font-display text-lg sm:text-2xl outline-none transition-all",
                        showError
                          ? "border-riso-red bg-riso-pink/60 text-ink"
                          : isHighlightedUncertain
                            ? "border-ink bg-riso-yellow/75 text-ink"
                            : "border-ink bg-paper-card text-ink",
                        isSelected &&
                          "border-riso-blue shadow-[2px_2px_0_#1e4db7]"
                      )}
                    />
                    {isHighlightedUncertain && (
                      <span
                        className="pointer-events-none absolute top-1 right-1 text-ink"
                        aria-hidden="true"
                      >
                        {showError ? (
                          <AlertCircle className="h-3.5 w-3.5 text-riso-red" />
                        ) : (
                          <AlertTriangle className="h-3.5 w-3.5" />
                        )}
                      </span>
                    )}
                  </div>
                );
              })
            )}
          </div>

          {/* Selected cell inspector with thumbnail */}
          {selectedCell && !isFreeCell(selectedCell.row, selectedCell.col) && (
            <div className="flex items-center gap-3 rounded-xl border-2 border-dashed border-ink/40 bg-paper p-3">
              {selectedMeta?.thumbnailDataUrl && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={selectedMeta.thumbnailDataUrl}
                  alt={`Recorte da célula ${BINGO_COLUMNS[selectedCell.col].letter}${selectedCell.row + 1}`}
                  className="h-14 w-14 shrink-0 rounded-lg border-2 border-ink bg-paper-card object-cover"
                />
              )}
              <div className="min-w-0 text-xs sm:text-sm">
                <p className="font-mono font-bold uppercase text-ink">
                  Coluna {BINGO_COLUMNS[selectedCell.col].letter} • Linha{" "}
                  {selectedCell.row + 1}
                </p>
                <p className="text-ink-soft font-medium">
                  {selectedError
                    ? selectedError.message
                    : selectedMeta?.uncertain && !touchedCells.has(selectedKey ?? "")
                      ? getUncertainReasonLabel(
                          selectedMeta.reason,
                          selectedCell.col
                        )
                      : `Intervalo válido: ${BINGO_COLUMNS[selectedCell.col].min} a ${BINGO_COLUMNS[selectedCell.col].max}`}
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Warped Photo Reference */}
        <div className="print-sheet rounded-2xl p-4 sm:p-5 space-y-2.5">
          <h3 className="font-mono text-xs font-bold uppercase tracking-wider text-ink">
            Foto enquadrada para conferência
          </h3>
          <div className="overflow-hidden rounded-xl border-2 border-ink bg-paper">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={warpedPreviewUrl}
              alt="Cartela recortada para comparação"
              className="w-full h-auto object-contain"
            />
          </div>
        </div>
      </div>

      {/* Actions */}
      <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-2.5">
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" onClick={onRescan}>
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            Refazer foto
          </Button>
          <Button
            variant="ghost"
            onClick={() =>
              onFallbackManual(extractValidNumbersForManualFallback(scanResult))
            }
          >
            <Keyboard className="h-4 w-4" aria-hidden="true" />
            Abrir no formulário manual
          </Button>
        </div>

        <Button
          type="submit"
          variant="primary"
          size="lg"
          fullWidth
          className="sm:w-auto"
        >
          <Check className="h-5 w-5" aria-hidden="true" />
          Confirmar e salvar
        </Button>
      </div>

      {/* Duplicate Card Modal */}
      <Modal
        open={Boolean(duplicateModalCard)}
        onClose={() => setDuplicateModalCard(null)}
        title="Cartela já cadastrada"
        description={
          duplicateModalCard
            ? `Você já possui uma cartela com exatamente esses números ("${duplicateModalCard.name}"). Deseja salvar mesmo assim?`
            : undefined
        }
        footer={
          <>
            <Button
              variant="secondary"
              onClick={() => setDuplicateModalCard(null)}
              fullWidth
              className="sm:w-auto"
            >
              Voltar e revisar
            </Button>
            <Button
              variant="yellow"
              onClick={() => {
                setDuplicateModalCard(null);
                finalizeSubmit();
              }}
              fullWidth
              className="sm:w-auto"
            >
              Salvar mesmo assim
            </Button>
          </>
        }
      />
    </form>
  );
}
