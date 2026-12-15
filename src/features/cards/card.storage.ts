import { generateId } from "@/lib/utils";
import type {
  BingoCard,
  BingoGrid,
  StorageOperationResult,
} from "./card.types";
import {
  cloneGrid,
  getCardNumbersSet,
  validateCardGrid,
} from "./card.utils";

export const CARDS_STORAGE_KEY = "bingo:v1:cards";
export const CARDS_CHANGED_EVENT = "bingo:cards-changed";

function isBrowser(): boolean {
  return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
}

function notifyCardsChanged(): void {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(CARDS_CHANGED_EVENT));
  }
}

export function isValidBingoCard(value: unknown): value is BingoCard {
  if (!value || typeof value !== "object") return false;
  const candidate = value as Record<string, unknown>;

  if (typeof candidate.id !== "string" || candidate.id.trim().length === 0) {
    return false;
  }
  if (typeof candidate.name !== "string" || candidate.name.trim().length === 0) {
    return false;
  }
  if (typeof candidate.createdAt !== "string" || typeof candidate.updatedAt !== "string") {
    return false;
  }
  if (!Array.isArray(candidate.markedNumbers)) {
    return false;
  }
  if (
    !candidate.markedNumbers.every(
      (item) => typeof item === "number" && Number.isInteger(item)
    )
  ) {
    return false;
  }

  const validation = validateCardGrid(candidate.numbers as BingoGrid);
  return validation.valid;
}

function readRawCards(): StorageOperationResult<BingoCard[]> {
  if (!isBrowser()) {
    return { ok: true, data: [] };
  }

  try {
    const raw = window.localStorage.getItem(CARDS_STORAGE_KEY);
    if (!raw) {
      return { ok: true, data: [] };
    }

    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return { ok: true, data: [] };
    }

    const validCards = parsed.filter(isValidBingoCard);
    validCards.sort(
      (a, b) =>
        new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
    );

    return { ok: true, data: validCards };
  } catch {
    return {
      ok: false,
      data: [],
      error:
        "Os dados salvos no navegador estavam corrompidos e não puderam ser lidos.",
    };
  }
}

function writeCards(cards: BingoCard[]): StorageOperationResult {
  if (!isBrowser()) {
    return {
      ok: false,
      error: "O armazenamento local não está disponível neste ambiente.",
    };
  }

  try {
    window.localStorage.setItem(CARDS_STORAGE_KEY, JSON.stringify(cards));
    notifyCardsChanged();
    return { ok: true };
  } catch {
    return {
      ok: false,
      error:
        "Não foi possível salvar no navegador. Verifique se o armazenamento está cheio ou em modo privado.",
    };
  }
}

export function listCards(): StorageOperationResult<BingoCard[]> {
  return readRawCards();
}

export function getCardById(id: string): BingoCard | null {
  const result = readRawCards();
  return result.data?.find((card) => card.id === id) ?? null;
}

export function createCard(input: {
  name: string;
  numbers: BingoGrid;
}): StorageOperationResult<BingoCard> {
  const validation = validateCardGrid(input.numbers);
  if (!validation.valid) {
    return {
      ok: false,
      error: validation.structureError ?? "Cartela inválida. Revise os números.",
    };
  }

  const trimmedName = input.name.trim();
  if (!trimmedName) {
    return { ok: false, error: "Informe um nome para a cartela." };
  }

  const current = readRawCards().data ?? [];
  const now = new Date().toISOString();
  const newCard: BingoCard = {
    id: generateId(),
    name: trimmedName,
    numbers: cloneGrid(input.numbers),
    markedNumbers: [],
    createdAt: now,
    updatedAt: now,
  };

  const writeResult = writeCards([newCard, ...current]);
  if (!writeResult.ok) {
    return { ok: false, error: writeResult.error };
  }

  return { ok: true, data: newCard };
}

export function updateCard(
  id: string,
  input: { name: string; numbers: BingoGrid }
): StorageOperationResult<BingoCard> {
  const validation = validateCardGrid(input.numbers);
  if (!validation.valid) {
    return {
      ok: false,
      error: validation.structureError ?? "Cartela inválida. Revise os números.",
    };
  }

  const trimmedName = input.name.trim();
  if (!trimmedName) {
    return { ok: false, error: "Informe um nome para a cartela." };
  }

  const current = readRawCards().data ?? [];
  const existingIndex = current.findIndex((card) => card.id === id);
  if (existingIndex === -1) {
    return { ok: false, error: "Cartela não encontrada." };
  }

  const existing = current[existingIndex];
  const validNumbers = getCardNumbersSet(input.numbers);
  const preservedMarks = existing.markedNumbers.filter((n) => validNumbers.has(n));

  const updated: BingoCard = {
    ...existing,
    name: trimmedName,
    numbers: cloneGrid(input.numbers),
    markedNumbers: preservedMarks,
    updatedAt: new Date().toISOString(),
  };

  const next = [...current];
  next[existingIndex] = updated;

  const writeResult = writeCards(next);
  if (!writeResult.ok) {
    return { ok: false, error: writeResult.error };
  }

  return { ok: true, data: updated };
}

export function deleteCard(id: string): StorageOperationResult {
  const current = readRawCards().data ?? [];
  const next = current.filter((card) => card.id !== id);
  return writeCards(next);
}

export function updateMarkedNumbers(
  id: string,
  markedNumbers: number[]
): StorageOperationResult<BingoCard> {
  const current = readRawCards().data ?? [];
  const existingIndex = current.findIndex((card) => card.id === id);
  if (existingIndex === -1) {
    return { ok: false, error: "Cartela não encontrada." };
  }

  const existing = current[existingIndex];
  const validNumbers = getCardNumbersSet(existing.numbers);
  const sanitized: number[] = [];
  const seen = new Set<number>();

  for (const num of markedNumbers) {
    if (validNumbers.has(num) && !seen.has(num)) {
      seen.add(num);
      sanitized.push(num);
    }
  }

  const updated: BingoCard = {
    ...existing,
    markedNumbers: sanitized,
    updatedAt: new Date().toISOString(),
  };

  const next = [...current];
  next[existingIndex] = updated;

  const writeResult = writeCards(next);
  if (!writeResult.ok) {
    return { ok: false, error: writeResult.error };
  }

  return { ok: true, data: updated };
}

export function clearMarkedNumbers(
  id: string
): StorageOperationResult<BingoCard> {
  return updateMarkedNumbers(id, []);
}
