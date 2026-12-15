"use client";

import { useMemo, useState } from "react";
import { AlertCircle, Check, Eraser, RotateCcw, Star } from "lucide-react";
import type { BingoCard, BingoGrid } from "@/features/cards/card.types";
import {
  BINGO_COLUMNS,
  GRID_SIZE,
  cellKey,
  cloneGrid,
  createEmptyGrid,
  findDuplicateCard,
  getCardNumbersSet,
  getColumnNumbers,
  isFreeCell,
  validateCardGrid,
} from "@/features/cards/card.utils";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { cn } from "@/lib/utils";

export interface ManualCardFormProps {
  existingCards: BingoCard[];
  initialName: string;
  initialGrid?: BingoGrid;
  editingCard?: BingoCard;
  submitLabel?: string;
  onSubmit: (data: { name: string; numbers: BingoGrid }) => void;
  onCancel?: () => void;
}

function gridToRawInputs(grid: BingoGrid): string[][] {
  return Array.from({ length: GRID_SIZE }, (_, row) =>
    Array.from({ length: GRID_SIZE }, (_, col) => {
      if (isFreeCell(row, col)) return "";
      const val = grid[row]?.[col];
      return typeof val === "number" ? String(val) : "";
    })
  );
}

function rawInputsToGrid(raw: string[][]): BingoGrid {
  return Array.from({ length: GRID_SIZE }, (_, row) =>
    Array.from({ length: GRID_SIZE }, (_, col) => {
      if (isFreeCell(row, col)) return null;
      const text = raw[row]?.[col]?.trim() ?? "";
      if (!text) return null;
      const parsed = Number.parseInt(text, 10);
      return Number.isNaN(parsed) ? null : parsed;
    })
  );
}

export function ManualCardForm({
  existingCards,
  initialName,
  initialGrid,
  editingCard,
  submitLabel,
  onSubmit,
  onCancel,
}: ManualCardFormProps) {
  const [name, setName] = useState(editingCard?.name ?? initialName);
  const [rawInputs, setRawInputs] = useState<string[][]>(() =>
    gridToRawInputs(editingCard?.numbers ?? initialGrid ?? createEmptyGrid())
  );
  const [activeCell, setActiveCell] = useState<{ row: number; col: number } | null>({
    row: 0,
    col: 0,
  });
  const [showAllErrors, setShowAllErrors] = useState(false);
  const [duplicateModalCard, setDuplicateModalCard] = useState<BingoCard | null>(
    null
  );
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);

  const grid = useMemo(() => rawInputsToGrid(rawInputs), [rawInputs]);
  const validation = useMemo(() => validateCardGrid(grid), [grid]);
  const usedNumbers = useMemo(() => getCardNumbersSet(grid), [grid]);

  const filledCount = useMemo(() => {
    let count = 0;
    for (let r = 0; r < GRID_SIZE; r += 1) {
      for (let c = 0; c < GRID_SIZE; c += 1) {
        if (!isFreeCell(r, c) && grid[r][c] !== null) {
          count += 1;
        }
      }
    }
    return count;
  }, [grid]);

  const updateCellRaw = (row: number, col: number, value: string) => {
    const digitsOnly = value.replace(/\D/g, "").slice(0, 2);
    setRawInputs((prev) => {
      const next = prev.map((r) => [...r]);
      next[row][col] = digitsOnly;
      return next;
    });
  };

  const advanceToNextEmptyCell = (
    currentRow: number,
    currentCol: number,
    nextRaw: string[][]
  ) => {
    const order: { row: number; col: number }[] = [];
    for (let c = 0; c < GRID_SIZE; c += 1) {
      for (let r = 0; r < GRID_SIZE; r += 1) {
        if (!isFreeCell(r, c)) {
          order.push({ row: r, col: c });
        }
      }
    }
    const idx = order.findIndex(
      (cell) => cell.row === currentRow && cell.col === currentCol
    );
    for (let offset = 1; offset <= order.length; offset += 1) {
      const candidate = order[(idx + offset) % order.length];
      if (!nextRaw[candidate.row][candidate.col]) {
        setActiveCell(candidate);
        return;
      }
    }
  };

  const handleQuickPickNumber = (num: number) => {
    if (!activeCell) return;
    const { row, col } = activeCell;
    if (isFreeCell(row, col)) return;

    const nextRaw = rawInputs.map((r) => [...r]);
    nextRaw[row][col] = String(num);
    setRawInputs(nextRaw);
    advanceToNextEmptyCell(row, col, nextRaw);
  };

  const handleClearActiveCell = () => {
    if (!activeCell || isFreeCell(activeCell.row, activeCell.col)) return;
    updateCellRaw(activeCell.row, activeCell.col, "");
  };

  const handleClearAll = () => {
    setRawInputs(gridToRawInputs(createEmptyGrid()));
    setShowAllErrors(false);
    setActiveCell({ row: 0, col: 0 });
    setConfirmClearOpen(false);
  };

  const finalizeSubmit = () => {
    const trimmedName = name.trim() || initialName;
    onSubmit({
      name: trimmedName,
      numbers: cloneGrid(grid),
    });
  };

  const handleFormSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    setShowAllErrors(true);

    if (!validation.valid) {
      return;
    }

    const duplicate = findDuplicateCard(existingCards, grid, editingCard?.id);
    if (duplicate) {
      setDuplicateModalCard(duplicate);
      return;
    }

    finalizeSubmit();
  };

  const activeError = activeCell
    ? validation.cellErrors[cellKey(activeCell.row, activeCell.col)]
    : undefined;

  const activeColConfig = activeCell ? BINGO_COLUMNS[activeCell.col] : null;
  const activeColNumbers = activeCell ? getColumnNumbers(activeCell.col) : [];
  const activeCellCurrentValue =
    activeCell && !isFreeCell(activeCell.row, activeCell.col)
      ? grid[activeCell.row][activeCell.col]
      : null;

  const visibleErrorList = useMemo(() => {
    const errors = Object.values(validation.cellErrors);
    if (showAllErrors) return errors;
    return errors.filter((err) => err.code !== "empty");
  }, [validation.cellErrors, showAllErrors]);

  return (
    <form onSubmit={handleFormSubmit} className="space-y-5" noValidate>
      {/* Card Name */}
      <div className="print-sheet rounded-2xl p-4 sm:p-5">
        <label
          htmlFor="card-name-input"
          className="block font-mono text-xs font-bold uppercase tracking-wider text-ink-soft"
        >
          Nome da cartela
        </label>
        <input
          id="card-name-input"
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder={initialName}
          maxLength={48}
          className="mt-2 h-12 w-full rounded-xl border-2 border-ink bg-paper px-4 text-base font-bold text-ink placeholder:text-ink-muted focus:bg-paper-card focus:outline-none focus:ring-2 focus:ring-riso-blue"
        />
      </div>

      {/* 5x5 Printed Grid */}
      <div className="print-sheet rounded-2xl p-3.5 sm:p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b-2 border-dashed border-ink/20 pb-3">
          <div>
            <h2 className="font-display text-base sm:text-lg uppercase text-ink">
              Números da cartela
            </h2>
            <p className="font-mono text-xs font-bold text-ink-soft">
              {filledCount}/24 preenchidos • digite ou toque abaixo
            </p>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setConfirmClearOpen(true)}
            disabled={filledCount === 0}
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            Limpar
          </Button>
        </div>

        {/* Column headers */}
        <div className="grid grid-cols-5 gap-1.5 sm:gap-2 mb-2">
          {BINGO_COLUMNS.map((col) => (
            <div
              key={col.letter}
              className={cn(
                "flex flex-col items-center justify-center rounded-lg border-2 border-ink py-1.5 text-center transition-colors",
                activeCell?.col === col.index
                  ? "bg-riso-blue text-paper-card"
                  : "bg-paper-aged text-ink"
              )}
            >
              <span className="font-display text-base sm:text-lg leading-none">
                {col.letter}
              </span>
              <span
                className={cn(
                  "mt-0.5 font-mono text-[10px] font-bold leading-none",
                  activeCell?.col === col.index
                    ? "text-paper-card/90"
                    : "text-ink-soft"
                )}
              >
                {col.min}–{col.max}
              </span>
            </div>
          ))}
        </div>

        {/* Cells */}
        <div className="grid grid-cols-5 gap-1.5 sm:gap-2">
          {Array.from({ length: GRID_SIZE }, (_, row) =>
            Array.from({ length: GRID_SIZE }, (_, col) => {
              const key = cellKey(row, col);
              if (isFreeCell(row, col)) {
                return (
                  <div
                    key={key}
                    aria-label="Casa central livre"
                    className="flex aspect-square flex-col items-center justify-center rounded-lg border-2 border-ink bg-riso-yellow text-ink select-none"
                  >
                    <Star className="h-4 w-4 fill-ink mb-0.5" aria-hidden="true" />
                    <span className="font-mono text-[10px] sm:text-xs font-bold tracking-wider">
                      LIVRE
                    </span>
                  </div>
                );
              }

              const error = validation.cellErrors[key];
              const showError =
                Boolean(error) && (showAllErrors || error.code !== "empty");
              const isActive =
                activeCell?.row === row && activeCell?.col === col;
              const colInfo = BINGO_COLUMNS[col];

              return (
                <div key={key} className="relative aspect-square">
                  <input
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    maxLength={2}
                    value={rawInputs[row][col]}
                    onFocus={() => setActiveCell({ row, col })}
                    onChange={(e) => updateCellRaw(row, col, e.target.value)}
                    aria-label={`Coluna ${colInfo.letter}, linha ${row + 1} (${colInfo.min} a ${colInfo.max})`}
                    aria-invalid={showError}
                    placeholder="·"
                    className={cn(
                      "h-full w-full rounded-lg border-2 text-center font-display text-lg sm:text-2xl transition-all outline-none",
                      "placeholder:text-ink-muted/50",
                      showError
                        ? "border-riso-red bg-riso-pink/55 text-ink"
                        : isActive
                          ? "border-riso-blue bg-riso-sky/30 text-ink shadow-[2px_2px_0_#1e4db7]"
                          : rawInputs[row][col]
                            ? "border-ink bg-paper-card text-ink"
                            : "border-ink/40 bg-paper text-ink"
                    )}
                  />
                  {showError && (
                    <span
                      className="pointer-events-none absolute top-1 right-1 text-riso-red"
                      aria-hidden="true"
                    >
                      <AlertCircle className="h-3.5 w-3.5" />
                    </span>
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* Inline error feedback */}
        {(activeError && (showAllErrors || activeError.code !== "empty")) ||
        visibleErrorList.length > 0 ? (
          <div
            role="alert"
            aria-live="polite"
            className="mt-3 flex items-start gap-2 rounded-xl border-2 border-ink bg-riso-pink/60 px-3.5 py-2.5 text-xs sm:text-sm font-bold text-ink"
          >
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>
              {activeError && (showAllErrors || activeError.code !== "empty")
                ? activeError.message
                : visibleErrorList[0]?.message}
              {visibleErrorList.length > 1
                ? ` (+${visibleErrorList.length - 1} pendência${visibleErrorList.length > 2 ? "s" : ""})`
                : ""}
            </span>
          </div>
        ) : null}

        {/* Quick number picker for active column */}
        {activeCell && activeColConfig && (
          <div className="mt-4 rounded-xl border-2 border-dashed border-ink/40 bg-paper p-3">
            <div className="mb-2 flex items-center justify-between gap-2">
              <p className="font-mono text-xs font-bold uppercase text-ink">
                Coluna {activeColConfig.letter} ({activeColConfig.min}–
                {activeColConfig.max})
              </p>
              {rawInputs[activeCell.row][activeCell.col] && (
                <button
                  type="button"
                  onClick={handleClearActiveCell}
                  className="inline-flex min-h-8 items-center gap-1 rounded-md border border-ink/30 bg-paper-card px-2 font-mono text-xs font-bold text-ink hover:bg-riso-yellow cursor-pointer"
                >
                  <Eraser className="h-3.5 w-3.5" aria-hidden="true" />
                  Apagar
                </button>
              )}
            </div>

            <div className="grid grid-cols-5 sm:grid-cols-8 gap-1.5">
              {activeColNumbers.map((num) => {
                const isSelectedHere = activeCellCurrentValue === num;
                const isUsedElsewhere = usedNumbers.has(num) && !isSelectedHere;

                return (
                  <button
                    key={num}
                    type="button"
                    disabled={isUsedElsewhere}
                    onClick={() => handleQuickPickNumber(num)}
                    className={cn(
                      "min-h-11 rounded-lg border-2 font-mono text-sm font-bold transition-all cursor-pointer",
                      "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-riso-blue",
                      isSelectedHere
                        ? "border-ink bg-riso-blue text-paper-card shadow-[2px_2px_0_#1a1816]"
                        : isUsedElsewhere
                          ? "border-ink/15 bg-paper-aged text-ink-muted line-through cursor-not-allowed"
                          : "border-ink/40 bg-paper-card text-ink hover:border-ink hover:bg-riso-yellow active:scale-95"
                    )}
                  >
                    {num}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Actions */}
      <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5">
        {onCancel && (
          <Button
            variant="secondary"
            size="lg"
            onClick={onCancel}
            fullWidth
            className="sm:w-auto"
          >
            Cancelar
          </Button>
        )}
        <Button
          type="submit"
          variant="primary"
          size="lg"
          fullWidth
          className="sm:w-auto"
        >
          <Check className="h-5 w-5" aria-hidden="true" />
          {submitLabel ??
            (editingCard ? "Salvar alterações" : "Confirmar e salvar")}
        </Button>
      </div>

      {/* Duplicate card warning modal */}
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

      {/* Confirm clear all modal */}
      <Modal
        open={confirmClearOpen}
        onClose={() => setConfirmClearOpen(false)}
        title="Limpar todos os números?"
        description="Todos os campos preenchidos nesta cartela serão apagados."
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
              onClick={handleClearAll}
              fullWidth
              className="sm:w-auto"
            >
              Limpar tudo
            </Button>
          </>
        }
      />
    </form>
  );
}
