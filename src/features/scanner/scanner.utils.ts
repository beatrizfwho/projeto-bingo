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
  const naturalW = sourceImage.naturalWidth || sourceImage.width;
  const naturalH = sourceImage.naturalHeight || sourceImage.height;

  // Phone photos are often 3000–4000 px wide while the warped card is ~1000 px.
  // Sampling the full-size photo directly would skip most pixels (aliasing,
  // jagged and noisy digits), so first let the browser downscale it with
  // proper filtering until the card is only slightly larger than the output.
  const quadW = Math.max(
    Math.hypot(
      (corners[1].x - corners[0].x) * naturalW,
      (corners[1].y - corners[0].y) * naturalH
    ),
    Math.hypot(
      (corners[2].x - corners[3].x) * naturalW,
      (corners[2].y - corners[3].y) * naturalH
    )
  );
  const quadH = Math.max(
    Math.hypot(
      (corners[3].x - corners[0].x) * naturalW,
      (corners[3].y - corners[0].y) * naturalH
    ),
    Math.hypot(
      (corners[2].x - corners[1].x) * naturalW,
      (corners[2].y - corners[1].y) * naturalH
    )
  );
  const downscale = Math.min(
    1,
    (1.25 * Math.max(outputWidth / Math.max(quadW, 1), outputHeight / Math.max(quadH, 1)))
  );
  const srcW = Math.max(1, Math.round(naturalW * downscale));
  const srcH = Math.max(1, Math.round(naturalH * downscale));

  const srcCanvas = document.createElement("canvas");
  srcCanvas.width = srcW;
  srcCanvas.height = srcH;
  const srcCtx = srcCanvas.getContext("2d");
  if (!srcCtx) {
    throw new Error("Não foi possível inicializar o Canvas para recorte.");
  }
  srcCtx.imageSmoothingEnabled = true;
  srcCtx.imageSmoothingQuality = "high";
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

export interface DigitBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface IsolatedDigits {
  /** 1 = ink of the number, 0 = background; same size as the input. */
  mask: Uint8Array;
  /** Tight bounding box around the kept components. */
  box: DigitBox;
}

/** Otsu's threshold over a grayscale buffer. */
export function otsuThreshold(gray: Uint8Array): number {
  const hist = new Array<number>(256).fill(0);
  for (let i = 0; i < gray.length; i += 1) hist[gray[i]] += 1;

  const total = gray.length;
  let sumAll = 0;
  for (let t = 0; t < 256; t += 1) sumAll += t * hist[t];

  let sumBg = 0;
  let weightBg = 0;
  let bestVariance = -1;
  let threshold = 127;

  for (let t = 0; t < 256; t += 1) {
    weightBg += hist[t];
    if (weightBg === 0) continue;
    const weightFg = total - weightBg;
    if (weightFg === 0) break;
    sumBg += t * hist[t];
    const meanBg = sumBg / weightBg;
    const meanFg = (sumAll - sumBg) / weightFg;
    const variance = weightBg * weightFg * (meanBg - meanFg) ** 2;
    if (variance > bestVariance) {
      bestVariance = variance;
      threshold = t;
    }
  }
  return threshold;
}

/**
 * Finds the printed number inside a grayscale cell crop and drops everything
 * else (grid lines, cell borders, neighbouring digits cut by the crop, dust).
 *
 * - Otsu binarisation, with automatic polarity (light digits on dark cells).
 * - 8-connected components; components touching the crop edge, tiny specks
 *   and line-like shapes are discarded.
 * - Of the rest, keeps the tallest glyph and those of similar height on the
 *   same line (the other digit of a two-digit number).
 *
 * Returns null when the cell has no readable ink.
 */
export function isolateCellDigits(
  gray: Uint8Array,
  width: number,
  height: number
): IsolatedDigits | null {
  const total = width * height;
  if (total === 0) return null;

  const threshold = otsuThreshold(gray);

  let darkCount = 0;
  let darkSum = 0;
  let lightSum = 0;
  for (let i = 0; i < total; i += 1) {
    if (gray[i] <= threshold) {
      darkCount += 1;
      darkSum += gray[i];
    } else {
      lightSum += gray[i];
    }
  }
  const lightCount = total - darkCount;
  if (darkCount === 0 || lightCount === 0) return null;
  // Too little contrast: blank cell or pure noise.
  if (lightSum / lightCount - darkSum / darkCount < 40) return null;

  // The number covers less of the cell than the background does.
  const inkIsDark = darkCount <= lightCount;
  const ink = new Uint8Array(total);
  for (let i = 0; i < total; i += 1) {
    const isDark = gray[i] <= threshold;
    ink[i] = isDark === inkIsDark ? 1 : 0;
  }

  interface Component {
    pixels: number[];
    minX: number;
    minY: number;
    maxX: number;
    maxY: number;
  }

  const visited = new Uint8Array(total);
  const components: Component[] = [];
  const stack: number[] = [];

  for (let start = 0; start < total; start += 1) {
    if (!ink[start] || visited[start]) continue;
    const comp: Component = {
      pixels: [],
      minX: width,
      minY: height,
      maxX: -1,
      maxY: -1,
    };
    visited[start] = 1;
    stack.push(start);
    while (stack.length > 0) {
      const p = stack.pop() as number;
      comp.pixels.push(p);
      const px = p % width;
      const py = (p - px) / width;
      if (px < comp.minX) comp.minX = px;
      if (px > comp.maxX) comp.maxX = px;
      if (py < comp.minY) comp.minY = py;
      if (py > comp.maxY) comp.maxY = py;
      for (let dy = -1; dy <= 1; dy += 1) {
        const ny = py + dy;
        if (ny < 0 || ny >= height) continue;
        for (let dx = -1; dx <= 1; dx += 1) {
          const nx = px + dx;
          if (nx < 0 || nx >= width) continue;
          const n = ny * width + nx;
          if (ink[n] && !visited[n]) {
            visited[n] = 1;
            stack.push(n);
          }
        }
      }
    }
    components.push(comp);
  }

  const candidates = components.filter((c) => {
    const w = c.maxX - c.minX + 1;
    const h = c.maxY - c.minY + 1;
    const touchesEdge =
      c.minX === 0 || c.minY === 0 || c.maxX === width - 1 || c.maxY === height - 1;
    if (touchesEdge) return false;
    if (c.pixels.length < total * 0.002) return false;
    if (w > width * 0.85 || h > height * 0.85) return false;
    if (h < height * 0.12) return false;
    return true;
  });
  if (candidates.length === 0) return null;

  // Anchor on the tallest glyph closest to the centre of the cell.
  const cx = width / 2;
  const cy = height / 2;
  const maxH = Math.max(...candidates.map((c) => c.maxY - c.minY + 1));
  const anchor = candidates
    .filter((c) => c.maxY - c.minY + 1 >= maxH * 0.8)
    .sort((a, b) => {
      const da = Math.hypot((a.minX + a.maxX) / 2 - cx, (a.minY + a.maxY) / 2 - cy);
      const db = Math.hypot((b.minX + b.maxX) / 2 - cx, (b.minY + b.maxY) / 2 - cy);
      return da - db;
    })[0];
  const anchorH = anchor.maxY - anchor.minY + 1;

  const kept = candidates.filter((c) => {
    if (c === anchor) return true;
    const h = c.maxY - c.minY + 1;
    if (h < anchorH * 0.5) return false;
    const overlap =
      Math.min(c.maxY, anchor.maxY) - Math.max(c.minY, anchor.minY) + 1;
    if (overlap < Math.min(h, anchorH) * 0.5) return false;
    // Must be next to the anchor (the other digit), not across the cell.
    const gap = Math.max(c.minX - anchor.maxX, anchor.minX - c.maxX);
    return gap < anchorH * 0.8;
  });

  const mask = new Uint8Array(total);
  const box = { minX: width, minY: height, maxX: -1, maxY: -1 };
  for (const c of kept) {
    for (const p of c.pixels) mask[p] = 1;
    box.minX = Math.min(box.minX, c.minX);
    box.minY = Math.min(box.minY, c.minY);
    box.maxX = Math.max(box.maxX, c.maxX);
    box.maxY = Math.max(box.maxY, c.maxY);
  }

  return {
    mask,
    box: {
      x: box.minX,
      y: box.minY,
      width: box.maxX - box.minX + 1,
      height: box.maxY - box.minY + 1,
    },
  };
}

/** Digit height, in pixels, handed to Tesseract (its sweet spot is ~30–60 px). */
const OCR_DIGIT_HEIGHT = 48;
const OCR_PADDING = 24;

/**
 * Pre-processes a single cell for OCR: isolates the number, crops it tightly
 * and redraws it black on white at a fixed height.
 * `ocrCanvas` is null when the cell has no readable ink.
 */
export function preprocessCellCanvas(
  sourceCanvas: HTMLCanvasElement,
  sx: number,
  sy: number,
  sw: number,
  sh: number
): { ocrCanvas: HTMLCanvasElement | null; thumbnailDataUrl: string } {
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

  const w = Math.max(1, Math.round(sw));
  const h = Math.max(1, Math.round(sh));
  const cropCanvas = document.createElement("canvas");
  cropCanvas.width = w;
  cropCanvas.height = h;
  const cropCtx = cropCanvas.getContext("2d");
  if (!cropCtx) {
    return { ocrCanvas: null, thumbnailDataUrl };
  }
  cropCtx.drawImage(sourceCanvas, sx, sy, sw, sh, 0, 0, w, h);
  const cropData = cropCtx.getImageData(0, 0, w, h).data;

  const gray = new Uint8Array(w * h);
  for (let i = 0; i < gray.length; i += 1) {
    const idx = i * 4;
    gray[i] = Math.round(
      0.299 * cropData[idx] + 0.587 * cropData[idx + 1] + 0.114 * cropData[idx + 2]
    );
  }

  const isolated = isolateCellDigits(gray, w, h);
  if (!isolated) {
    return { ocrCanvas: null, thumbnailDataUrl };
  }

  const { mask, box } = isolated;

  // Black-on-white bitmap of just the number.
  const glyphCanvas = document.createElement("canvas");
  glyphCanvas.width = box.width;
  glyphCanvas.height = box.height;
  const glyphCtx = glyphCanvas.getContext("2d");
  if (!glyphCtx) {
    return { ocrCanvas: null, thumbnailDataUrl };
  }
  const glyph = glyphCtx.createImageData(box.width, box.height);
  for (let y = 0; y < box.height; y += 1) {
    for (let x = 0; x < box.width; x += 1) {
      const v = mask[(box.y + y) * w + box.x + x] ? 0 : 255;
      const idx = (y * box.width + x) * 4;
      glyph.data[idx] = v;
      glyph.data[idx + 1] = v;
      glyph.data[idx + 2] = v;
      glyph.data[idx + 3] = 255;
    }
  }
  glyphCtx.putImageData(glyph, 0, 0);

  const scale = OCR_DIGIT_HEIGHT / box.height;
  const outW = Math.max(1, Math.round(box.width * scale));
  const ocrCanvas = document.createElement("canvas");
  ocrCanvas.width = outW + OCR_PADDING * 2;
  ocrCanvas.height = OCR_DIGIT_HEIGHT + OCR_PADDING * 2;
  const ctx = ocrCanvas.getContext("2d");
  if (!ctx) {
    return { ocrCanvas: null, thumbnailDataUrl };
  }
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, ocrCanvas.width, ocrCanvas.height);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(glyphCanvas, OCR_PADDING, OCR_PADDING, outW, OCR_DIGIT_HEIGHT);

  return { ocrCanvas, thumbnailDataUrl };
}
