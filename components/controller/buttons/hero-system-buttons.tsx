"use client";

import * as React from "react";
import { motion } from "motion/react";
import { type ChassisPalette, type ControlButtonId } from "@/lib/controller-types";

// Authentic 3-row staggered DualShock 4 acoustic speaker perforations
const SPEAKER_HOLES: Array<{ x: number; y: number }> = [
  { x: 418, y: 274 },
  { x: 427, y: 274 },
  { x: 436, y: 274 },
  { x: 444, y: 274 },
  { x: 453, y: 274 },
  { x: 462, y: 274 },
  { x: 422.5, y: 282 },
  { x: 431.5, y: 282 },
  { x: 440, y: 282 },
  { x: 448.5, y: 282 },
  { x: 457.5, y: 282 },
  { x: 427, y: 290 },
  { x: 436, y: 290 },
  { x: 444, y: 290 },
  { x: 453, y: 290 },
];

export interface HeroSystemButtonsProps {
  palette: ChassisPalette;
  accentHex: string;
  isPressed: (id: ControlButtonId) => boolean;
  onPress: (id: ControlButtonId, pressed: boolean, cx: number, cy: number) => void;
}

export function HeroSystemButtons({
  palette,
  accentHex,
  isPressed,
  onPress,
}: HeroSystemButtonsProps) {
  const bind = (id: ControlButtonId, cx: number, cy: number) => ({
    role: "button" as const,
    tabIndex: 0,
    "aria-label": `${id} button`,
    "aria-pressed": isPressed(id),
    onPointerDown: (e: React.PointerEvent<SVGGElement>) => {
      e.stopPropagation();
      e.currentTarget.setPointerCapture(e.pointerId);
      onPress(id, true, cx, cy);
    },
    onPointerUp: (e: React.PointerEvent<SVGGElement>) => {
      e.stopPropagation();
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
      onPress(id, false, cx, cy);
    },
    onPointerCancel: () => onPress(id, false, cx, cy),
    style: { transformOrigin: `${cx}px ${cy}px`, touchAction: "none" as const },
    className: "cursor-pointer outline-none",
  });

  const shareActive = isPressed("SHARE");
  const optionsActive = isPressed("OPTIONS");
  const homeActive = isPressed("HOME");

  return (
    <g>
      {/* Share Slim Vertical Pill (tucked cleanly beside touchpad) */}
      <motion.g
        {...bind("SHARE", 320, 178)}
        animate={{ scale: shareActive ? 0.9 : 1 }}
        transition={{ duration: 0.085, ease: [0.22, 1, 0.36, 1] }}
      >
        <rect
          x={313}
          y={162}
          width={14}
          height={32}
          rx={7}
          fill={shareActive ? accentHex : palette.wellFill}
          fillOpacity={shareActive ? 0.28 : 1}
          stroke={shareActive ? accentHex : palette.rimHighlight}
          strokeOpacity={shareActive ? 1 : 0.65}
          strokeWidth={1.15}
        />
      </motion.g>

      {/* Options Slim Vertical Pill */}
      <motion.g
        {...bind("OPTIONS", 560, 178)}
        animate={{ scale: optionsActive ? 0.9 : 1 }}
        transition={{ duration: 0.085, ease: [0.22, 1, 0.36, 1] }}
      >
        <rect
          x={553}
          y={162}
          width={14}
          height={32}
          rx={7}
          fill={optionsActive ? accentHex : palette.wellFill}
          fillOpacity={optionsActive ? 0.28 : 1}
          stroke={optionsActive ? accentHex : palette.rimHighlight}
          strokeOpacity={optionsActive ? 1 : 0.65}
          strokeWidth={1.15}
        />
      </motion.g>

      {/* Acoustic Speaker Micro-Perforations */}
      <g pointerEvents="none">
        {SPEAKER_HOLES.map((hole, idx) => (
          <g key={idx}>
            <circle cx={hole.x} cy={hole.y} r={1.8} fill="#000000" fillOpacity={0.75} />
            <circle
              cx={hole.x}
              cy={hole.y}
              r={1.8}
              fill="none"
              stroke={palette.rimHighlight}
              strokeOpacity={0.28}
              strokeWidth={0.65}
            />
          </g>
        ))}
      </g>

      {/* Center Home / Guide Button */}
      <circle
        cx={440}
        cy={326}
        r={18.5}
        fill="#000000"
        fillOpacity={palette.id === "alabaster" ? 0.14 : 0.72}
      />
      <motion.g
        {...bind("HOME", 440, 326)}
        animate={{ scale: homeActive ? 0.91 : 1 }}
        transition={{ duration: 0.085, ease: [0.22, 1, 0.36, 1] }}
      >
        <circle
          cx={440}
          cy={326}
          r={16}
          fill={homeActive ? accentHex : palette.bodyTop}
          fillOpacity={homeActive ? 0.28 : 1}
          stroke={homeActive ? accentHex : palette.rimHighlight}
          strokeOpacity={homeActive ? 1 : 0.72}
          strokeWidth={1.15}
        />
        <rect
          x={434}
          y={321}
          width={12}
          height={10}
          rx={2.5}
          fill="none"
          stroke={homeActive ? accentHex : palette.legendText}
          strokeWidth={1.3}
        />
        <circle
          cx={438}
          cy={326}
          r={1.25}
          fill={homeActive ? accentHex : palette.legendText}
        />
        <circle
          cx={442}
          cy={326}
          r={1.25}
          fill={homeActive ? accentHex : palette.legendText}
        />
      </motion.g>
    </g>
  );
}
