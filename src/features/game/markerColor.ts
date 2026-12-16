export interface MarkerColor {
  id: string;
  label: string;
  /** Tinta do carimbo; é multiplicada sobre o papel, então tons médios funcionam melhor. */
  value: string;
}

/**
 * Sem amarelo (claro demais sobre o papel) e sem verde (reservado aos
 * carimbos de combinação fechada).
 */
export const MARKER_COLORS: readonly MarkerColor[] = [
  { id: "vermelho", label: "Vermelho", value: "#f23c28" },
  { id: "azul", label: "Azul", value: "#3a74de" },
  { id: "rosa", label: "Rosa", value: "#ec5b9b" },
  { id: "roxo", label: "Roxo", value: "#8b5bd4" },
  { id: "laranja", label: "Laranja", value: "#f5891e" },
  { id: "vinho", label: "Vinho", value: "#a8324a" },
];

export const DEFAULT_MARKER_COLOR_ID = "vermelho";

const MARKER_COLOR_KEY = "bingo:v1:marker-color";
const MARKER_COLOR_EVENT = "bingo:marker-color-changed";

export function findMarkerColor(id: string | null | undefined): MarkerColor {
  return (
    MARKER_COLORS.find((color) => color.id === id) ??
    (MARKER_COLORS.find((color) => color.id === DEFAULT_MARKER_COLOR_ID) as MarkerColor)
  );
}

/** Cor escolhida neste aparelho; volta ao vermelho se não houver ou for inválida. */
export function readMarkerColorId(): string {
  try {
    return findMarkerColor(window.localStorage.getItem(MARKER_COLOR_KEY)).id;
  } catch {
    return DEFAULT_MARKER_COLOR_ID;
  }
}

export function saveMarkerColorId(id: string): void {
  const color = findMarkerColor(id);
  try {
    window.localStorage.setItem(MARKER_COLOR_KEY, color.id);
  } catch {
    // Sem armazenamento (modo privado): a escolha vale só até recarregar.
  }
  window.dispatchEvent(new Event(MARKER_COLOR_EVENT));
}

export function subscribeMarkerColor(onChange: () => void): () => void {
  const handleStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === MARKER_COLOR_KEY) onChange();
  };
  window.addEventListener(MARKER_COLOR_EVENT, onChange);
  window.addEventListener("storage", handleStorage);
  return () => {
    window.removeEventListener(MARKER_COLOR_EVENT, onChange);
    window.removeEventListener("storage", handleStorage);
  };
}
