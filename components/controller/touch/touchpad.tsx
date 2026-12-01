"use client";

import * as React from "react";
import { motion, AnimatePresence } from "motion/react";
import { cn } from "@/lib/utils";

export type TouchpadSwipeDir = "UP" | "DOWN" | "LEFT" | "RIGHT";

export interface TouchpadEvent {
  type: "press" | "move" | "swipe" | "release";
  dir?: TouchpadSwipeDir;
  nx?: number;
  ny?: number;
}

export interface TouchpadProps {
  width?: number;
  height?: number;
  showDots?: boolean;
  enableSwipes?: boolean;
  dotSize?: number;
  onTouchEvent?: (ev: TouchpadEvent) => void;
  className?: string;
}

export function Touchpad({
  width = 224,
  height = 124,
  showDots = true,
  enableSwipes = true,
  dotSize = 14,
  onTouchEvent,
  className,
}: TouchpadProps) {
  const surfaceRef = React.useRef<HTMLDivElement | null>(null);
  const pidRef = React.useRef<number | null>(null);
  const startRef = React.useRef({ x: 0, y: 0 });
  const swipedRef = React.useRef(false);

  const [pressed, setPressed] = React.useState(false);
  const [dot, setDot] = React.useState<{ x: number; y: number; visible: boolean }>({
    x: 0,
    y: 0,
    visible: false,
  });
  const [gesture, setGesture] = React.useState<{ id: number; dir: TouchpadSwipeDir } | null>(
    null
  );
  const seqRef = React.useRef(0);

  const placeDot = (clientX: number, clientY: number) => {
    const el = surfaceRef.current;
    if (!el) return { nx: 0, ny: 0 };
    const r = el.getBoundingClientRect();
    const px = Math.max(8, Math.min(r.width - 8, clientX - r.left));
    const py = Math.max(8, Math.min(r.height - 8, clientY - r.top));
    setDot({ x: px, y: py, visible: true });
    return {
      nx: Number(((px / r.width) * 2 - 1).toFixed(2)),
      ny: Number(((py / r.height) * 2 - 1).toFixed(2)),
    };
  };

  const renderGestureIcon = (dir: TouchpadSwipeDir) => {
    const paths: Record<TouchpadSwipeDir, string> = {
      UP: "M13 26V10m0 0-4 4m4-4 4 4M23 26V10m0 0-4 4m4-4 4 4",
      DOWN: "M13 10v16m0 0-4-4m4 4 4-4M23 10v16m0 0-4-4m4 4 4-4",
      LEFT: "M26 13H10m0 0 4-4m-4 4 4 4M26 23H10m0 0 4-4m-4 4 4 4",
      RIGHT: "M10 13h16m0 0-4-4m4 4-4 4M10 23h16m0 0-4-4m4 4-4 4",
    };
    return (
      <svg width="36" height="36" viewBox="0 0 36 36" aria-hidden="true">
        <path
          d={paths[dir]}
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  };

  return (
    <div
      className={cn("select-none", className)}
      style={{ perspective: "480px", touchAction: "none" }}
    >
      <motion.div
        ref={surfaceRef}
        role="button"
        tabIndex={0}
        aria-label="Interactive swipe and click touchpad"
        onPointerDown={(e) => {
          e.preventDefault();
          pidRef.current = e.pointerId;
          startRef.current = { x: e.clientX, y: e.clientY };
          swipedRef.current = false;
          e.currentTarget.setPointerCapture(e.pointerId);
          setPressed(true);
          const pos = placeDot(e.clientX, e.clientY);
          onTouchEvent?.({ type: "press", ...pos });
        }}
        onPointerMove={(e) => {
          if (e.pointerId !== pidRef.current) return;
          const pos = placeDot(e.clientX, e.clientY);
          const dx = e.clientX - startRef.current.x;
          const dy = e.clientY - startRef.current.y;
          if (enableSwipes && !swipedRef.current && Math.hypot(dx, dy) > 26) {
            swipedRef.current = true;
            const dir: TouchpadSwipeDir =
              Math.abs(dx) > Math.abs(dy)
                ? dx > 0
                  ? "RIGHT"
                  : "LEFT"
                : dy > 0
                  ? "DOWN"
                  : "UP";
            const id = ++seqRef.current;
            setGesture({ id, dir });
            window.setTimeout(() => {
              setGesture((curr) => (curr?.id === id ? null : curr));
            }, 420);
            onTouchEvent?.({ type: "swipe", dir, ...pos });
          } else {
            onTouchEvent?.({ type: "move", ...pos });
          }
        }}
        onPointerUp={(e) => {
          if (e.pointerId !== pidRef.current) return;
          pidRef.current = null;
          setPressed(false);
          setDot((d) => ({ ...d, visible: false }));
          onTouchEvent?.({ type: "release" });
        }}
        onPointerCancel={(e) => {
          if (e.pointerId !== pidRef.current) return;
          pidRef.current = null;
          setPressed(false);
          setDot((d) => ({ ...d, visible: false }));
          onTouchEvent?.({ type: "release" });
        }}
        animate={{ y: pressed ? 2 : 0, scale: pressed ? 0.985 : 1 }}
        transition={{ duration: 0.09, ease: [0.22, 1, 0.36, 1] }}
        style={{
          width,
          height,
          clipPath: "polygon(0 0, 100% 0, 94% 100%, 6% 100%)",
          touchAction: "none",
        }}
        className={cn(
          "relative grid cursor-pointer place-items-center rounded-[10px] border-[1.5px] shadow-[inset_0_-4px_0_var(--well)] transition-[background-color,border-color] duration-100",
          pressed
            ? "border-primary bg-well"
            : "border-hairline-strong bg-card"
        )}
      >
        {/* Subtle perforated dot texture */}
        {showDots && (
          <div
            className="pointer-events-none absolute inset-4 opacity-25"
            style={{
              backgroundImage: "radial-gradient(currentColor 1px, transparent 1px)",
              backgroundSize: "10px 10px",
            }}
          />
        )}

        {/* Touch position ring */}
        <motion.span
          animate={{ scale: dot.visible ? 1 : 0, opacity: dot.visible ? 1 : 0 }}
          transition={{ duration: 0.1, ease: [0.22, 1, 0.36, 1] }}
          style={{ left: dot.x, top: dot.y, width: dotSize, height: dotSize }}
          className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-primary bg-card"
        />

        {/* Swipe direction indicator */}
        <AnimatePresence>
          {gesture && (
            <motion.span
              key={gesture.id}
              initial={{ opacity: 0, scale: 0.85 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 1.05 }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              className="pointer-events-none text-primary"
            >
              {renderGestureIcon(gesture.dir)}
            </motion.span>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
}
