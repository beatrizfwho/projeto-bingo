export interface WelcomeSectionProps {
  totalCards: number;
  isLoading: boolean;
}

export function WelcomeSection({ totalCards, isLoading }: WelcomeSectionProps) {
  return (
    <section className="print-sheet relative !bg-riso-yellow px-5 pt-7 pb-6 sm:px-8 sm:pt-9">
      <h1 className="leading-[0.86]">
        <span className="block -rotate-2 font-script text-[2.9rem] text-ink sm:text-6xl">
          Pronto pra
        </span>
        <span className="block font-display text-[4.6rem] text-riso-blue sm:text-8xl">
          gritar
        </span>
        <span className="block -rotate-2 font-display text-[6.2rem] text-riso-red sm:text-[9rem]">
          Bingo?
        </span>
      </h1>

      {!isLoading && totalCards > 0 && (
        <p
          aria-live="polite"
          className="splash absolute right-2 bottom-3 flex h-28 w-28 rotate-6 flex-col items-center justify-center bg-ink text-paper-card sm:top-8 sm:right-8 sm:bottom-auto sm:h-40 sm:w-40"
        >
          <span className="font-display text-4xl leading-none sm:text-5xl">
            {totalCards}
          </span>
          <span className="font-script text-base leading-none sm:text-lg">
            {totalCards === 1 ? "cartela" : "cartelas"}
          </span>
        </p>
      )}

      <p className="mt-4 max-w-md text-lg leading-snug max-sm:pr-24 text-ink">
        Cadastre sua cartela de papel por foto ou digitando os números, e
        carimbe cada bola sorteada aqui na tela.
      </p>
    </section>
  );
}
