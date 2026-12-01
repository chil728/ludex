"use client";

import * as React from "react";
import ClickSpark from "@/components/reactbits/ClickSpark";
import {
  LUDEX_WORDMARK_FONT_FAMILY,
  LUDEX_X_ARMS,
  type LudexArmId,
} from "@/components/ui/brand-logo";

function InteractiveXPad() {
  const padRef = React.useRef<HTMLDivElement | null>(null);
  const pidRef = React.useRef<number | null>(null);
  const [activeArm, setActiveArm] = React.useState<LudexArmId | null>(null);

  const sampleArm = (clientX: number, clientY: number) => {
    const el = padRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const dx = clientX - (r.left + r.width / 2);
    const dy = clientY - (r.top + r.height / 2);
    if (Math.hypot(dx, dy) < 5) {
      setActiveArm(null);
      return;
    }
    if (dx < 0 && dy < 0) setActiveArm("tl");
    else if (dx >= 0 && dy < 0) setActiveArm("tr");
    else if (dx >= 0 && dy >= 0) setActiveArm("br");
    else setActiveArm("bl");
  };

  const activeDef = LUDEX_X_ARMS.find((a) => a.id === activeArm);

  return (
    <span
      style={{ perspective: "420px", touchAction: "none" }}
      className="-ml-[0.03em] inline-block translate-y-[0.068em] align-baseline select-none"
    >
      <div
        ref={padRef}
        role="group"
        aria-label="Interactive four-color rotated directional cross in letter x"
        onPointerDown={(e) => {
          e.preventDefault();
          pidRef.current = e.pointerId;
          e.currentTarget.setPointerCapture(e.pointerId);
          if (typeof navigator !== "undefined" && "vibrate" in navigator) {
            try {
              navigator.vibrate(8);
            } catch {}
          }
          sampleArm(e.clientX, e.clientY);
        }}
        onPointerMove={(e) => {
          if (e.pointerId === pidRef.current) sampleArm(e.clientX, e.clientY);
        }}
        onPointerUp={(e) => {
          if (e.pointerId === pidRef.current) {
            pidRef.current = null;
            setActiveArm(null);
          }
        }}
        onPointerCancel={(e) => {
          if (e.pointerId === pidRef.current) {
            pidRef.current = null;
            setActiveArm(null);
          }
        }}
        style={{
          width: "0.70em",
          height: "0.70em",
          transformStyle: "preserve-3d",
          transform: activeDef
            ? `rotateX(${activeDef.rx}deg) rotateY(${activeDef.ry}deg) scale(0.96)`
            : undefined,
          transition: "transform 95ms cubic-bezier(0.22, 1, 0.36, 1)",
          touchAction: "none",
        }}
        className="relative cursor-pointer"
      >
        <svg
          viewBox="0 0 100 100"
          style={{ transform: "rotate(-45deg)" }}
          className="pointer-events-none size-full overflow-visible"
          aria-hidden="true"
        >
          {LUDEX_X_ARMS.map((arm) => {
            const down = activeArm === arm.id;
            return (
              <path
                key={arm.id}
                d={arm.d}
                fill={
                  down
                    ? arm.color
                    : `color-mix(in srgb, ${arm.color} 82%, var(--card))`
                }
                stroke={down ? "#FFFFFF" : arm.color}
                strokeWidth={down ? 1.8 : 1.3}
                strokeLinejoin="round"
                className="transition-[fill,stroke] duration-75"
              />
            );
          })}
        </svg>
      </div>
    </span>
  );
}

/**
 * Standalone interactive "Ludex" hero wordmark.
 * Renders normal "Lude" typography baseline-aligned with a frameless,
 * 4-color rotated split-petal directional pad forming the letter "x".
 * Interactions stay completely separate from the main controller deck below.
 */
export function LudexHeroWordmark() {
  return (
    <h1 className="relative inline-flex items-baseline justify-center select-none">
      <span className="sr-only">Ludex</span>
      <ClickSpark
        sparkColor="#D63F26"
        sparkSize={9}
        sparkRadius={24}
        sparkCount={8}
        sparkWidth={1.6}
        duration={320}
        shape="line"
        glow={0}
        ring
        className="!h-auto !w-auto"
      >
        <span
          aria-hidden="false"
          style={{ fontFamily: LUDEX_WORDMARK_FONT_FAMILY }}
          className="inline-flex items-baseline text-[68px] font-bold leading-none tracking-[-0.045em] text-foreground sm:text-[92px] lg:text-[116px]"
        >
          <span>Lude</span>
          <InteractiveXPad />
        </span>
      </ClickSpark>
    </h1>
  );
}
