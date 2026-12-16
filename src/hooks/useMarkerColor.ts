"use client";

import { useSyncExternalStore } from "react";
import {
  DEFAULT_MARKER_COLOR_ID,
  findMarkerColor,
  readMarkerColorId,
  saveMarkerColorId,
  subscribeMarkerColor,
  type MarkerColor,
} from "@/features/game/markerColor";

/** Cor do carimbo escolhida no aparelho, sincronizada entre telas e abas. */
export function useMarkerColor(): [MarkerColor, (id: string) => void] {
  const id = useSyncExternalStore(
    subscribeMarkerColor,
    readMarkerColorId,
    () => DEFAULT_MARKER_COLOR_ID
  );
  return [findMarkerColor(id), saveMarkerColorId];
}
