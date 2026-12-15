import { cn } from "@/lib/utils";
import React from "react";

export type NeuCardProps = React.HTMLAttributes<HTMLDivElement> & {
  inset?: boolean;
};

export function NeuCard({ className, inset, children, ...props }: NeuCardProps) {
  return (
    <div
      className={cn(
        "rounded-[20px] text-[var(--color-text-main)] p-6 transition-colors duration-200 border border-[var(--color-border-subtle)]",
        inset ? "bg-[var(--color-surface-inset)] shadow-neu-pressed" : "bg-[var(--color-surface-card)] shadow-neu-flat",
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}
