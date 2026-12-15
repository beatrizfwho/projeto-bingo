"use client";

import { useMemo, useState } from "react";
import { Camera, Check } from "lucide-react";
import type { BingoCard, BingoGrid } from "@/features/cards/card.types";
import {
  BINGO_COLUMNS,
  GRID_SIZE,
  cellKey,
  cloneGrid,
  findDuplicateCard,
  getColumnNumbers,
  isFreeCell,
  validateCardGrid,
} from "@/features/cards/card.utils";
import type { ScanPostValidationResult } from "@/features/scanner/scanner.utils";
import { BingoCardBoard } from "@/components/bingo/BingoCard";
import { FreeMascot } from "@/components/bingo/FreeMascot";
import { ScreenBar, screenBarButton } from "@/components/layout/ScreenBar";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { cn } from "@/lib/utils";

export interface ScanReviewProps {
  scanResult: ScanPostValidationResult;
  existingCards: BingoCard[];
  initialName: string;
  onStart: (data: { name: string; numbers: BingoGrid }) => void;
  onRescan: () => void;
}

interface CellPosition {
  row: number;
  col: number;
}

/** Ordem de leitura da cartela, sem a casa livre. */
const CELLS: CellPosition[] = Array.from(
  { length: GRID_SIZE * GRID_SIZE },
  (_, i) => ({ row: Math.floor(i / GRID_SIZE), col: i % GRID_SIZE })
).filter(({ row, col }) => !isFreeCell(row, col));

const NO_KEYS = new Set<string>();

export function ScanReview({
  scanResult,
  existingCards,
  initialName,
  onStart,
  onRescan,
}: ScanReviewProps) {
  const [step, setStep] = useState<"review" | "ready">("review");
  const [name, setName] = useState(initialName);
  const [grid, setGrid] = useState<BingoGrid>(() => cloneGrid(scanResult.grid));
  const [checked, setChecked] = useState<Set<string>>(() => new Set());
  const [duplicateModalCard, setDuplicateModalCard] = useState<BingoCard | null>(
    null
  );

  const validation = useMemo(() => validateCardGrid(grid), [grid]);

  const needsReview = (
    { row, col }: CellPosition,
    errors = validation.cellErrors,
    done = checked
  ) => {
    const key = cellKey(row, col);
    return (
      Boolean(errors[key]) ||
      (Boolean(scanResult.cells[key]?.uncertain) && !done.has(key))
    );
  };

  const [selected, setSelected] = useState<CellPosition>(
    () => CELLS.find((cell) => needsReview(cell)) ?? CELLS[0]
  );

  const pendingCount = CELLS.filter((cell) => needsReview(cell)).length;
  const column = BINGO_COLUMNS[selected.col];
  const selectedValue = grid[selected.row][selected.col];
  const columnValues = grid.map((row) => row[selected.col]);

  const handlePick = (num: number) => {
    const next = cloneGrid(grid);
    // Se o número já estava em outra casa da coluna, ele muda de lugar
    for (const row of next) {
      if (row[selected.col] === num) row[selected.col] = null;
    }
    next[selected.row][selected.col] = num;

    const done = new Set(checked).add(cellKey(selected.row, selected.col));
    const { cellErrors } = validateCardGrid(next);
    setGrid(next);
    setChecked(done);

    const from = CELLS.findIndex(
      (cell) => cell.row === selected.row && cell.col === selected.col
    );
    const upcoming = [...CELLS.slice(from + 1), ...CELLS.slice(0, from)].find(
      (cell) => needsReview(cell, cellErrors, done)
    );
    if (upcoming) setSelected(upcoming);
  };

  const handleAdvance = () => {
    const invalid = CELLS.find(
      ({ row, col }) => validation.cellErrors[cellKey(row, col)]
    );
    if (invalid) {
      setSelected(invalid);
      return;
    }
    setStep("ready");
  };

  const start = () =>
    onStart({ name: name.trim() || initialName, numbers: cloneGrid(grid) });

  const handleStart = (event: React.FormEvent) => {
    event.preventDefault();
    const duplicate = findDuplicateCard(existingCards, grid);
    if (duplicate) {
      setDuplicateModalCard(duplicate);
      return;
    }
    start();
  };

  if (step === "ready") {
    return (
      <form
        onSubmit={handleStart}
        className="mx-auto flex min-h-[calc(100dvh-2.5rem)] w-full max-w-lg flex-col gap-3"
      >
        <ScreenBar
          title="Tudo certo?"
          backLabel="Voltar para corrigir números"
          onBack={() => setStep("review")}
        />

        <label className="my-auto flex h-16 shrink-0 items-center gap-3 text-base font-bold text-ink">
          Nome
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={initialName}
            maxLength={48}
            className="h-12 min-w-0 flex-1 border-2 border-ink bg-paper-card px-3 text-lg font-bold text-ink focus:ring-2 focus:ring-riso-blue focus:outline-none"
          />
        </label>

        <BingoCardBoard
          numbers={grid}
          markedNumbers={[]}
          completedCellKeys={NO_KEYS}
          lastMarked={null}
        />

        <Button type="submit" size="lg" fullWidth className="mt-auto">
          <Check className="h-5 w-5 stroke-[3]" aria-hidden="true" />
          Conferido, começar!
        </Button>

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
                start();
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

  return (
    <div className="mx-auto flex min-h-[calc(100dvh-2.5rem)] w-full max-w-lg flex-col gap-2.5">
      <ScreenBar
        title="Confira"
        backLabel="Tirar outra foto"
        onBack={onRescan}
        action={
          <button
            type="button"
            onClick={onRescan}
            aria-label="Tirar outra foto"
            className={screenBarButton}
          >
            <Camera className="h-6 w-6" aria-hidden="true" />
          </button>
        }
      />

      <p
        aria-live="polite"
        className={cn(
          "cut inked px-3 py-3 text-center font-display text-xl leading-none",
          pendingCount > 0
            ? "bg-riso-yellow text-ink"
            : "bg-riso-green text-paper-card"
        )}
      >
        {pendingCount > 0
          ? `${pendingCount === 1 ? "Falta 1 casa" : `Faltam ${pendingCount} casas`} pra conferir`
          : "Tudo conferido!"}
      </p>

      <div className="print-sheet p-3">
        <div className="grid grid-cols-5 gap-x-1.5 pb-1 text-center font-display text-2xl leading-none text-ink">
          {BINGO_COLUMNS.map((col) => (
            <span
              key={col.letter}
              className={cn(col.index === selected.col && "text-riso-blue")}
            >
              {col.letter}
            </span>
          ))}
        </div>

        <div className="grid auto-rows-[clamp(2.5rem,calc((100dvh-28.5rem)/5),4rem)] grid-cols-5 gap-1.5">
          {grid.map((cells, row) =>
            cells.map((value, col) => {
              const key = cellKey(row, col);
              if (isFreeCell(row, col)) {
                return (
                  <div
                    key={key}
                    role="img"
                    aria-label="Casa livre"
                    className="inked flex items-center justify-center bg-riso-yellow"
                  >
                    <FreeMascot className="h-[92%] w-[92%]" />
                  </div>
                );
              }

              const pending = needsReview({ row, col });
              const isSelected = selected.row === row && selected.col === col;

              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setSelected({ row, col })}
                  aria-pressed={isSelected}
                  aria-label={`${BINGO_COLUMNS[col].letter}, linha ${row + 1}: ${value ?? "vazio"}${pending ? ", conferir" : ""}`}
                  className={cn(
                    "flex cursor-pointer items-center justify-center border-2 font-display text-3xl leading-none text-ink",
                    pending
                      ? "border-dashed border-riso-red bg-riso-pink/50"
                      : "border-ink/30",
                    isSelected &&
                      "border-solid border-riso-blue outline-2 outline-riso-blue"
                  )}
                >
                  {value ?? "?"}
                </button>
              );
            })
          )}
        </div>
      </div>

      {/* Números da coluna escolhida: preenche sem abrir o teclado */}
      <div
        role="group"
        aria-label={`Números da coluna ${column.letter}`}
        className="grid grid-cols-5 gap-1.5 [@media(max-height:640px)]:grid-cols-8"
      >
        {getColumnNumbers(selected.col).map((num) => {
          const isCurrent = num === selectedValue;
          return (
            <button
              key={num}
              type="button"
              onClick={() => handlePick(num)}
              aria-pressed={isCurrent}
              className={cn(
                "inked cut min-h-11 cursor-pointer font-display text-2xl leading-none focus-visible:outline-2 focus-visible:outline-riso-blue",
                isCurrent
                  ? "bg-riso-blue text-paper-card"
                  : columnValues.includes(num)
                    ? "bg-paper-aged text-ink/45"
                    : "bg-paper-card text-ink"
              )}
            >
              {num}
            </button>
          );
        })}
      </div>

      <Button size="lg" fullWidth onClick={handleAdvance} className="mt-auto">
        Avançar
      </Button>
    </div>
  );
}
