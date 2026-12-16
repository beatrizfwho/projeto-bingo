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
        <span className="block -rotate-2 font-display text-[min(6.2rem,25vw)] text-riso-red sm:text-[9rem]">
          Bingo?
        </span>
      </h1>

      <div
        aria-hidden="true"
        className="absolute right-2 bottom-3 h-36 w-36 sm:top-10 sm:right-10 sm:bottom-auto sm:h-72 sm:w-72"
      >
        <span className="splash absolute -inset-[7%] -rotate-6 bg-ink" />
        <span className="absolute inset-[4%] bg-[url(/textures/gato-megafone.webp)] bg-contain bg-center bg-no-repeat" />
      </div>

      <p className="mt-4 max-w-md text-lg leading-snug max-sm:pr-36 text-ink">
        Cadastre sua cartela de papel por foto ou digitando os números, e
        carimbe cada bola sorteada aqui na tela.
      </p>
    </section>
  );
}
