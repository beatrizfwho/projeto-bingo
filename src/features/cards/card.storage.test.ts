import { beforeEach, describe, expect, it } from "vitest";
import {
  CARDS_STORAGE_KEY,
  clearMarkedNumbers,
  createCard,
  deleteCard,
  getCardById,
  listCards,
  updateCard,
  updateMarkedNumbers,
} from "./card.storage";
import { makeValidGrid } from "./card.utils.test";

describe("card.storage", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("uses a versioned storage key and performs CRUD operations", () => {
    expect(CARDS_STORAGE_KEY).toBe("bingo:v1:cards");

    const created = createCard({ name: "Cartela 1", numbers: makeValidGrid() });
    expect(created.ok).toBe(true);
    expect(created.data?.id).toBeTruthy();

    const id = created.data!.id;
    expect(listCards().data).toHaveLength(1);
    expect(getCardById(id)?.name).toBe("Cartela 1");

    const marked = updateMarkedNumbers(id, [1, 16, 61]);
    expect(marked.ok).toBe(true);
    expect(marked.data?.markedNumbers).toEqual([1, 16, 61]);

    const updatedGrid = makeValidGrid();
    updatedGrid[0][0] = 15; // removes 1 from card
    const updated = updateCard(id, { name: "Cartela Editada", numbers: updatedGrid });
    expect(updated.ok).toBe(true);
    expect(updated.data?.name).toBe("Cartela Editada");
    expect(updated.data?.markedNumbers).toEqual([16, 61]);

    const cleared = clearMarkedNumbers(id);
    expect(cleared.ok).toBe(true);
    expect(cleared.data?.markedNumbers).toEqual([]);

    const deleted = deleteCard(id);
    expect(deleted.ok).toBe(true);
    expect(listCards().data).toHaveLength(0);
  });

  it("handles corrupted JSON without throwing", () => {
    window.localStorage.setItem(CARDS_STORAGE_KEY, "{not-valid-json");
    const result = listCards();
    expect(result.ok).toBe(false);
    expect(result.data).toEqual([]);
    expect(result.error).toBeTruthy();
  });

  it("filters out malformed cards stored in localStorage", () => {
    const valid = {
      id: "ok-1",
      name: "Válida",
      numbers: makeValidGrid(),
      markedNumbers: [1],
      createdAt: "2026-12-15T12:00:00.000Z",
      updatedAt: "2026-12-15T12:00:00.000Z",
    };
    const invalid = { id: "bad", name: "Quebrada", numbers: [] };
    window.localStorage.setItem(
      CARDS_STORAGE_KEY,
      JSON.stringify([valid, invalid])
    );

    const result = listCards();
    expect(result.ok).toBe(true);
    expect(result.data).toHaveLength(1);
    expect(result.data?.[0]?.id).toBe("ok-1");
  });
});
