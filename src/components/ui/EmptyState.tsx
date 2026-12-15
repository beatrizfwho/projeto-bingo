import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export interface EmptyStateProps {
  icon?: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
  className?: string;
}

export function EmptyState({
  icon,
  title,
  description,
  action,
  className,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        "print-sheet flex flex-col items-center justify-center rounded-2xl px-6 py-10 text-center",
        className
      )}
    >
      {icon && (
        <div className="mb-4 flex h-16 w-16 -rotate-3 items-center justify-center rounded-xl border-2 border-ink bg-riso-yellow text-ink shadow-[3px_3px_0_#1a1816]">
          {icon}
        </div>
      )}
      <h3 className="font-display text-lg sm:text-xl text-ink tracking-tight">
        {title}
      </h3>
      <p className="mt-2 max-w-xs text-sm text-ink-soft leading-relaxed">
        {description}
      </p>
      {action && <div className="mt-6 w-full sm:w-auto">{action}</div>}
    </div>
  );
}
