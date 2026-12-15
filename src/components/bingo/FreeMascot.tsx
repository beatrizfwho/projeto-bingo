/** Vira-lata caramelo da casa livre: desenho chapado em vermelho, creme e preto. */
export function FreeMascot({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true" className={className}>
      <g transform="rotate(-7 50 50)">
        {/* orelhas: uma caída, outra em pé com a ponta dobrada */}
        <path
          className="fill-riso-red"
          d="M31 23C20 16 8 22 5 36c-3 13 0 26 8 29 8 2 13-7 17-17zM66 21c3-9 10-16 18-17 3 6 11 9 12 17-5 0-8 2-9 6-1 7-4 13-9 17z"
        />
        {/* cabeça */}
        <path
          className="fill-riso-red"
          d="M27 27c8-12 37-14 48-1 7 9 8 22 6 34-2 15-13 29-29 29S25 77 22 61c-2-12-2-25 5-34z"
        />
        {/* focinho e risca da testa */}
        <path
          className="fill-paper-card"
          d="M49 19c4 0 6 1 6 4-2 10-1 19 4 26 10 3 16 9 15 17-1 11-11 19-22 19s-21-7-22-18c-1-8 6-15 15-18 5-8 5-18 1-27 0-2 1-3 3-3z"
        />
        {/* olhos */}
        <path
          className="fill-paper-card"
          d="M29 41c1-7 12-8 13 0 0 8-12 8-13 0zM62 39c1-7 12-8 13 0 0 8-12 8-13 0z"
        />
        <circle className="fill-ink" cx="36.5" cy="41.5" r="3.6" />
        <circle className="fill-ink" cx="67.5" cy="39.5" r="3.6" />
        {/* nariz, boca e língua */}
        <path
          className="fill-ink"
          d="M43 54c2-4 16-5 18-1 2 5-5 10-9 10s-11-5-9-9z"
        />
        <path
          className="fill-riso-red"
          d="M46 73c4 1 9 1 13-1 2 9 1 18-5 19-7 0-9-9-8-18z"
        />
        <path
          className="fill-none stroke-ink [stroke-linecap:round] [stroke-width:3]"
          d="M52 62v8M36 68c4 7 12 7 16 2 5 5 13 4 16-3"
        />
      </g>
    </svg>
  );
}
