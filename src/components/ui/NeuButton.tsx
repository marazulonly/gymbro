import { cn } from "@/lib/utils";
import React from "react";
import { motion } from "motion/react";

export type NeuButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "circle";
  isActive?: boolean;
};

export function NeuButton({
  className,
  variant = "secondary",
  isActive = false,
  children,
  ...props
}: NeuButtonProps) {
  return (
    <motion.button
      whileTap={{ scale: 0.98 }}
      className={cn(
        "flex items-center justify-center font-medium transition-all duration-200 outline-none cursor-pointer border border-[var(--color-border-subtle)] focus-visible:ring-2 focus-visible:ring-[var(--color-accent-blue)]/40",
        "bg-[var(--color-surface-card)] text-[var(--color-text-main)]",
        isActive
          ? "bg-[var(--color-surface-inset)] shadow-neu-pressed text-[var(--color-accent-blue)] border-[var(--color-accent-blue)]/40"
          : "shadow-neu-flat active:shadow-neu-pressed hover:text-[var(--color-text-main)]",
        variant === "circle" ? "rounded-full p-3 shadow-neu-circle" : "rounded-2xl px-6 py-3",
        variant === "primary" &&
          !isActive &&
          "bg-[var(--color-accent-blue)] text-[var(--color-accent-contrast)] hover:text-[var(--color-accent-contrast)] border-[var(--color-accent-blue)] font-bold shadow-md hover:opacity-95",
        className
      )}
      {...(props as any)}
    >
      {children}
    </motion.button>
  );
}
