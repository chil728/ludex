"use client";

import * as React from "react";
import { motion } from "motion/react";
import { cn } from "@/lib/utils";

export interface AnalogTriggerProps {
  id: "L2" | "R2";
  width?: number;
  height?: number;
  compact?: boolean;
  onPull?: (value: number) => void;
  className?: string;
}

export function AnalogTrigger({
  id,
  width = 104,
  height = 52,
  compact = false,
  onPull,
  className,
}: AnalogTriggerProps) {
  const pidRef = React.useRef<number | null>(null);
  const startYRef = React.useRef(0);
  const [value, setValue] = React.useState(0);

  const update = (v: number) => {
    const clamped = Math.max(0, Math.min(1, v));
    setValue(clamped);
    onPull?.(clamped);
  };

  return (
    <div
      role="slider"
      tabIndex={0}
      aria-label={`${id} analog trigger`}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(value * 100)}
      onPointerDown={(e) => {
        e.preventDefault();
        pidRef.current = e.pointerId;
        startYRef.current = e.clientY;
        e.currentTarget.setPointerCapture(e.pointerId);
        if (typeof navigator !== "undefined" && "vibrate" in navigator) {
          try {
            navigator.vibrate(8);
          } catch {}
        }
        update(0.6);
      }}
      onPointerMove={(e) => {
        if (e.pointerId !== pidRef.current) return;
        update(0.6 + (e.clientY - startYRef.current) / 48);
      }}
      onPointerUp={(e) => {
        if (e.pointerId !== pidRef.current) return;
        pidRef.current = null;
        update(0);
      }}
      onPointerCancel={(e) => {
        if (e.pointerId !== pidRef.current) return;
        pidRef.current = null;
        update(0);
      }}
      style={{
        width,
        height,
        transform: `translateY(${(value * 4).toFixed(1)}px)`,
        boxShadow: `0 ${(4 - value * 4).toFixed(1)}px 0 var(--border)`,
        touchAction: "none",
      }}
      className={cn(
        "relative cursor-ns-resize overflow-hidden rounded-t-[10px] rounded-b-[14px] border-[1.5px] bg-well select-none transition-[border-color] duration-100",
        value > 0.02 ? "border-primary" : "border-hairline-strong",
        className
      )}
    >
      <div
        className="pointer-events-none absolute inset-0 origin-top bg-primary/22"
        style={{ transform: `scaleY(${value.toFixed(3)})` }}
      />
      <div
        className="pointer-events-none absolute top-0 right-0 left-0 h-[3px] origin-left bg-primary"
        style={{ transform: `scaleX(${value.toFixed(3)})` }}
      />
      <div className="pointer-events-none relative z-10 flex h-full flex-col items-center justify-center gap-0.5 font-mono text-xs font-medium text-foreground tabular">
        <span>{id}</span>
        {!compact && (
          <span className="text-[10px] font-normal text-muted-foreground">
            {Math.round(value * 100)}%
          </span>
        )}
      </div>
    </div>
  );
}

export interface ShoulderBumperProps {
  id: string;
  contour?: "left" | "right" | "none";
  width?: number;
  height?: number;
  onToggle?: (id: string, pressed: boolean) => void;
  className?: string;
}

export function ShoulderBumper({
  id,
  contour = "none",
  width = 104,
  height = 40,
  onToggle,
  className,
}: ShoulderBumperProps) {
  const [down, setDown] = React.useState(false);

  const radiusClass =
    contour === "left"
      ? "rounded-tl-[16px] rounded-tr-[8px] rounded-b-[8px]"
      : contour === "right"
        ? "rounded-tl-[8px] rounded-tr-[16px] rounded-b-[8px]"
        : "rounded-[8px]";

  const setPressed = (next: boolean) => {
    setDown(next);
    if (next && typeof navigator !== "undefined" && "vibrate" in navigator) {
      try {
        navigator.vibrate(10);
      } catch {}
    }
    onToggle?.(id, next);
  };

  return (
    <motion.button
      type="button"
      aria-pressed={down}
      onPointerDown={(e) => {
        e.preventDefault();
        e.currentTarget.setPointerCapture(e.pointerId);
        setPressed(true);
      }}
      onPointerUp={(e) => {
        if (e.currentTarget.hasPointerCapture(e.pointerId)) {
          e.currentTarget.releasePointerCapture(e.pointerId);
        }
        setPressed(false);
      }}
      onPointerCancel={() => setPressed(false)}
      animate={{ y: down ? 3 : 0, scale: down ? 0.98 : 1 }}
      transition={{ duration: 0.08, ease: [0.22, 1, 0.36, 1] }}
      style={{
        width,
        height,
        boxShadow: down ? "none" : "0 3px 0 var(--border)",
        touchAction: "none",
      }}
      className={cn(
        "inline-flex cursor-pointer items-center justify-center border-[1.5px] font-mono text-xs font-medium select-none transition-[background-color,border-color,color] duration-100",
        radiusClass,
        down
          ? "border-primary bg-primary text-primary-foreground"
          : "border-hairline-strong bg-card text-foreground",
        className
      )}
    >
      {id}
    </motion.button>
  );
}
