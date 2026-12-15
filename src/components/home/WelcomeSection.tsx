import { Ticket } from "lucide-react";

export interface WelcomeSectionProps {
  totalCards: number;
  isLoading: boolean;
}

export function WelcomeSection({ totalCards, isLoading }: WelcomeSectionProps) {
  const countLabel =
    totalCards === 1 ? "01 CARTELA" : `${String(totalCards).padStart(2, "0")} CARTELAS`;

  return (
    <section className="print-sheet relative overflow-hidden rounded-2xl p-5 sm:p-6">
      {/* Subtle printed top strip like a Brazilian bingo poster */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b-2 border-dashed border-ink/25 pb-2.5">
        <span className="font-mono text-[11px] font-bold uppercase tracking-widest text-ink-soft">
          EDIÇÃO DE BOLSO • 75 NÚMEROS
        </span>

        <div
          className="inline-flex -rotate-1 items-center gap-1.5 rounded-md border-2 border-ink bg-riso-yellow px-2.5 py-1 font-mono text-xs font-bold text-ink shadow-[2px_2px_0_#1a1816]"
          aria-live="polite"
        >
          <Ticket className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          {isLoading ? (
            <span className="inline-block h-3.5 w-16 animate-pulse rounded bg-ink/15" />
          ) : (
            <span>{countLabel}</span>
          )}
        </div>
      </div>

      <h1 className="font-display text-2xl sm:text-3xl uppercase tracking-tight text-ink leading-tight">
        Pronto para gritar{" "}
        <span className="marker-highlight px-1 text-riso-red">Bingo!</span>
      </h1>
      <p className="mt-2 text-sm sm:text-base text-ink-soft max-w-xl leading-relaxed">
        Cadastre sua cartela física por foto ou preenchendo os números e carimbe
        cada bola sorteada direto na tela.
      </p>
    </section>
  );
}
