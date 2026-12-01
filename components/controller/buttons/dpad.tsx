"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

export type DpadDirection = "u" | "d" | "l" | "r";

export interface DpadProps {
  size?: number;
  diagonals?: boolean;
  tiltDeg?: number;
  strokeWidth?: number;
  rotationDeg?: number;
  frameless?: boolean;
  petalColors?: Partial<Record<DpadDirection, string>>;
  onDirectionChange?: (dirs: DpadDirection[]) => void;
  className?: string;
}

export function Dpad({
  size = 144,
  diagonals = true,
  tiltDeg = 14,
  strokeWidth = 1.5,
  rotationDeg = 0,
  frameless = false,
  petalColors,
  onDirectionChange,
  className,
}: DpadProps) {
  const discRef = React.useRef<HTMLDivElement | null>(null);
  const pidRef = React.useRef<number | null>(null);
  const [activeDirs, setActiveDirs] = React.useState<DpadDirection[]>([]);

  const applyDirs = React.useCallback(
    (dirs: DpadDirection[]) => {
      setActiveDirs(dirs);
      onDirectionChange?.(dirs);
    },
    [onDirectionChange]
  );

  const sample = (clientX: number, clientY: number) => {
    const disc = discRef.current;
    if (!disc) return;
    const r = disc.getBoundingClientRect();
    const rawX = (clientX - (r.left + r.width / 2)) / (r.width / 2);
    const rawY = (clientY - (r.top + r.height / 2)) / (r.height / 2);
    if (Math.hypot(rawX, rawY) < 0.16) {
      applyDirs([]);
      return;
    }
    const rad = (-rotationDeg * Math.PI) / 180;
    const cos = Math.cos(rad);
    const sin = Math.sin(rad);
    const dx = rotationDeg ? rawX * cos - rawY * sin : rawX;
    const dy = rotationDeg ? rawX * sin + rawY * cos : rawY;
    const dirs: DpadDirection[] = [];
    if (diagonals) {
      if (dy < -0.32) dirs.push("u");
      if (dy > 0.32) dirs.push("d");
      if (dx < -0.32) dirs.push("l");
      if (dx > 0.32) dirs.push("r");
    }
    if (!dirs.length) {
      if (Math.abs(dx) > Math.abs(dy)) dirs.push(dx < 0 ? "l" : "r");
      else dirs.push(dy < 0 ? "u" : "d");
    }
    applyDirs(dirs);
  };

  const rx = activeDirs.includes("u") ? tiltDeg : activeDirs.includes("d") ? -tiltDeg : 0;
  const ry = activeDirs.includes("r") ? tiltDeg : activeDirs.includes("l") ? -tiltDeg : 0;

  const petals: Array<{ dir: DpadDirection; d: string }> = [
    { dir: "u", d: "M40 10h20a4 4 0 0 1 4 4v21l-14 12-14-12V14a4 4 0 0 1 4-4Z" },
    { dir: "d", d: "M40 90h20a4 4 0 0 0 4-4V65L50 53 36 65v21a4 4 0 0 0 4 4Z" },
    { dir: "l", d: "M10 40v20a4 4 0 0 0 4 4h21l12-14-12-14H14a4 4 0 0 0-4 4Z" },
    { dir: "r", d: "M90 40v20a4 4 0 0 1-4 4H65L53 50l12-14h21a4 4 0 0 1 4 4Z" },
  ];

  return (
    <div
      className={cn("select-none", className)}
      style={{ perspective: "420px", touchAction: "none" }}
    >
      <div
        ref={discRef}
        role="group"
        aria-label="8-way directional pad"
        onPointerDown={(e) => {
          e.preventDefault();
          pidRef.current = e.pointerId;
          e.currentTarget.setPointerCapture(e.pointerId);
          if (typeof navigator !== "undefined" && "vibrate" in navigator) {
            try {
              navigator.vibrate(8);
            } catch {}
          }
          sample(e.clientX, e.clientY);
        }}
        onPointerMove={(e) => {
          if (e.pointerId === pidRef.current) sample(e.clientX, e.clientY);
        }}
        onPointerUp={(e) => {
          if (e.pointerId === pidRef.current) {
            pidRef.current = null;
            applyDirs([]);
          }
        }}
        onPointerCancel={(e) => {
          if (e.pointerId === pidRef.current) {
            pidRef.current = null;
            applyDirs([]);
          }
        }}
        style={{
          width: size,
          height: size,
          transformStyle: "preserve-3d",
          transform: activeDirs.length
            ? `rotateX(${rx}deg) rotateY(${ry}deg) scale(0.985)`
            : undefined,
          transition: "transform 95ms cubic-bezier(0.22, 1, 0.36, 1)",
          touchAction: "none",
        }}
        className={cn(
          "relative cursor-pointer rounded-full",
          frameless ? "border-0 bg-transparent" : "border border-border bg-well"
        )}
      >
        <div
          style={rotationDeg ? { transform: `rotate(${rotationDeg}deg)` } : undefined}
          className="pointer-events-none absolute inset-0"
        >
          {petals.map((petal) => {
            const down = activeDirs.includes(petal.dir);
            const accent = petalColors?.[petal.dir];
            const fill = accent
              ? down
                ? accent
                : `color-mix(in srgb, ${accent} 18%, var(--card))`
              : down
                ? "var(--primary)"
                : "var(--card)";
            const stroke = accent
              ? accent
              : down
                ? "var(--primary)"
                : "var(--hairline-strong)";

            return (
              <svg
                key={petal.dir}
                viewBox="0 0 100 100"
                className="pointer-events-none absolute inset-0 size-full"
                aria-hidden="true"
              >
                <path
                  d={petal.d}
                  fill={fill}
                  stroke={stroke}
                  strokeWidth={strokeWidth}
                  className="transition-[fill,stroke] duration-75"
                />
              </svg>
            );
          })}
        </div>
      </div>
    </div>
  );
}
