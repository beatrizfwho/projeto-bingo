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

  return (
    <nav
      aria-label="Navegação inferior"
      className="fixed inset-x-0 bottom-0 z-30 border-t-2 border-ink bg-paper-card md:hidden safe-bottom"
    >
      <div className="mx-auto grid max-w-lg grid-cols-3 gap-1.5 px-2.5 py-1.5">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex min-h-12 flex-col items-center justify-center gap-0.5 rounded-xl border-2 px-2 py-1 text-xs font-bold transition-all",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-riso-blue",
                item.active
                  ? "border-ink bg-riso-blue text-paper-card shadow-[2px_2px_0_#1a1816]"
                  : "border-transparent text-ink-soft hover:border-ink/30 hover:bg-paper-aged hover:text-ink"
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
