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
    "bg-riso-blue text-paper-card border-2 border-ink shadow-[3px_3px_0_#1a1816] hover:bg-riso-blue-dark active:translate-x-[2px] active:translate-y-[2px] active:shadow-none",
  secondary:
    "bg-paper-card text-ink border-2 border-ink shadow-[3px_3px_0_#1a1816] hover:bg-paper-aged active:translate-x-[2px] active:translate-y-[2px] active:shadow-none",
  yellow:
    "bg-riso-yellow text-ink border-2 border-ink shadow-[3px_3px_0_#1a1816] hover:brightness-95 active:translate-x-[2px] active:translate-y-[2px] active:shadow-none",
  coral:
    "bg-riso-red text-paper-card border-2 border-ink shadow-[3px_3px_0_#1a1816] hover:bg-riso-red-dark active:translate-x-[2px] active:translate-y-[2px] active:shadow-none",
  green:
    "bg-riso-green text-ink border-2 border-ink shadow-[3px_3px_0_#1a1816] hover:brightness-95 active:translate-x-[2px] active:translate-y-[2px] active:shadow-none",
  blue:
    "bg-riso-sky text-ink border-2 border-ink shadow-[3px_3px_0_#1a1816] hover:brightness-95 active:translate-x-[2px] active:translate-y-[2px] active:shadow-none",
  ghost:
    "bg-transparent text-ink border-2 border-transparent hover:border-ink/25 hover:bg-paper-aged/70",
};

const sizeStyles: Record<ButtonSize, string> = {
  sm: "min-h-11 px-3.5 text-sm gap-1.5 rounded-lg",
  md: "min-h-11 px-5 py-2.5 text-sm sm:text-base gap-2 rounded-xl",
  lg: "min-h-13 px-6 py-3 text-base gap-2.5 rounded-xl",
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
        "inline-flex items-center justify-center font-bold tracking-tight transition-all duration-100 cursor-pointer select-none",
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
