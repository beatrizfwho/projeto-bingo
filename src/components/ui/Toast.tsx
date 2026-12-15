"use client";

import { useEffect } from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

export type ToastTone = "default" | "success" | "warning" | "error";

export interface ToastMessage {
  id: string;
  text: string;
  tone?: ToastTone;
  actionLabel?: string;
  onAction?: () => void;
  durationMs?: number;
}

export interface ToastProps {
  toast: ToastMessage | null;
  onDismiss: () => void;
}

const toneClasses: Record<ToastTone, string> = {
  default: "bg-ink text-paper-card border-2 border-ink",
  success: "bg-riso-green text-ink border-2 border-ink",
  warning: "bg-riso-yellow text-ink border-2 border-ink",
  error: "bg-riso-red text-paper-card border-2 border-ink",
};

export function Toast({ toast, onDismiss }: ToastProps) {
  useEffect(() => {
    if (!toast) return;
    const timeout = window.setTimeout(onDismiss, toast.durationMs ?? 4000);
    return () => window.clearTimeout(timeout);
  }, [toast, onDismiss]);

  if (!toast) return null;

  const tone = toast.tone ?? "default";
  const isDarkBg = tone === "default" || tone === "error";

  return (
    <div
      className="fixed inset-x-0 bottom-20 md:bottom-6 z-40 flex justify-center px-4 pointer-events-none safe-bottom"
      role="status"
      aria-live="polite"
    >
      <div
        className={cn(
          "pointer-events-auto flex w-full max-w-md items-center justify-between gap-3 rounded-xl px-4 py-3 shadow-[4px_4px_0_#1a1816] animate-celebrate",
          toneClasses[tone]
        )}
      >
        <p className="font-mono text-xs sm:text-sm font-bold leading-snug">
          {toast.text}
        </p>
        <div className="flex items-center gap-1.5 shrink-0">
          {toast.actionLabel && toast.onAction && (
            <button
              type="button"
              onClick={() => {
                toast.onAction?.();
                onDismiss();
              }}
              className={cn(
                "min-h-9 rounded-lg border-2 border-ink px-3 text-xs font-bold uppercase tracking-wide transition-colors cursor-pointer",
                isDarkBg
                  ? "bg-riso-yellow text-ink hover:brightness-95"
                  : "bg-ink text-paper-card hover:opacity-90"
              )}
            >
              {toast.actionLabel}
            </button>
          )}
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Fechar aviso"
            className={cn(
              "flex h-9 w-9 items-center justify-center rounded-lg transition-colors cursor-pointer",
              isDarkBg
                ? "text-paper-card/85 hover:bg-white/10 hover:text-paper-card"
                : "text-ink/80 hover:bg-ink/10 hover:text-ink"
            )}
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
