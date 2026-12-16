import { createWorker, PSM } from "tesseract.js";
import {
  GRID_SIZE,
  cellKey,
  createEmptyGrid,
  isFreeCell,
} from "@/features/cards/card.utils";
import {
  parseOcrNumber,
  postValidateScannedGrid,
  preprocessCellCanvas,
  warpPerspectiveToCanvas,
  type QuadCorners,
  type ScanPostValidationResult,
} from "./scanner.utils";

export interface ScanProgressInfo {
  completedCells: number;
  totalCells: number;
  stage: "preparing" | "loading_ocr" | "reading" | "done";
}

export interface ScanCardOptions {
  image: HTMLImageElement;
  corners: QuadCorners;
  hasHeader: boolean;
  onProgress?: (info: ScanProgressInfo) => void;
  signal?: AbortSignal;
}

export interface ScanCardOutput {
  validation: ScanPostValidationResult;
}

export async function scanBingoCardImage({
  image,
  corners,
  hasHeader,
  onProgress,
  signal,
}: ScanCardOptions): Promise<ScanCardOutput> {
  const totalCells = 24;
  onProgress?.({ completedCells: 0, totalCells, stage: "preparing" });

  // 200 px per cell: enough resolution for small printed numbers.
  const outWidth = 1000;
  const outHeight = hasHeader ? 1200 : 1000;
  const warpedCanvas = warpPerspectiveToCanvas(
    image,
    corners,
    outWidth,
    outHeight
  );

  if (signal?.aborted) {
    throw new DOMException("Leitura cancelada pelo usuário.", "AbortError");
  }

  onProgress?.({ completedCells: 0, totalCells, stage: "loading_ocr" });

  let worker: Awaited<ReturnType<typeof createWorker>> | null = null;
  const rawGrid = createEmptyGrid();
  const confidences: Record<string, number> = {};
  const thumbnails: Record<string, string> = {};

  try {
    worker = await createWorker("eng");
    await worker.setParameters({
      tessedit_char_whitelist: "0123456789",
      // SINGLE_WORD tends to drop a leading "1" ("17" -> "7"); SINGLE_LINE keeps it.
      tessedit_pageseg_mode: PSM.SINGLE_LINE,
    });

    const totalRows = hasHeader ? GRID_SIZE + 1 : GRID_SIZE;
    const cellW = outWidth / GRID_SIZE;
    const cellH = outHeight / totalRows;
    // Small inset: the digit isolation step discards grid lines itself, and a
    // wide inset would cut off numbers when the corners are slightly off.
    const insetX = cellW * 0.05;
    const insetY = cellH * 0.05;

    let completedCells = 0;

    for (let row = 0; row < GRID_SIZE; row += 1) {
      for (let col = 0; col < GRID_SIZE; col += 1) {
        if (signal?.aborted) {
          throw new DOMException(
            "Leitura cancelada pelo usuário.",
            "AbortError"
          );
        }

        const key = cellKey(row, col);
        const gridRowOffset = hasHeader ? row + 1 : row;
        const sx = col * cellW + insetX;
        const sy = gridRowOffset * cellH + insetY;
        const sw = cellW - insetX * 2;
        const sh = cellH - insetY * 2;

        if (isFreeCell(row, col)) {
          rawGrid[row][col] = null;
          continue;
        }

        const { ocrCanvas, thumbnailDataUrl } = preprocessCellCanvas(
          warpedCanvas,
          sx,
          sy,
          sw,
          sh
        );
        thumbnails[key] = thumbnailDataUrl;

        if (ocrCanvas) {
          const { data } = await worker.recognize(ocrCanvas);
          rawGrid[row][col] = parseOcrNumber(data.text);
          confidences[key] = data.confidence;
        } else {
          rawGrid[row][col] = null;
        }

        completedCells += 1;
        onProgress?.({
          completedCells,
          totalCells,
          stage: "reading",
        });
      }
    }

    onProgress?.({ completedCells: totalCells, totalCells, stage: "done" });

    return {
      validation: postValidateScannedGrid(rawGrid, confidences, thumbnails),
    };
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") {
      throw error;
    }
    throw new Error(
      "Não foi possível carregar ou executar o leitor de números. Verifique sua conexão ou preencha manualmente."
    );
  } finally {
    if (worker) {
      await worker.terminate().catch(() => {});
    }
  }
}
