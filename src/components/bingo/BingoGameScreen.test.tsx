import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CARDS_STORAGE_KEY, getCardById } from "@/features/cards/card.storage";
import { makeValidGrid } from "@/features/cards/card.utils.test";
import { BingoGameScreen } from "./BingoGameScreen";

vi.mock("next/navigation", () => ({
  useParams: () => ({ id: "cartela-teste" }),
}));
vi.mock("next/link", () => ({
  default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const ALL_NUMBERS = makeValidGrid()
  .flat()
  .filter((n): n is number => n !== null);

function seedCard(markedNumbers: number[]) {
  const now = new Date().toISOString();
  localStorage.setItem(
    CARDS_STORAGE_KEY,
    JSON.stringify([
      {
        id: "cartela-teste",
        name: "Cartela teste",
        numbers: makeValidGrid(),
        markedNumbers,
        createdAt: now,
        updatedAt: now,
      },
    ])
  );
}

function cellButton(container: HTMLElement, value: number): HTMLButtonElement {
  const button = Array.from(container.querySelectorAll("button")).find((b) =>
    b.getAttribute("aria-label")?.match(new RegExp(`^[BINGO] ${value},`))
  );
  if (!button) throw new Error(`Casa ${value} não encontrada`);
  return button as HTMLButtonElement;
}

function buttonByText(text: string): HTMLButtonElement {
  const matches = Array.from(document.querySelectorAll("button")).filter(
    (b) => b.textContent?.trim() === text
  );
  const button = matches.at(-1);
  if (!button) throw new Error(`Botão "${text}" não encontrado`);
  return button as HTMLButtonElement;
}

function storedMarks(): number[] {
  return [...(getCardById("cartela-teste")?.markedNumbers ?? [])].sort((a, b) => a - b);
}

describe("BingoGameScreen: desmarcar rápido", () => {
  let container: HTMLDivElement;
  let root: Root;
  let playCount = 0;

  beforeEach(async () => {
    localStorage.clear();
    playCount = 0;
    vi.stubGlobal(
      "Audio",
      class {
        preload = "";
        currentTime = 0;
        play() {
          playCount += 1;
          return Promise.resolve();
        }
        pause() {}
      }
    );
    container = document.createElement("div");
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => root.unmount());
    container.remove();
    vi.unstubAllGlobals();
  });

  async function renderWithMarks(marks: number[]) {
    seedCard(marks);
    await act(async () => {
      root.render(<BingoGameScreen />);
    });
    // A cartela é lida do armazenamento no próximo quadro.
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 50));
    });
  }

  it("desmarca só as casas tocadas, mesmo em toques seguidos", async () => {
    await renderWithMarks(ALL_NUMBERS);
    const toUnmark = [1, 17, 34, 50, 65, 3, 62];

    for (const value of toUnmark) {
      // Cada toque é um evento separado, sem esperar nada além do próprio clique.
      await act(async () => {
        cellButton(container, value).click();
      });
    }

    const expected = ALL_NUMBERS.filter((n) => !toUnmark.includes(n)).sort((a, b) => a - b);
    expect(storedMarks()).toEqual(expected);
    for (const value of ALL_NUMBERS) {
      expect(cellButton(container, value).getAttribute("aria-pressed")).toBe(
        String(!toUnmark.includes(value))
      );
    }
  });

  it("desmarca só as casas tocadas quando os cliques chegam no mesmo instante", async () => {
    await renderWithMarks(ALL_NUMBERS);
    const toUnmark = [16, 31, 46, 61, 5];

    // Pior caso: todos os cliques antes de o React redesenhar a tela.
    await act(async () => {
      for (const value of toUnmark) cellButton(container, value).click();
    });

    const expected = ALL_NUMBERS.filter((n) => !toUnmark.includes(n)).sort((a, b) => a - b);
    expect(storedMarks()).toEqual(expected);
  });

  it("toca o som só ao completar a cartela", async () => {
    await renderWithMarks(ALL_NUMBERS.filter((n) => n !== 65));
    await act(async () => {
      cellButton(container, 64).click(); // desmarca
    });
    expect(playCount).toBe(0);
    await act(async () => {
      cellButton(container, 64).click();
    });
    expect(playCount).toBe(0); // ainda falta o 65
    await act(async () => {
      cellButton(container, 65).click();
    });
    expect(playCount).toBe(1);
  });
});

describe("BingoGameScreen: desfazer a limpeza", () => {
  let container: HTMLDivElement;
  let root: Root;
  const marks = [61, 1, 17, 49, 20];

  beforeEach(async () => {
    localStorage.clear();
    vi.stubGlobal(
      "Audio",
      class {
        preload = "";
        currentTime = 0;
        play() {
          return Promise.resolve();
        }
        pause() {}
      }
    );
    container = document.createElement("div");
    document.body.appendChild(container);
    root = createRoot(container);
    seedCard(marks);
    await act(async () => {
      root.render(<BingoGameScreen />);
    });
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 50));
    });
    await act(async () => buttonByText("Limpar tudo").click());
    await act(async () => buttonByText("Limpar marcações").click());
    expect(getCardById("cartela-teste")?.markedNumbers).toEqual([]);
  });

  afterEach(() => {
    act(() => root.unmount());
    container.remove();
    vi.unstubAllGlobals();
  });

  it("restaura as marcações, na ordem, pelo aviso", async () => {
    expect(document.body.textContent).toContain("Cartela limpa.");
    // Último "Desfazer" do documento é o do aviso (o outro é o botão da tela).
    await act(async () => buttonByText("Desfazer").click());
    expect(getCardById("cartela-teste")?.markedNumbers).toEqual(marks);
    expect(document.body.textContent).not.toContain("Cartela limpa.");
  });

  it("restaura pelo botão Desfazer da tela, mesmo depois do aviso sumir", async () => {
    const screenUndo = Array.from(container.querySelectorAll("button")).find(
      (b) => b.textContent?.trim() === "Desfazer"
    ) as HTMLButtonElement;
    expect(screenUndo.disabled).toBe(false);
    await act(async () => screenUndo.click());
    expect(getCardById("cartela-teste")?.markedNumbers).toEqual(marks);
  });

  it("marcar um número novo encerra a chance de desfazer a limpeza", async () => {
    await act(async () => cellButton(container, 2).click());
    expect(document.body.textContent).not.toContain("Cartela limpa.");
    const screenUndo = Array.from(container.querySelectorAll("button")).find(
      (b) => b.textContent?.trim() === "Desfazer"
    ) as HTMLButtonElement;
    await act(async () => screenUndo.click());
    // O Desfazer volta a ser o de sempre: tira só o último número marcado.
    expect(getCardById("cartela-teste")?.markedNumbers).toEqual([]);
  });
});
