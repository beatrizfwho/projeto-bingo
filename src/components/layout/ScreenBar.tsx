import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export interface ScreenBarProps {
  title: string;
  backLabel: string;
  /** Sem onBack, a seta volta para o início. */
  onBack?: () => void;
  action?: ReactNode;
}

export const screenBarButton =
  "flex h-11 w-11 shrink-0 items-center justify-center text-paper-card hover:text-riso-yellow focus-visible:outline-2 focus-visible:outline-paper-card cursor-pointer";

/** Barra única das telas internas: substitui o cabeçalho e o menu inferior. */
export function ScreenBar({ title, backLabel, onBack, action }: ScreenBarProps) {
  const arrow = <ArrowLeft className="h-6 w-6 stroke-[2.5]" aria-hidden="true" />;

  return (
    <header className="inked safe-top sticky top-0 z-30 mx-[calc(50%-50vw)] -mt-5 bg-riso-red">
      <div className="mx-auto flex h-14 max-w-lg items-center gap-1 px-2">
        {onBack ? (
          <button type="button" onClick={onBack} aria-label={backLabel} className={screenBarButton}>
            {arrow}
          </button>
        ) : (
          <Link href="/" aria-label={backLabel} className={screenBarButton}>
            {arrow}
          </Link>
        )}
        <h1 className="min-w-0 flex-1 truncate font-display text-[1.7rem] leading-tight text-riso-yellow">
          {title}
        </h1>
        {action}
      </div>
    </header>
  );
}
