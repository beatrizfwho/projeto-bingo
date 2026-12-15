const UNDO_TIP_KEY = "bingo:v1:undo-tip-seen";

/** Verdadeiro só no primeiro carimbo feito neste aparelho. */
export function takeUndoTip(): boolean {
  try {
    if (window.localStorage.getItem(UNDO_TIP_KEY)) return false;
    window.localStorage.setItem(UNDO_TIP_KEY, "1");
    return true;
  } catch {
    return false;
  }
}
