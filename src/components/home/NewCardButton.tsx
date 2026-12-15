import Link from "next/link";
import { Camera, Plus } from "lucide-react";

export function NewCardButton() {
  return (
    <section
      aria-label="Ações rápidas"
      className="grid grid-cols-1 sm:grid-cols-2 gap-3"
    >
      <Link
        href="/cartela/nova"
        className="flex min-h-14 items-center justify-center gap-2.5 rounded-xl border-2 border-ink bg-riso-blue px-5 py-3.5 text-base font-bold text-paper-card shadow-[4px_4px_0_#1a1816] transition-all hover:bg-riso-blue-dark active:translate-x-[2px] active:translate-y-[2px] active:shadow-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-riso-blue focus-visible:ring-offset-2 focus-visible:ring-offset-paper"
      >
        <Plus className="h-5 w-5 stroke-[2.5]" aria-hidden="true" />
        <span>Nova cartela</span>
      </Link>

      <Link
        href="/cartela/nova?modo=foto"
        className="flex min-h-14 items-center justify-center gap-2.5 rounded-xl border-2 border-ink bg-riso-yellow px-5 py-3.5 text-base font-bold text-ink shadow-[4px_4px_0_#1a1816] transition-all hover:brightness-95 active:translate-x-[2px] active:translate-y-[2px] active:shadow-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-riso-blue focus-visible:ring-offset-2 focus-visible:ring-offset-paper"
      >
        <Camera className="h-5 w-5 stroke-[2.2]" aria-hidden="true" />
        <span>Fotografar cartela</span>
      </Link>
    </section>
  );
}
