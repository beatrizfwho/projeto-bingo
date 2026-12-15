"use client";

import { useCallback, useRef, useState } from "react";
import { Check, RefreshCw, RotateCcw } from "lucide-react";
import {
  DEFAULT_CORNERS,
  type NormalizedPoint,
  type QuadCorners,
} from "@/features/scanner/scanner.utils";
import { Button } from "@/components/ui/Button";

export interface CornerAdjusterProps {
  imageUrl: string;
  imageWidth: number;
  imageHeight: number;
  initialCorners?: QuadCorners;
  initialHasHeader?: boolean;
  onConfirm: (corners: QuadCorners, hasHeader: boolean) => void;
  onChangeImage: () => void;
}

const CORNER_LABELS = [
  "Canto superior esquerdo",
  "Canto superior direito",
  "Canto inferior direito",
  "Canto inferior esquerdo",
] as const;

function clamp(value: number, min = 0.01, max = 0.99): number {
  return Math.min(max, Math.max(min, value));
}

function lerpPoint(
  a: NormalizedPoint,
  b: NormalizedPoint,
  t: number
): NormalizedPoint {
  return {
    x: a.x + (b.x - a.x) * t,
    y: a.y + (b.y - a.y) * t,
  };
}

export function CornerAdjuster({
  imageUrl,
  imageWidth,
  imageHeight,
  initialCorners = DEFAULT_CORNERS,
  initialHasHeader = true,
  onConfirm,
  onChangeImage,
}: CornerAdjusterProps) {
  const [corners, setCorners] = useState<QuadCorners>(initialCorners);
  const [hasHeader, setHasHeader] = useState(initialHasHeader);
  const [draggingIndex, setDraggingIndex] = useState<number | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const updateCornerFromClientPos = useCallback(
    (index: number, clientX: number, clientY: number) => {
      const rect = containerRef.current?.getBoundingClientRect();
      if (!rect || rect.width === 0 || rect.height === 0) return;

      const nx = clamp((clientX - rect.left) / rect.width);
      const ny = clamp((clientY - rect.top) / rect.height);

      setCorners((prev) => {
        const next: QuadCorners = [
          { ...prev[0] },
          { ...prev[1] },
          { ...prev[2] },
          { ...prev[3] },
        ];
        next[index] = { x: nx, y: ny };
        return next;
      });
    },
    []
  );

  const handlePointerDown = (
    index: number,
    event: React.PointerEvent<HTMLButtonElement>
  ) => {
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    setDraggingIndex(index);
  };

  const handlePointerMove = (
    index: number,
    event: React.PointerEvent<HTMLButtonElement>
  ) => {
    if (draggingIndex !== index) return;
    event.preventDefault();
    updateCornerFromClientPos(index, event.clientX, event.clientY);
  };

  const handlePointerUp = (event: React.PointerEvent<HTMLButtonElement>) => {
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    setDraggingIndex(null);
  };

  const totalRows = hasHeader ? 6 : 5;
  const polygonPoints = corners
    .map((p) => `${(p.x * 100).toFixed(2)},${(p.y * 100).toFixed(2)}`)
    .join(" ");

  const horizontalLines: {
    x1: number;
    y1: number;
    x2: number;
    y2: number;
    isHeaderSep: boolean;
  }[] = [];
  for (let r = 1; r < totalRows; r += 1) {
    const t = r / totalRows;
    const left = lerpPoint(corners[0], corners[3], t);
    const right = lerpPoint(corners[1], corners[2], t);
    horizontalLines.push({
      x1: left.x * 100,
      y1: left.y * 100,
      x2: right.x * 100,
      y2: right.y * 100,
      isHeaderSep: hasHeader && r === 1,
    });
  }

  const verticalLines: { x1: number; y1: number; x2: number; y2: number }[] = [];
  for (let c = 1; c < 5; c += 1) {
    const t = c / 5;
    const top = lerpPoint(corners[0], corners[1], t);
    const bottom = lerpPoint(corners[3], corners[2], t);
    verticalLines.push({
      x1: top.x * 100,
      y1: top.y * 100,
      x2: bottom.x * 100,
      y2: bottom.y * 100,
    });
  }

  return (
    <div className="space-y-4">
      <div className="print-sheet rounded-2xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-dashed border-ink/20 pb-3">
          <div>
            <h2 className="font-display text-base sm:text-lg uppercase text-ink">
              Ajuste os 4 cantos da grade
            </h2>
            <p className="text-xs sm:text-sm text-ink-soft">
              Arraste os pinos vermelhos até os cantos externos da cartela.
            </p>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setCorners(DEFAULT_CORNERS)}
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            Resetar
          </Button>
        </div>

        {/* Interactive Image + Quad Overlay */}
        <div className="flex justify-center">
          <div
            ref={containerRef}
            className="relative w-full max-w-md overflow-hidden rounded-xl border-2 border-ink bg-paper-aged select-none touch-none"
            style={{
              aspectRatio: `${imageWidth} / ${imageHeight}`,
            }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={imageUrl}
              alt="Foto da cartela selecionada para enquadramento"
              draggable={false}
              className="h-full w-full object-contain pointer-events-none"
            />

            <svg
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
              className="pointer-events-none absolute inset-0 h-full w-full"
              aria-hidden="true"
            >
              <polygon
                points={polygonPoints}
                fill="rgba(30, 77, 183, 0.14)"
                stroke="#1E4DB7"
                strokeWidth="0.9"
              />
              {horizontalLines.map((line, i) => (
                <line
                  key={`h-${i}`}
                  x1={line.x1}
                  y1={line.y1}
                  x2={line.x2}
                  y2={line.y2}
                  stroke={line.isHeaderSep ? "#F4C430" : "rgba(255, 255, 255, 0.9)"}
                  strokeWidth={line.isHeaderSep ? "0.95" : "0.45"}
                  strokeDasharray={line.isHeaderSep ? undefined : "1.5 1.5"}
                />
              ))}
              {verticalLines.map((line, i) => (
                <line
                  key={`v-${i}`}
                  x1={line.x1}
                  y1={line.y1}
                  x2={line.x2}
                  y2={line.y2}
                  stroke="rgba(255, 255, 255, 0.9)"
                  strokeWidth="0.45"
                  strokeDasharray="1.5 1.5"
                />
              ))}
            </svg>

            {corners.map((point, index) => (
              <button
                key={CORNER_LABELS[index]}
                type="button"
                aria-label={CORNER_LABELS[index]}
                onPointerDown={(e) => handlePointerDown(index, e)}
                onPointerMove={(e) => handlePointerMove(index, e)}
                onPointerUp={handlePointerUp}
                onPointerCancel={handlePointerUp}
                style={{
                  left: `${point.x * 100}%`,
                  top: `${point.y * 100}%`,
                }}
                className="absolute -translate-x-1/2 -translate-y-1/2 flex h-11 w-11 items-center justify-center rounded-full touch-none cursor-grab active:cursor-grabbing focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-riso-yellow"
              >
                <span className="h-6 w-6 rounded-full bg-riso-red border-2 border-paper-card shadow-[2px_2px_0_#1a1816]" />
              </button>
            ))}
          </div>
        </div>

        {/* Header row toggle */}
        <label className="flex min-h-12 items-center justify-between gap-3 rounded-xl border-2 border-ink bg-paper px-4 py-3 cursor-pointer">
          <div>
            <span className="block text-sm font-bold text-ink">
              A cartela tem cabeçalho “B I N G O” dentro do recorte
            </span>
            <span className="block text-xs text-ink-soft">
              Ative se a primeira linha enquadrada contém as letras B, I, N, G e O.
            </span>
          </div>
          <input
            type="checkbox"
            checked={hasHeader}
            onChange={(e) => setHasHeader(e.target.checked)}
            className="h-5 w-5 shrink-0 accent-riso-blue rounded cursor-pointer"
          />
        </label>
      </div>

      {/* Actions */}
      <div className="flex flex-col-reverse sm:flex-row sm:justify-between gap-2.5">
        <Button
          variant="secondary"
          size="lg"
          onClick={onChangeImage}
          fullWidth
          className="sm:w-auto"
        >
          <RefreshCw className="h-4 w-4" aria-hidden="true" />
          Trocar foto
        </Button>

        <Button
          variant="primary"
          size="lg"
          onClick={() => onConfirm(corners, hasHeader)}
          fullWidth
          className="sm:w-auto"
        >
          <Check className="h-5 w-5" aria-hidden="true" />
          Ler números
        </Button>
      </div>
    </div>
  );
}
