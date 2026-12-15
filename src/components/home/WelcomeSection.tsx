export function WelcomeSection() {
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

      <div
        aria-hidden="true"
        className="absolute right-1 bottom-3 h-32 w-32 rotate-6 sm:top-8 sm:right-8 sm:bottom-auto sm:h-56 sm:w-56"
      >
        <span className="splash absolute inset-0 bg-ink" />
        <span className="absolute inset-[13%] bg-[url(/textures/gato.webp)] bg-contain bg-center bg-no-repeat" />
      </div>

      <p className="mt-4 max-w-md text-lg leading-snug max-sm:pr-28 text-ink">
        Cadastre sua cartela de papel por foto ou digitando os números, e
        carimbe cada bola sorteada aqui na tela.
      </p>
    </section>
  );
}
