"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Camera, Home, PlusCircle } from "lucide-react";
import { cn } from "@/lib/utils";

export function BingoLogo() {
  return (
    <span className="inline-flex items-center gap-2.5">
      <span
        className="relative flex h-10 w-10 -rotate-3 items-center justify-center rounded-lg border-2 border-ink bg-riso-red text-paper-card shadow-[2px_2px_0_#1a1816]"
        aria-hidden="true"
      >
        <span className="font-display text-lg leading-none">B!</span>
        <span className="absolute -top-1.5 -right-1.5 h-3.5 w-3.5 rounded-full border-2 border-ink bg-riso-yellow" />
      </span>
      <span className="flex items-baseline gap-1.5">
        <span className="font-script text-3xl sm:text-4xl font-bold leading-none text-riso-blue -rotate-2 inline-block">
          Bingo!
        </span>
        <span className="hidden sm:inline-block rounded border border-ink/40 bg-paper-aged px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-ink-soft">
          75 BOLAS
        </span>
      </span>
    </span>
  );
}

export function Header() {
  const pathname = usePathname();

  const navItems = [
    { href: "/", label: "Início", icon: Home, active: pathname === "/" },
    {
      href: "/cartela/nova",
      label: "Nova cartela",
      icon: PlusCircle,
      active: pathname === "/cartela/nova",
    },
    {
      href: "/cartela/nova?modo=foto",
      label: "Fotografar",
      icon: Camera,
      active: false,
    },
  ];

  return (
    <header className="sticky top-0 z-30 border-b-2 border-ink bg-paper-card/95 backdrop-blur-sm safe-top">
      <div className="mx-auto flex h-16 w-full max-w-4xl items-center justify-between px-4 sm:px-6">
        <Link
          href="/"
          className="rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-riso-blue focus-visible:ring-offset-2 focus-visible:ring-offset-paper-card"
          aria-label="Bingo! — Ir para a página inicial"
        >
          <BingoLogo />
        </Link>

        <nav
          aria-label="Navegação principal"
          className="hidden md:flex items-center gap-2"
        >
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "inline-flex min-h-11 items-center gap-2 rounded-xl border-2 px-4 text-sm font-bold transition-all",
                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-riso-blue focus-visible:ring-offset-2 focus-visible:ring-offset-paper-card",
                  item.active
                    ? "border-ink bg-riso-blue text-paper-card shadow-[2px_2px_0_#1a1816]"
                    : "border-transparent text-ink hover:border-ink hover:bg-riso-yellow/50"
                )}
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
                {item.label}
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
