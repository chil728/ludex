"use client";

import * as React from "react";
import { motion } from "motion/react";
import { cn } from "@/lib/utils";

export interface AnalogStickProps {
  side?: "L" | "R";
  capLabel?: string;
  wellSize?: number;
  capSize?: number;
  deadzone?: number;
  ringWidth?: number;
  dirRing?: boolean;
  crosshair?: boolean;
  springReturn?: boolean;
  clicked?: boolean;
  onChange?: (nx: number, ny: number) => void;
  onClickIn?: (pressed: boolean) => void;
  className?: string;
}

export function AnalogStick({
  side = "L",
  capLabel,
  wellSize = 136,
  capSize = 58,
  deadzone = 10,
  ringWidth = 2.4,
  dirRing = true,
  crosshair = true,
  springReturn = true,
  clicked = false,
  onChange,
  onClickIn,
  className,
}: AnalogStickProps) {
  const wellRef = React.useRef<HTMLDivElement | null>(null);
  const pidRef = React.useRef<number | null>(null);
  const lastDownRef = React.useRef(0);

  const [offset, setOffset] = React.useState({ x: 0, y: 0 });
  const [active, setActive] = React.useState(false);
  const [internalClicked, setInternalClicked] = React.useState(false);
  const [angleDeg, setAngleDeg] = React.useState(0);
  const [deflected, setDeflected] = React.useState(false);

  const maxR = Math.max(12, (wellSize - capSize) / 2 - 4);
  const dz = deadzone / 100;
  const dzPx = Math.round((wellSize * deadzone) / 100);
  const isClicked = clicked || internalClicked;

  const applyPos = React.useCallback(
    (dx: number, dy: number) => {
      setOffset({ x: dx, y: dy });
      let nx = dx / maxR;
      let ny = dy / maxR;
      if (Math.hypot(nx, ny) < dz) {
        nx = 0;
        ny = 0;
      }
      const isDef = Math.hypot(nx, ny) > 0.04;
      setDeflected(isDef);
      if (isDef) {
        setAngleDeg((Math.atan2(ny, nx) * 180) / Math.PI + 90);
      }
      onChange?.(nx, ny);
    },
    [dz, maxR, onChange]
  );

  const samplePointer = (clientX: number, clientY: number) => {
    const well = wellRef.current;
    if (!well) return;
    const r = well.getBoundingClientRect();
    let dx = clientX - (r.left + r.width / 2);
    let dy = clientY - (r.top + r.height / 2);
    const d = Math.hypot(dx, dy);
    if (d > maxR) {
      dx = (dx / d) * maxR;
      dy = (dy / d) * maxR;
    }
    applyPos(dx, dy);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    const now = performance.now();
    if (now - lastDownRef.current < 280) {
      setInternalClicked(true);
      onClickIn?.(true);
      if (typeof navigator !== "undefined" && "vibrate" in navigator) {
        try {
          navigator.vibrate([12, 18, 12]);
        } catch {}
      }
      window.setTimeout(() => {
        setInternalClicked(false);
        onClickIn?.(false);
      }, 180);
    }
    lastDownRef.current = now;
    pidRef.current = e.pointerId;
    e.currentTarget.setPointerCapture(e.pointerId);
    setActive(true);
    samplePointer(e.clientX, e.clientY);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerId !== pidRef.current) return;
    samplePointer(e.clientX, e.clientY);
  };

  const handlePointerEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerId !== pidRef.current) return;
    pidRef.current = null;
    setActive(false);
    if (springReturn) {
      applyPos(0, 0);
    }
  };

  return (
    <div
      className={cn(
        "relative grid place-items-center select-none",
        className
      )}
      style={{ touchAction: "none" }}
    >
      {dirRing && (
        <>
          <svg
            className="pointer-events-none absolute -inset-3.5"
            viewBox="0 0 100 100"
            aria-hidden="true"
          >
            <circle
              cx="50"
              cy="50"
              r="46"
              fill="none"
              stroke="var(--hairline-strong)"
              strokeWidth="1.2"
              strokeDasharray="16 6"
            />
          </svg>
          <svg
            className="pointer-events-none absolute -inset-3.5 transition-opacity duration-100"
            style={{
              opacity: deflected ? 1 : 0,
              transform: `rotate(${angleDeg.toFixed(1)}deg)`,
            }}
            viewBox="0 0 100 100"
            aria-hidden="true"
          >
            <path d="M50 1 55 8H45Z" fill="var(--primary)" />
            <path
              d="M26 11A46 46 0 0 1 74 11"
              fill="none"
              stroke="var(--primary)"
              strokeWidth={ringWidth}
              strokeLinecap="round"
            />
          </svg>
        </>
      )}

      <div
        ref={wellRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerEnd}
        onPointerCancel={handlePointerEnd}
        style={{ width: wellSize, height: wellSize, touchAction: "none" }}
        className="relative cursor-grab rounded-full border-[1.5px] border-hairline-strong bg-well shadow-[inset_0_4px_10px_rgba(0,0,0,0.14)] active:cursor-grabbing"
      >
        {crosshair && (
          <div className="pointer-events-none absolute inset-0">
            <div className="absolute top-[14%] bottom-[14%] left-1/2 w-px -translate-x-1/2 bg-border" />
            <div className="absolute right-[14%] left-[14%] top-1/2 h-px -translate-y-1/2 bg-border" />
          </div>
        )}
        {deadzone > 0 && (
          <div
            style={{ width: dzPx, height: dzPx }}
            className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border border-dashed border-hairline-strong"
          />
        )}

        <motion.div
          animate={{
            x: offset.x,
            y: offset.y,
            scale: isClicked ? 0.92 : 1,
          }}
          transition={
            active
              ? { duration: 0.02 }
              : { type: "spring", stiffness: 460, damping: 30, mass: 0.45 }
          }
          style={{
            width: capSize,
            height: capSize,
            marginLeft: -capSize / 2,
            marginTop: -capSize / 2,
          }}
          className={cn(
            "pointer-events-none absolute top-1/2 left-1/2 grid place-items-center rounded-full border-2 font-mono text-[13px] font-medium transition-[background-color,border-color,color] duration-100",
            isClicked
              ? "border-primary bg-primary text-primary-foreground"
              : active
                ? "border-primary bg-card text-foreground shadow-[0_3px_0_var(--border)]"
                : "border-hairline-strong bg-card text-muted-foreground shadow-[0_4px_0_var(--border)]"
          )}
        >
          {capLabel || side}
        </motion.div>
      </div>
    </div>
  );
}
