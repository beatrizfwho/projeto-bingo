import { describe, expect, it } from "vitest";
import { makeValidGrid } from "@/features/cards/card.utils.test";
import {
  evaluateCardState,
  formatBingoCall,
  getLastMarkedNumber,
  getPendingNotices,
  toggleMarkedNumber,
  undoLastMarkedNumber,
} from "./game.utils";

describe("game.utils", () => {
  it("preserves marking order and keeps last marked accurate when unmarking from middle", () => {
    let marked: number[] = [];
    marked = toggleMarkedNumber(marked, 5).nextMarked;
    marked = toggleMarkedNumber(marked, 18).nextMarked;
    marked = toggleMarkedNumber(marked, 42).nextMarked;
    expect(marked).toEqual([5, 18, 42]);
    expect(getLastMarkedNumber(marked)).toBe(42);

    // Unmark 18 from the middle -> last marked must remain 42
    marked = toggleMarkedNumber(marked, 18).nextMarked;
    expect(marked).toEqual([5, 42]);
    expect(getLastMarkedNumber(marked)).toBe(42);

    // Undo removes 42 -> last marked becomes 5
    const undone = undoLastMarkedNumber(marked);
    expect(undone.removed).toBe(42);
    expect(undone.nextMarked).toEqual([5]);
    expect(getLastMarkedNumber(undone.nextMarked)).toBe(5);
  });

  it("detects completed rows, columns, and diagonals (counting free cell)", () => {
    const numbers = makeValidGrid();

    // Main diagonal: [0,0]=1, [1,1]=17, [2,2]=FREE, [3,3]=49, [4,4]=65
    const diagEval = evaluateCardState({
      numbers,
      markedNumbers: [1, 17, 49, 65],
    });
    expect(diagEval.completedLines.map((l) => l.pattern.id)).toContain(
      "diag-main"
    );
    expect(diagEval.isFullCard).toBe(false);

    // Column N (index 2): [0,2]=31, [1,2]=32, [2,2]=FREE, [3,2]=34, [4,2]=35
    const colEval = evaluateCardState({
      numbers,
      markedNumbers: [31, 32, 34, 35],
    });
    expect(colEval.completedLines.map((l) => l.pattern.id)).toContain("col-2");

    // Row 0: 1, 16, 31, 46, 61
    const rowEval = evaluateCardState({
      numbers,
      markedNumbers: [1, 16, 31, 46, 61],
    });
    expect(rowEval.completedLines.map((l) => l.pattern.id)).toContain("row-0");
  });

  it("detects one-away alert for line and for full card", () => {
    const numbers = makeValidGrid();

    // Missing 1 for row 0 (missing 61)
    const nearRow = evaluateCardState({
      numbers,
      markedNumbers: [1, 16, 31, 46],
    });
    expect(nearRow.oneAwayLines.some((l) => l.pattern.id === "row-0")).toBe(true);
    expect(nearRow.oneAwayMessage).toContain("Falta 1");

    // 23 of 24 numbers marked -> missing 1 for full card
    const allNumbers = numbers.flat().filter((n): n is number => n !== null);
    const twentyThree = allNumbers.slice(0, 23);
    const nearFull = evaluateCardState({
      numbers,
      markedNumbers: twentyThree,
    });
    expect(nearFull.isOneAwayFromFullCard).toBe(true);
    expect(nearFull.isFullCard).toBe(false);
    expect(nearFull.oneAwayMessage).toContain("BINGO");
    expect(getPendingNotices(nearFull).map((n) => n.id)).toEqual(["full-card"]);

    // All 24 numbers marked -> BINGO!
    const full = evaluateCardState({
      numbers,
      markedNumbers: allNumbers,
    });
    expect(full.isFullCard).toBe(true);
    expect(full.completedLines).toHaveLength(13); // 5 rows + 5 cols + 2 diagonals + corners
  });

  it("detects the four corners and lists every one-away combination", () => {
    const numbers = makeValidGrid();
    // Corners: [0,0]=1, [0,4]=61, [4,0]=5, [4,4]=65
    const corners = evaluateCardState({ numbers, markedNumbers: [1, 61, 5, 65] });
    expect(corners.completedLines.map((l) => l.pattern.id)).toContain("corners");

    // Missing 65 closes the corners, the main diagonal and row 4 at once.
    const marked = [1, 61, 5, 17, 49, 16, 33, 48, 64, 46, 31];
    const evaluation = evaluateCardState({ numbers, markedNumbers: [...marked, 20, 35, 50] });
    const notices = getPendingNotices(evaluation);
    const ids = notices.map((n) => n.id);
    expect(ids).toEqual(expect.arrayContaining(["corners", "diag-main", "row-4"]));
    expect(notices.find((n) => n.id === "corners")?.missingNumber).toBe(65);
    expect(notices.find((n) => n.id === "diag-main")?.missingNumber).toBe(65);
  });

  it("formats bingo call with column letter", () => {
    expect(formatBingoCall(7)).toBe("B 7");
    expect(formatBingoCall(22)).toBe("I 22");
    expect(formatBingoCall(38)).toBe("N 38");
    expect(formatBingoCall(55)).toBe("G 55");
    expect(formatBingoCall(75)).toBe("O 75");
  });
});
