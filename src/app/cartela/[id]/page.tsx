import { Suspense } from "react";
import type { Metadata } from "next";
import { BingoGameScreen } from "@/components/bingo/BingoGameScreen";

export const metadata: Metadata = {
  title: "Partida",
};

export default function CardGamePage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto w-full max-w-lg space-y-4">
          <div className="h-11 w-48 animate-pulse rounded-xl bg-ink/10" />
          <div className="print-sheet aspect-square w-full animate-pulse rounded-2xl" />
        </div>
      }
    >
      <BingoGameScreen />
    </Suspense>
  );
}
