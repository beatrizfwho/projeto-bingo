import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  DEFAULT_MARKER_COLOR_ID,
  MARKER_COLORS,
  readMarkerColorId,
  saveMarkerColorId,
  subscribeMarkerColor,
} from "./markerColor";

describe("markerColor", () => {
  beforeEach(() => localStorage.clear());

  it("usa vermelho quando nada foi escolhido ou o valor salvo é inválido", () => {
    expect(readMarkerColorId()).toBe(DEFAULT_MARKER_COLOR_ID);
    localStorage.setItem("bingo:v1:marker-color", "dourado");
    expect(readMarkerColorId()).toBe(DEFAULT_MARKER_COLOR_ID);
  });

  it("salva a cor escolhida e avisa quem está ouvindo", () => {
    const listener = vi.fn();
    const unsubscribe = subscribeMarkerColor(listener);
    saveMarkerColorId("azul");
    expect(readMarkerColorId()).toBe("azul");
    expect(listener).toHaveBeenCalledTimes(1);
    unsubscribe();
    saveMarkerColorId("vinho");
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it("não oferece amarelo nem verde (verde é das combinações fechadas)", () => {
    const ids = MARKER_COLORS.map((c) => c.id);
    expect(ids).not.toContain("amarelo");
    expect(ids).not.toContain("verde");
  });

  it("quem tinha escolhido verde volta para o vermelho", () => {
    localStorage.setItem("bingo:v1:marker-color", "verde");
    expect(readMarkerColorId()).toBe(DEFAULT_MARKER_COLOR_ID);
  });
});
