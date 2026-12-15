import { cn } from "@/lib/utils";

/** Boneco da casa livre, impresso na mesma tinta dos números. */
export function FreeMascot({ className }: { className?: string }) {
  return <span aria-hidden="true" className={cn("boneco text-ink", className)} />;
}
