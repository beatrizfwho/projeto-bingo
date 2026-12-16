"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Camera, Home, PlusCircle } from "lucide-react";
import { cn } from "@/lib/utils";

export function BottomNavigation() {
  const pathname = usePathname();

  const items = [
    {
      href: "/",
      label: "Início",
      icon: Home,
      active: pathname === "/",
    },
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

  // Na partida e no cadastro a tela inteira é da cartela
  if (pathname !== "/") return null;

  return (
    <nav
      aria-label="Navegação inferior"
      className="fixed inset-x-0 bottom-0 z-30 inked bg-riso-blue md:hidden safe-bottom"
    >
      <div className="mx-auto grid max-w-lg grid-cols-3 gap-1.5 px-2.5 py-1.5">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex min-h-12 flex-col items-center justify-center gap-0.5 px-1 py-1 font-display text-sm leading-none transition-all",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-paper-card",
                item.active
                  ? "cut bg-riso-yellow text-ink"
                  : "text-paper-card"
              )}
            >
              <Icon className="h-5 w-5" aria-hidden="true" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
