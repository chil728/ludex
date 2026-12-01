"use client";

import * as React from "react";
import { motion } from "motion/react";
import { MaterialIcon } from "@/components/ui/material-icon";
import type { MaterialSymbolName } from "@/lib/material-symbols";
import { cn } from "@/lib/utils";

export interface SegmentedOption<T extends string = string> {
  value: T;
  label: string;
  icon?: MaterialSymbolName;
}

export interface SegmentedControlProps<T extends string = string> {
  options: Array<SegmentedOption<T>>;
  value: T;
  onChange: (value: T) => void;
  compact?: boolean;
  fullWidth?: boolean;
  radius?: number;
  ariaLabel?: string;
  className?: string;
}

export function SegmentedControl<T extends string = string>({
  options,
  value,
  onChange,
  compact = false,
  fullWidth = false,
  radius = 8,
  ariaLabel,
  className,
}: SegmentedControlProps<T>) {
  const layoutGroupId = React.useId();
  const innerRadius = Math.max(2, radius - 4);

  return (
    <div
      role="group"
      aria-label={ariaLabel}
      style={{ borderRadius: `${radius}px` }}
      className={cn(
        "inline-flex items-center gap-0.5 border border-border bg-well p-1",
        fullWidth && "flex w-full",
        className
      )}
    >
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(opt.value)}
            style={{ borderRadius: `${innerRadius}px` }}
            className={cn(
              "relative z-0 inline-flex cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap font-medium transition-colors duration-150 select-none outline-none focus-visible:ring-2 focus-visible:ring-ring",
              compact ? "h-6 px-2.5 text-xs" : "h-7 px-3 text-[13px]",
              fullWidth && "flex-1",
              active ? "text-foreground" : "text-muted-foreground hover:text-foreground"
            )}
          >
            {active && (
              <motion.span
                layoutId={layoutGroupId}
                transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                style={{ borderRadius: `${innerRadius}px` }}
                className="absolute inset-0 -z-10 border border-hairline-strong bg-card shadow-[0_1px_0_var(--border)]"
              />
            )}
            {opt.icon && <MaterialIcon name={opt.icon} size={compact ? 14 : 15} />}
            <span>{opt.label}</span>
          </button>
        );
      })}
    </div>
  );
}
