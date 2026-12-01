"use client";

import * as React from "react";
import { motion } from "motion/react";
import { cn } from "@/lib/utils";

export interface KeycapProps {
  children: React.ReactNode;
  size?: "sm" | "md" | "lg";
  active?: boolean;
  pressable?: boolean;
  radius?: number;
  onPressChange?: (pressed: boolean) => void;
  className?: string;
}

export function Keycap({
  children,
  size = "md",
  active = false,
  pressable = false,
  radius,
  onPressChange,
  className,
}: KeycapProps) {
  const [down, setDown] = React.useState(false);
  const isLit = active || down;

  const sizeClass =
    size === "lg"
      ? "min-w-10 h-[34px] px-3.5 text-sm"
      : size === "sm"
        ? "min-w-6 h-5 px-1.5 text-[11px]"
        : "min-w-7 h-6 px-2 text-xs";

  if (!pressable) {
    return (
      <span
        style={radius !== undefined ? { borderRadius: `${radius}px` } : undefined}
        className={cn(
          "inline-flex items-center justify-center rounded-[4px] border font-mono font-medium leading-none tabular shadow-[0_2px_0_var(--border)] transition-[background-color,border-color,color] duration-100",
          sizeClass,
          isLit
            ? "border-primary bg-primary text-primary-foreground"
            : "border-hairline-strong bg-card text-foreground",
          className
        )}
      >
        {children}
      </span>
    );
  }

  return (
    <motion.button
      type="button"
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        setDown(true);
        onPressChange?.(true);
      }}
      onPointerUp={(e) => {
        if (e.currentTarget.hasPointerCapture(e.pointerId)) {
          e.currentTarget.releasePointerCapture(e.pointerId);
        }
        setDown(false);
        onPressChange?.(false);
      }}
      onPointerCancel={() => {
        setDown(false);
        onPressChange?.(false);
      }}
      animate={{ y: down ? 2 : 0 }}
      transition={{ duration: 0.08, ease: [0.22, 1, 0.36, 1] }}
      style={radius !== undefined ? { borderRadius: `${radius}px` } : undefined}
      className={cn(
        "inline-flex cursor-pointer items-center justify-center rounded-[4px] border font-mono font-medium leading-none select-none tabular transition-[background-color,border-color,color] duration-100",
        sizeClass,
        isLit
          ? "border-primary bg-primary text-primary-foreground"
          : "border-hairline-strong bg-card text-foreground",
        down ? "shadow-none" : "shadow-[0_2px_0_var(--border)]",
        className
      )}
    >
      {children}
    </motion.button>
  );
}
