import type { BingoGrid } from "@/features/cards/card.types";
import {
  BINGO_COLUMNS,
  GRID_SIZE,
  cellKey,
  createEmptyGrid,
  isFreeCell,
  isNumberInColumnRange,
} from "@/features/cards/card.utils";

export interface NormalizedPoint {
  x: number; // 0..1 relative to image width
  y: number; // 0..1 relative to image height
}

/** Order: Top-Left, Top-Right, Bottom-Right, Bottom-Left */
export type QuadCorners = [
  NormalizedPoint,
  NormalizedPoint,
  NormalizedPoint,
  NormalizedPoint,
];

export type UncertainReason = "empty" | "out_of_range" | "duplicate" | "low_confidence";

export interface ScannedCellMeta {
  row: number;
  col: number;
  value: number | null;
  uncertain: boolean;
  reason?: UncertainReason;
  confidence?: number;
  thumbnailDataUrl?: string;
}

export interface ScanPostValidationResult {
  grid: BingoGrid;
  cells: Record<string, ScannedCellMeta>;
  uncertainCount: number;
}

export const DEFAULT_CORNERS: QuadCorners = [
  { x: 0.08, y: 0.08 },
  { x: 0.92, y: 0.08 },
  { x: 0.92, y: 0.92 },
  { x: 0.08, y: 0.92 },
];

export function parseOcrNumber(rawText: string): number | null {
  const digits = rawText.replace(/\D/g, "");
  if (!digits) return null;
  const candidate = digits.slice(0, 2);
  const parsed = Number.parseInt(candidate, 10);
  if (Number.isNaN(parsed) || parsed <= 0 || parsed > 99) {
    return null;
  }
  return parsed;
}

/**
 * Post-validates a raw 5x5 OCR grid using 75-ball Bingo rules:
 * - Out-of-range numbers for their column are flagged as uncertain.
 * - Duplicate numbers flag all occurrences as uncertain.
 * - Empty/unreadable cells are flagged as uncertain and left null.
 * - Center cell [2][2] is always FREE (null, not uncertain).
 */
export function postValidateScannedGrid(
  rawGrid: BingoGrid,
  confidences?: Record<string, number>,
  thumbnails?: Record<string, string>
): ScanPostValidationResult {
  const grid = createEmptyGrid();
  const cells: Record<string, ScannedCellMeta> = {};
  const occurrences = new Map<number, { row: number; col: number }[]>();

  for (let row = 0; row < GRID_SIZE; row += 1) {
    for (let col = 0; col < GRID_SIZE; col += 1) {
      const key = cellKey(row, col);
      const thumbnailDataUrl = thumbnails?.[key];
      const confidence = confidences?.[key];

      if (isFreeCell(row, col)) {
        grid[row][col] = null;
        cells[key] = {
          row,
          col,
          value: null,
          uncertain: false,
          thumbnailDataUrl,
        };
        continue;
      }

      const rawValue = rawGrid[row]?.[col] ?? null;

      if (rawValue === null || !Number.isInteger(rawValue)) {
        grid[row][col] = null;
        cells[key] = {
          row,
          col,
          value: null,
          uncertain: true,
          reason: "empty",
          confidence,
          thumbnailDataUrl,
        };
        continue;
      }

      grid[row][col] = rawValue;

      if (!isNumberInColumnRange(rawValue, col)) {
        cells[key] = {
          row,
          col,
          value: rawValue,
          uncertain: true,
          reason: "out_of_range",
          confidence,
          thumbnailDataUrl,
        };
        continue;
      }

      const list = occurrences.get(rawValue) ?? [];
      list.push({ row, col });
      occurrences.set(rawValue, list);

      const lowConf = typeof confidence === "number" && confidence < 55;
      cells[key] = {
        row,
        col,
        value: rawValue,
        uncertain: lowConf,
        reason: lowConf ? "low_confidence" : undefined,
        confidence,
        thumbnailDataUrl,
      };
    }
  }

  for (const [, positions] of occurrences.entries()) {
    if (positions.length > 1) {
      for (const pos of positions) {
        const key = cellKey(pos.row, pos.col);
        cells[key] = {
          ...cells[key],
          uncertain: true,
          reason: "duplicate",
        };
      }
    }
  }

  const uncertainCount = Object.values(cells).filter((c) => c.uncertain).length;
  return { grid, cells, uncertainCount };
}

/**
 * Extracts only valid, non-duplicate numbers for falling back to manual entry.
 */
export function extractValidNumbersForManualFallback(
  result: ScanPostValidationResult
): BingoGrid {
  const safeGrid = createEmptyGrid();
  for (let row = 0; row < GRID_SIZE; row += 1) {
    for (let col = 0; col < GRID_SIZE; col += 1) {
      if (isFreeCell(row, col)) continue;
      const meta = result.cells[cellKey(row, col)];
      if (
        meta &&
        meta.value !== null &&
        meta.reason !== "out_of_range" &&
        meta.reason !== "duplicate" &&
        isNumberInColumnRange(meta.value, col)
      ) {
        safeGrid[row][col] = meta.value;
      }
    }
  }
  return safeGrid;
}

export function getUncertainReasonLabel(
  reason: UncertainReason | undefined,
  col: number
): string {
  const colCfg = BINGO_COLUMNS[col];
  switch (reason) {
    case "empty":
      return "Não foi possível ler este número.";
    case "out_of_range":
      return `Fora do intervalo da coluna ${colCfg.letter} (${colCfg.min}–${colCfg.max}).`;
    case "duplicate":
      return "Número repetido em outra célula.";
    case "low_confidence":
      return "Leitura com baixa confiança — confira o número.";
    default:
      return "Confira este número.";
  }
}

/**
 * Solves an 8x8 linear system Ax = b via Gaussian elimination with partial pivoting.
 * Used to compute the 3x3 homography matrix mapping destination rectangle -> source quad.
 */
function solveLinearSystem8(A: number[][], b: number[]): number[] {
  const n = 8;
  const M = A.map((row, i) => [...row, b[i]]);

  for (let col = 0; col < n; col += 1) {
    let pivotRow = col;
    for (let r = col + 1; r < n; r += 1) {
      if (Math.abs(M[r][col]) > Math.abs(M[pivotRow][col])) {
        pivotRow = r;
      }
    }
    const temp = M[col];
    M[col] = M[pivotRow];
    M[pivotRow] = temp;

    const pivot = M[col][col];
    if (Math.abs(pivot) < 1e-10) {
      return [1, 0, 0, 0, 1, 0, 0, 0];
    }

    for (let c = col; c <= n; c += 1) {
      M[col][c] /= pivot;
    }

    for (let r = 0; r < n; r += 1) {
      if (r === col) continue;
      const factor = M[r][col];
      for (let c = col; c <= n; c += 1) {
        M[r][c] -= factor * M[col][c];
      }
    }
  }

  return M.map((row) => row[n]);
}

function computeHomographyDstToSrc(
  dstW: number,
  dstH: number,
  srcPts: [
    { x: number; y: number },
    { x: number; y: number },
    { x: number; y: number },
    { x: number; y: number },
  ]
): number[] {
  const dstPts = [
    { x: 0, y: 0 },
    { x: dstW, y: 0 },
    { x: dstW, y: dstH },
    { x: 0, y: dstH },
  ];

  const A: number[][] = [];
  const b: number[] = [];

  for (let i = 0; i < 4; i += 1) {
    const { x, y } = dstPts[i];
    const { x: u, y: v } = srcPts[i];
    A.push([x, y, 1, 0, 0, 0, -u * x, -u * y]);
    b.push(u);
    A.push([0, 0, 0, x, y, 1, -v * x, -v * y]);
    b.push(v);
  }

  const h = solveLinearSystem8(A, b);
  return [h[0], h[1], h[2], h[3], h[4], h[5], h[6], h[7], 1];
}

/**
 * Applies perspective correction from a user-selected 4-corner quad to a flat rectangle.
 */
export function warpPerspectiveToCanvas(
  sourceImage: HTMLImageElement,
  corners: QuadCorners,
  outputWidth = 750,
  outputHeight = 750
): HTMLCanvasElement {
  const srcCanvas = document.createElement("canvas");
  const srcW = sourceImage.naturalWidth || sourceImage.width;
  const srcH = sourceImage.naturalHeight || sourceImage.height;
  srcCanvas.width = srcW;
  srcCanvas.height = srcH;
  const srcCtx = srcCanvas.getContext("2d");
  if (!srcCtx) {
    throw new Error("Não foi possível inicializar o Canvas para recorte.");
  }
  srcCtx.drawImage(sourceImage, 0, 0, srcW, srcH);
  const srcData = srcCtx.getImageData(0, 0, srcW, srcH).data;

  const dstCanvas = document.createElement("canvas");
  dstCanvas.width = outputWidth;
  dstCanvas.height = outputHeight;
  const dstCtx = dstCanvas.getContext("2d");
  if (!dstCtx) {
    throw new Error("Não foi possível criar a imagem corrigida.");
  }
  const dstImg = dstCtx.createImageData(outputWidth, outputHeight);
  const dstData = dstImg.data;

  const srcPts: [
    { x: number; y: number },
    { x: number; y: number },
    { x: number; y: number },
    { x: number; y: number },
  ] = [
    { x: corners[0].x * srcW, y: corners[0].y * srcH },
    { x: corners[1].x * srcW, y: corners[1].y * srcH },
    { x: corners[2].x * srcW, y: corners[2].y * srcH },
    { x: corners[3].x * srcW, y: corners[3].y * srcH },
  ];

  const H = computeHomographyDstToSrc(outputWidth, outputHeight, srcPts);

  for (let y = 0; y < outputHeight; y += 1) {
    for (let x = 0; x < outputWidth; x += 1) {
      const denom = H[6] * x + H[7] * y + H[8];
      const sx = (H[0] * x + H[1] * y + H[2]) / denom;
      const sy = (H[3] * x + H[4] * y + H[5]) / denom;

      const dstIdx = (y * outputWidth + x) * 4;
      const x0 = Math.floor(sx);
      const y0 = Math.floor(sy);

      if (x0 >= 0 && x0 < srcW - 1 && y0 >= 0 && y0 < srcH - 1) {
        const dx = sx - x0;
        const dy = sy - y0;
        const i00 = (y0 * srcW + x0) * 4;
        const i10 = i00 + 4;
        const i01 = i00 + srcW * 4;
        const i11 = i01 + 4;

        for (let ch = 0; ch < 3; ch += 1) {
          const top = srcData[i00 + ch] * (1 - dx) + srcData[i10 + ch] * dx;
          const bot = srcData[i01 + ch] * (1 - dx) + srcData[i11 + ch] * dx;
          dstData[dstIdx + ch] = Math.round(top * (1 - dy) + bot * dy);
        }
        dstData[dstIdx + 3] = 255;
      } else {
        dstData[dstIdx] = 255;
        dstData[dstIdx + 1] = 255;
        dstData[dstIdx + 2] = 255;
        dstData[dstIdx + 3] = 255;
      }
    }
  }

  dstCtx.putImageData(dstImg, 0, 0);
  return dstCanvas;
}

/**
 * Pre-processes a single cell canvas for OCR:
 * grayscale -> contrast stretch -> adaptive thresholding via integral image.
 */
export function preprocessCellCanvas(
  sourceCanvas: HTMLCanvasElement,
  sx: number,
  sy: number,
  sw: number,
  sh: number
): { ocrCanvas: HTMLCanvasElement; thumbnailDataUrl: string } {
  const targetSize = 140;

  // Color/clean thumbnail for user review
  const thumbCanvas = document.createElement("canvas");
  thumbCanvas.width = 96;
  thumbCanvas.height = 96;
  const thumbCtx = thumbCanvas.getContext("2d");
  if (thumbCtx) {
    thumbCtx.fillStyle = "#ffffff";
    thumbCtx.fillRect(0, 0, 96, 96);
    thumbCtx.drawImage(sourceCanvas, sx, sy, sw, sh, 0, 0, 96, 96);
  }
  const thumbnailDataUrl = thumbCanvas.toDataURL("image/jpeg", 0.78);

  // Preprocessed canvas for Tesseract with white padding border
  const pad = 16;
  const inner = targetSize - pad * 2;
  const ocrCanvas = document.createElement("canvas");
  ocrCanvas.width = targetSize;
  ocrCanvas.height = targetSize;
  const ctx = ocrCanvas.getContext("2d");
  if (!ctx) {
    return { ocrCanvas, thumbnailDataUrl };
  }

  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, targetSize, targetSize);
  ctx.drawImage(sourceCanvas, sx, sy, sw, sh, pad, pad, inner, inner);

  const img = ctx.getImageData(0, 0, targetSize, targetSize);
  const data = img.data;
  const totalPixels = targetSize * targetSize;
  const gray = new Uint8Array(totalPixels);

  let minVal = 255;
  let maxVal = 0;

  for (let i = 0; i < totalPixels; i += 1) {
    const idx = i * 4;
    const lum = Math.round(
      0.299 * data[idx] + 0.587 * data[idx + 1] + 0.114 * data[idx + 2]
    );
    gray[i] = lum;
    if (lum < minVal) minVal = lum;
    if (lum > maxVal) maxVal = lum;
  }

  // Contrast normalization
  const range = Math.max(1, maxVal - minVal);
  for (let i = 0; i < totalPixels; i += 1) {
    gray[i] = Math.round(((gray[i] - minVal) * 255) / range);
  }

  // Build integral image for fast local adaptive thresholding
  const w = targetSize;
  const h = targetSize;
  const integral = new Int32Array((w + 1) * (h + 1));

  for (let y = 1; y <= h; y += 1) {
    let rowSum = 0;
    for (let x = 1; x <= w; x += 1) {
      rowSum += gray[(y - 1) * w + (x - 1)];
      integral[y * (w + 1) + x] = integral[(y - 1) * (w + 1) + x] + rowSum;
    }
  }

  const radius = 14;
  const bias = 14;

  for (let y = 0; y < h; y += 1) {
    const y1 = Math.max(0, y - radius);
    const y2 = Math.min(h - 1, y + radius);
    for (let x = 0; x < w; x += 1) {
      const x1 = Math.max(0, x - radius);
      const x2 = Math.min(w - 1, x + radius);
      const count = (x2 - x1 + 1) * (y2 - y1 + 1);
      const sum =
        integral[(y2 + 1) * (w + 1) + (x2 + 1)] -
        integral[y1 * (w + 1) + (x2 + 1)] -
        integral[(y2 + 1) * (w + 1) + x1] +
        integral[y1 * (w + 1) + x1];
      const localMean = sum / count;
      const pixel = gray[y * w + x];
      const bw = pixel < localMean - bias ? 0 : 255;

      const idx = (y * w + x) * 4;
      data[idx] = bw;
      data[idx + 1] = bw;
      data[idx + 2] = bw;
      data[idx + 3] = 255;
    }
  }

  ctx.putImageData(img, 0, 0);
  return { ocrCanvas, thumbnailDataUrl };
}
