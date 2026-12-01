"use client";

import * as React from "react";
import { motion } from "motion/react";
import { type ChassisPalette, type ControlButtonId } from "@/lib/controller-types";

export interface HeroShouldersProps {
  gradientId: string;
  palette: ChassisPalette;
  accentHex: string;
  showKeyHints: boolean;
  isPressed: (id: ControlButtonId) => boolean;
  onPress: (id: ControlButtonId, pressed: boolean, cx: number, cy: number) => void;
}

// Multi-plane 3D sculpted L2/L1 & R2/R1 shoulders modeled directly on the reference Angle View sheet:
// L2/R2 sit slightly inward behind L1/R1 with curved rear crests;
// L1/R1 feature a curved upper deck + dark sculpted front wall + bright upper bevel crease.
export function HeroShoulders({
  gradientId,
  palette,
  accentHex,
  showKeyHints,
  isPressed,
  onPress,
}: HeroShouldersProps) {
  const isLight = palette.id === "alabaster";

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
    onKeyDown: (e: React.KeyboardEvent<SVGGElement>) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        onPress(id, true, cx, cy);
      }
    },
    onKeyUp: (e: React.KeyboardEvent<SVGGElement>) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        onPress(id, false, cx, cy);
      }
    },
    style: { touchAction: "none" as const },
    className: "cursor-pointer outline-none",
  });

  const l2Down = isPressed("L2");
  const r2Down = isPressed("R2");
  const l1Down = isPressed("L1");
  const r1Down = isPressed("R1");

  return (
    <g>
      {/* ================= L2 REAR ANALOG TRIGGER ================= */}
      <motion.g
        {...bind("L2", 254, 100)}
        animate={{ y: l2Down ? 5 : 0 }}
        transition={{ duration: 0.085, ease: [0.22, 1, 0.36, 1] }}
      >
        {/* Main sculpted rear trigger housing */}
        <path
          d="M 218 117 C 223 99 235 89 255 89 C 274 89 286 98 292 115 L 292 124 L 218 124 Z"
          fill={`url(#${gradientId}-shoulder-rear)`}
          stroke={l2Down ? accentHex : palette.rimHighlight}
          strokeOpacity={l2Down ? 1 : 0.78}
          strokeWidth={l2Down ? 1.5 : 1.15}
          strokeLinejoin="round"
        />
        {/* Upper recessed curvature bevel */}
        <path
          d="M 226 106 C 232 95 242 93 255 93 C 268 93 278 96 284 105"
          fill="none"
          stroke={palette.rimHighlight}
          strokeOpacity={0.55}
          strokeWidth={0.95}
          strokeLinecap="round"
        />
        {/* Inner shadow crease separating L2 rear wall from L1 */}
        <path
          d="M 222 115 C 236 109 272 109 288 114"
          fill="none"
          stroke="#000000"
          strokeOpacity={isLight ? 0.18 : 0.7}
          strokeWidth={1.6}
        />
        <text
          x={255}
          y={106}
          textAnchor="middle"
          fill={l2Down ? accentHex : palette.legendText}
          fillOpacity={l2Down ? 1 : 0.9}
          fontSize={9}
          fontWeight={500}
          fontFamily="var(--font-mono)"
        >
          {showKeyHints ? "L2 [1]" : "L2"}
        </text>
      </motion.g>

      {/* ================= R2 REAR ANALOG TRIGGER ================= */}
      <motion.g
        {...bind("R2", 626, 100)}
        animate={{ y: r2Down ? 5 : 0 }}
        transition={{ duration: 0.085, ease: [0.22, 1, 0.36, 1] }}
      >
        <path
          d="M 588 115 C 594 98 606 89 625 89 C 645 89 657 99 662 117 L 662 124 L 588 124 Z"
          fill={`url(#${gradientId}-shoulder-rear)`}
          stroke={r2Down ? accentHex : palette.rimHighlight}
          strokeOpacity={r2Down ? 1 : 0.78}
          strokeWidth={r2Down ? 1.5 : 1.15}
          strokeLinejoin="round"
        />
        <path
          d="M 596 105 C 602 96 612 93 625 93 C 638 93 648 95 654 106"
          fill="none"
          stroke={palette.rimHighlight}
          strokeOpacity={0.55}
          strokeWidth={0.95}
          strokeLinecap="round"
        />
        <path
          d="M 592 114 C 608 109 644 109 658 115"
          fill="none"
          stroke="#000000"
          strokeOpacity={isLight ? 0.18 : 0.7}
          strokeWidth={1.6}
        />
        <text
          x={625}
          y={106}
          textAnchor="middle"
          fill={r2Down ? accentHex : palette.legendText}
          fillOpacity={r2Down ? 1 : 0.9}
          fontSize={9}
          fontWeight={500}
          fontFamily="var(--font-mono)"
        >
          {showKeyHints ? "R2 [3]" : "R2"}
        </text>
      </motion.g>

      {/* ================= L1 TWO-PLANE SCULPTED BUMPER ================= */}
      <motion.g
        {...bind("L1", 250, 125)}
        animate={{ y: l1Down ? 3.2 : 0 }}
        transition={{ duration: 0.085, ease: [0.22, 1, 0.36, 1] }}
      >
        {/* Dark lower front face of L1 bumper */}
        <path
          d="M 198 142 C 201 124 218 112 252 112 C 280 112 296 118 303 132 L 303 144 C 280 137 256 136 236 138 C 218 139 206 142 198 142 Z"
          fill={`url(#${gradientId}-shoulder)`}
          stroke={l1Down ? accentHex : palette.rimHighlight}
          strokeOpacity={l1Down ? 1 : 0.85}
          strokeWidth={l1Down ? 1.55 : 1.2}
          strokeLinejoin="round"
        />
        {/* Upper tilted top-deck plane of L1 (creates authentic 3D thickness!) */}
        <path
          d="M 205 131 C 214 118 230 114 252 114 C 276 114 290 118 298 128 C 284 126 266 125 248 126 C 230 127 215 129 205 131 Z"
          fill={isLight ? "#FFFFFF" : "#25272F"}
          fillOpacity={isLight ? 0.55 : 0.72}
        />
        {/* Bright specular front edge crease between L1 top plane and front face */}
        <path
          d="M 204 132 C 218 127 238 125 258 125 C 276 125 289 127 299 131"
          fill="none"
          stroke={palette.rimHighlight}
          strokeOpacity={0.62}
          strokeWidth={1.05}
          strokeLinecap="round"
        />
        <text
          x={252}
          y={123.5}
          textAnchor="middle"
          fill={l1Down ? accentHex : palette.legendText}
          fillOpacity={l1Down ? 1 : 0.94}
          fontSize={9.5}
          fontWeight={500}
          fontFamily="var(--font-mono)"
        >
          {showKeyHints ? "L1 [Q]" : "L1"}
        </text>
      </motion.g>

      {/* ================= R1 TWO-PLANE SCULPTED BUMPER ================= */}
      <motion.g
        {...bind("R1", 630, 125)}
        animate={{ y: r1Down ? 3.2 : 0 }}
        transition={{ duration: 0.085, ease: [0.22, 1, 0.36, 1] }}
      >
        <path
          d="M 577 132 C 584 118 600 112 628 112 C 662 112 679 124 682 142 C 674 142 662 139 644 138 C 624 136 600 137 577 144 Z"
          fill={`url(#${gradientId}-shoulder)`}
          stroke={r1Down ? accentHex : palette.rimHighlight}
          strokeOpacity={r1Down ? 1 : 0.85}
          strokeWidth={r1Down ? 1.55 : 1.2}
          strokeLinejoin="round"
        />
        <path
          d="M 582 128 C 590 118 604 114 628 114 C 650 114 666 118 675 131 C 665 129 650 127 632 126 C 614 125 596 126 582 128 Z"
          fill={isLight ? "#FFFFFF" : "#25272F"}
          fillOpacity={isLight ? 0.55 : 0.72}
        />
        <path
          d="M 581 131 C 591 127 604 125 622 125 C 642 125 662 127 676 132"
          fill="none"
          stroke={palette.rimHighlight}
          strokeOpacity={0.62}
          strokeWidth={1.05}
          strokeLinecap="round"
        />
        <text
          x={628}
          y={123.5}
          textAnchor="middle"
          fill={r1Down ? accentHex : palette.legendText}
          fillOpacity={r1Down ? 1 : 0.94}
          fontSize={9.5}
          fontWeight={500}
          fontFamily="var(--font-mono)"
        >
          {showKeyHints ? "R1 [E]" : "R1"}
        </text>
      </motion.g>
    </g>
  );
}
