import { Suspense } from "react";
import type { Metadata } from "next";
import { NewCardFlow } from "@/components/cards/NewCardFlow";

export const metadata: Metadata = {
  title: "Nova cartela",
};

export default function NewCardPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-4">
          <div className="h-8 w-44 animate-pulse rounded bg-ink/10" />
          <div className="print-sheet h-72 w-full animate-pulse rounded-2xl" />
        </div>
      }
    >
      <NewCardFlow />
    </Suspense>
  );
}
