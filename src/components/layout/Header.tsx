"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Camera, Home, PlusCircle } from "lucide-react";
import { cn } from "@/lib/utils";

export function BingoLogo() {
  return (
    <span className="inline-block -rotate-3 font-display text-[2.6rem] leading-none text-riso-yellow">
      Bingo!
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

  // As telas internas têm a própria barra (ScreenBar)
  if (pathname !== "/") return null;

  return (
    <header className="sticky top-0 z-30 inked bg-riso-red safe-top">
      <div className="mx-auto flex h-16 w-full max-w-4xl items-center justify-between px-4 sm:px-6">
        <Link
          href="/"
          className="rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-paper-card focus-visible:ring-offset-2 focus-visible:ring-offset-riso-red"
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
                  "inline-flex min-h-11 items-center gap-2 px-4 font-display text-lg transition-all",
                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-paper-card focus-visible:ring-offset-2 focus-visible:ring-offset-riso-red",
                  item.active
                    ? "cut bg-riso-yellow text-ink"
                    : "text-paper-card hover:text-riso-yellow"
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
