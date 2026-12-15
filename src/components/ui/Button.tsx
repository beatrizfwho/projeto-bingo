import type { ButtonHTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/utils";

export type ButtonVariant =
  | "primary"
  | "secondary"
  | "yellow"
  | "coral"
  | "green"
  | "blue"
  | "ghost";

export type ButtonSize = "sm" | "md" | "lg";

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
  children: ReactNode;
}

const variantStyles: Record<ButtonVariant, string> = {
  primary:
    "bg-riso-blue text-paper-card inked cut hover:bg-riso-blue-dark active:translate-x-[2px] active:translate-y-[2px]",
  secondary:
    "bg-paper-card text-ink inked cut hover:bg-paper-aged active:translate-x-[2px] active:translate-y-[2px]",
  yellow:
    "bg-riso-yellow text-ink inked cut hover:brightness-95 active:translate-x-[2px] active:translate-y-[2px]",
  coral:
    "bg-riso-red text-paper-card inked cut hover:bg-riso-red-dark active:translate-x-[2px] active:translate-y-[2px]",
  green:
    "bg-riso-green text-ink inked cut hover:brightness-95 active:translate-x-[2px] active:translate-y-[2px]",
  blue:
    "bg-riso-sky text-ink inked cut hover:brightness-95 active:translate-x-[2px] active:translate-y-[2px]",
  ghost:
    "bg-transparent text-ink underline decoration-2 underline-offset-4 hover:bg-paper-aged/70",
};

const sizeStyles: Record<ButtonSize, string> = {
  sm: "min-h-11 px-3.5 text-base gap-1.5",
  md: "min-h-12 px-3 sm:px-5 py-2.5 text-lg whitespace-nowrap gap-2",
  lg: "min-h-13 px-6 py-3 text-xl gap-2.5",
};

export function Button({
  variant = "primary",
  size = "md",
  fullWidth = false,
  className,
  type = "button",
  disabled,
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled}
      className={cn(
        "inline-flex items-center justify-center font-display leading-none transition-all duration-100 cursor-pointer select-none",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-riso-blue focus-visible:ring-offset-2 focus-visible:ring-offset-paper",
        "disabled:opacity-45 disabled:cursor-not-allowed disabled:shadow-none disabled:translate-x-0 disabled:translate-y-0",
        variantStyles[variant],
        sizeStyles[size],
        fullWidth && "w-full",
        className
      )}
      {...props}
    >
      {children}
    </button>
  );
}
