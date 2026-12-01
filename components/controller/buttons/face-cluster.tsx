"use client";

import * as React from "react";
import { motion } from "motion/react";
import { FACE_MARKS, type FaceMarkKey } from "@/components/controller/icons/controller-glyphs";
import { cn } from "@/lib/utils";

export type FaceClusterLayout = "marks" | "abxy" | "bayx" | "arcade";
export type FaceClusterShape = "circle" | "squircle";

export interface FaceClusterProps {
  layout?: FaceClusterLayout;
  tinted?: boolean;
  btnSize?: number;
  spread?: number;
  shape?: FaceClusterShape;
  pressTravel?: number;
  onButtonToggle?: (label: string, pressed: boolean) => void;
  className?: string;
}

export function FaceCluster({
  layout = "marks",
  tinted = true,
  btnSize = 52,
  spread = 156,
  shape = "circle",
  pressTravel = 3,
  onButtonToggle,
  className,
}: FaceClusterProps) {
  const [pressedIds, setPressedIds] = React.useState<Set<string>>(() => new Set());
  const rad = shape === "circle" ? "50%" : "12px";
  const mid = Math.round((spread - btnSize) / 2);

  const setDown = (id: string, displayLabel: string, down: boolean) => {
    setPressedIds((prev) => {
      const next = new Set(prev);
      if (down) next.add(id);
      else next.delete(id);
      return next;
    });
    if (down && typeof navigator !== "undefined" && "vibrate" in navigator) {
      try {
        navigator.vibrate(10);
      } catch {}
    }
    onButtonToggle?.(displayLabel, down);
  };

  const renderMark = (k: FaceMarkKey) => (
    <svg viewBox="0 0 48 48" className="pointer-events-none size-[64%]">
      <g dangerouslySetInnerHTML={{ __html: FACE_MARKS[k].path }} />
    </svg>
  );

  const renderButton = (opts: {
    id: string;
    label: string;
    tint: string;
    content: React.ReactNode;
    style?: React.CSSProperties;
  }) => {
    const down = pressedIds.has(opts.id);
    const activeTone = tinted ? opts.tint : "var(--primary)";
    return (
      <motion.button
        key={opts.id}
        type="button"
        aria-label={`${opts.label} button`}
        aria-pressed={down}
        onPointerDown={(e) => {
          e.preventDefault();
          e.currentTarget.setPointerCapture(e.pointerId);
          setDown(opts.id, opts.label, true);
        }}
        onPointerUp={(e) => {
          if (e.currentTarget.hasPointerCapture(e.pointerId)) {
            e.currentTarget.releasePointerCapture(e.pointerId);
          }
          setDown(opts.id, opts.label, false);
        }}
        onPointerCancel={() => setDown(opts.id, opts.label, false)}
        animate={{ y: down ? pressTravel : 0, scale: down ? 0.94 : 1 }}
        transition={{ duration: 0.08, ease: [0.22, 1, 0.36, 1] }}
        style={{
          width: btnSize,
          height: btnSize,
          borderRadius: rad,
          borderColor: down ? activeTone : tinted ? opts.tint : "var(--hairline-strong)",
          backgroundColor: down ? activeTone : "var(--card)",
          color: down ? "#FFFFFF" : tinted ? opts.tint : "var(--foreground)",
          boxShadow: down
            ? "none"
            : "0 4px 0 var(--border), inset 0 0 0 3px var(--well)",
          touchAction: "none",
          ...opts.style,
        }}
        className="grid cursor-pointer place-items-center border-[1.5px] p-0 font-mono text-sm font-medium select-none outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        {opts.content}
      </motion.button>
    );
  };

  if (layout === "arcade") {
    const gap = Math.max(14, Math.round((spread - btnSize * 2) / 2));
    return (
      <div className={cn("flex items-center", className)} style={{ gap }}>
        {renderButton({
          id: "E",
          label: FACE_MARKS.E.name,
          tint: FACE_MARKS.E.tint,
          content: renderMark("E"),
        })}
        {renderButton({
          id: "S",
          label: FACE_MARKS.S.name,
          tint: FACE_MARKS.S.tint,
          content: renderMark("S"),
        })}
      </div>
    );
  }

  const slots =
    layout === "marks"
      ? [
          { id: "N", label: FACE_MARKS.N.name, style: { left: mid, top: 0 }, content: renderMark("N"), tint: FACE_MARKS.N.tint },
          { id: "W", label: FACE_MARKS.W.name, style: { left: 0, top: mid }, content: renderMark("W"), tint: FACE_MARKS.W.tint },
          { id: "E", label: FACE_MARKS.E.name, style: { right: 0, top: mid }, content: renderMark("E"), tint: FACE_MARKS.E.tint },
          { id: "S", label: FACE_MARKS.S.name, style: { left: mid, bottom: 0 }, content: renderMark("S"), tint: FACE_MARKS.S.tint },
        ]
      : layout === "bayx"
        ? [
            { id: "X", label: "X", style: { left: mid, top: 0 }, content: "X", tint: FACE_MARKS.N.tint },
            { id: "Y", label: "Y", style: { left: 0, top: mid }, content: "Y", tint: FACE_MARKS.W.tint },
            { id: "A", label: "A", style: { right: 0, top: mid }, content: "A", tint: FACE_MARKS.E.tint },
            { id: "B", label: "B", style: { left: mid, bottom: 0 }, content: "B", tint: FACE_MARKS.S.tint },
          ]
        : [
            { id: "Y", label: "Y", style: { left: mid, top: 0 }, content: "Y", tint: FACE_MARKS.N.tint },
            { id: "X", label: "X", style: { left: 0, top: mid }, content: "X", tint: FACE_MARKS.W.tint },
            { id: "B", label: "B", style: { right: 0, top: mid }, content: "B", tint: FACE_MARKS.E.tint },
            { id: "A", label: "A", style: { left: mid, bottom: 0 }, content: "A", tint: FACE_MARKS.S.tint },
          ];

  return (
    <div
      className={cn("relative select-none", className)}
      style={{ width: spread, height: spread, touchAction: "none" }}
    >
      {slots.map((slot) =>
        renderButton({
          id: slot.id,
          label: slot.label,
          tint: slot.tint,
          content: slot.content,
          style: { position: "absolute", ...slot.style },
        })
      )}
    </div>
  );
}
