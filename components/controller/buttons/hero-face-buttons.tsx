"use client";

import * as React from "react";
import { motion } from "motion/react";
import {
  type ChassisFinishId,
  type ChassisPalette,
  type ControlButtonId,
  type GlyphMode,
} from "@/lib/controller-types";

export interface HeroFaceButtonsProps {
  finish: ChassisFinishId;
  glyphMode: GlyphMode;
  palette: ChassisPalette;
  accentHex: string;
  showKeyHints: boolean;
  isPressed: (id: ControlButtonId) => boolean;
  onPress: (
    id: ControlButtonId,
    pressed: boolean,
    cx: number,
    cy: number,
    color: string
  ) => void;
}

export function HeroFaceButtons({
  finish,
  glyphMode,
  palette,
  accentHex,
  showKeyHints,
  isPressed,
  onPress,
}: HeroFaceButtonsProps) {
  const uid = React.useId();
  const isLight = finish === "alabaster";

  // Centered at (644, 240) with bold button caps matching reference Angle View sheet
  const buttons: Array<{
    id: ControlButtonId;
    cx: number;
    cy: number;
    abxy: string;
    keyHint: string;
    strokeColor: string;
  }> = [
    {
      id: "TRIANGLE",
      cx: 644,
      cy: 193,
      abxy: "Y",
      keyHint: "I",
      strokeColor: isLight ? "#1B8A6E" : "#56C7A9",
    },
    {
      id: "CIRCLE",
      cx: 691,
      cy: 240,
      abxy: "B",
      keyHint: "L",
      strokeColor: accentHex,
    },
    {
      id: "CROSS",
      cx: 644,
      cy: 287,
      abxy: "A",
      keyHint: "K",
      strokeColor: isLight ? "#3160AD" : "#7AA0E2",
    },
    {
      id: "SQUARE",
      cx: 597,
      cy: 240,
      abxy: "X",
      keyHint: "J",
      strokeColor: isLight ? "#B24A6F" : "#DF89A7",
    },
  ];

  return (
    <g>
      <defs>
        <radialGradient id={`${uid}-dish`} cx="48%" cy="42%" r="55%">
          <stop offset="0%" stopColor={isLight ? "#C1C7D2" : "#040406"} />
          <stop offset="78%" stopColor={isLight ? "#D8DDE6" : "#0B0C10"} />
          <stop offset="100%" stopColor={palette.bodyMid} stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`${uid}-cap`} cx="45%" cy="26%" r="68%">
          <stop offset="0%" stopColor={isLight ? "#FFFFFF" : "#282B33"} />
          <stop offset="54%" stopColor={isLight ? "#EAECEF" : "#111216"} />
          <stop offset="100%" stopColor={isLight ? "#CFD4DF" : "#070709"} />
        </radialGradient>
      </defs>

      {/* Recessed circular dome matching D-pad pod */}
      <circle cx={644} cy={240} r={71} fill={`url(#${uid}-dish)`} />
      <circle
        cx={644}
        cy={240}
        r={70}
        fill="none"
        stroke={palette.rimHighlight}
        strokeOpacity={0.34}
        strokeWidth={1.05}
      />
      <path
        d="M 592 192 A 70 70 0 0 1 696 192"
        fill="none"
        stroke={palette.rimHighlight}
        strokeOpacity={0.38}
        strokeWidth={1.1}
        strokeLinecap="round"
      />

      {buttons.map((btn) => {
        const active = isPressed(btn.id);
        return (
          <g key={btn.id}>
            {/* Recessed cylindrical button skirt shadow */}
            <circle
              cx={btn.cx}
              cy={btn.cy + 2.2}
              r={23}
              fill="#000000"
              fillOpacity={isLight ? 0.16 : 0.78}
            />

            <motion.g
              role="button"
              tabIndex={0}
              aria-label={`${btn.id} button`}
              aria-pressed={active}
              onPointerDown={(e) => {
                e.stopPropagation();
                e.currentTarget.setPointerCapture(e.pointerId);
                onPress(btn.id, true, btn.cx, btn.cy, btn.strokeColor);
              }}
              onPointerUp={(e) => {
                e.stopPropagation();
                if (e.currentTarget.hasPointerCapture(e.pointerId)) {
                  e.currentTarget.releasePointerCapture(e.pointerId);
                }
                onPress(btn.id, false, btn.cx, btn.cy, btn.strokeColor);
              }}
              onPointerCancel={() => onPress(btn.id, false, btn.cx, btn.cy, btn.strokeColor)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  onPress(btn.id, true, btn.cx, btn.cy, btn.strokeColor);
                }
              }}
              onKeyUp={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  onPress(btn.id, false, btn.cx, btn.cy, btn.strokeColor);
                }
              }}
              animate={{ scale: active ? 0.91 : 1, y: active ? 2 : 0 }}
              style={{ transformOrigin: `${btn.cx}px ${btn.cy}px`, touchAction: "none" }}
              transition={{ duration: 0.085, ease: [0.22, 1, 0.36, 1] }}
              className="cursor-pointer outline-none"
            >
              {/* Gloss-matte domed face button */}
              <circle
                cx={btn.cx}
                cy={btn.cy}
                r={21.5}
                fill={active ? btn.strokeColor : `url(#${uid}-cap)`}
                fillOpacity={active ? 0.26 : 1}
                stroke={active ? btn.strokeColor : palette.rimHighlight}
                strokeOpacity={active ? 1 : 0.72}
                strokeWidth={active ? 1.55 : 1.15}
              />
              {/* Glossy upper specular crescent */}
              <path
                d={`M ${btn.cx - 13} ${btn.cy - 11.5} A 18 18 0 0 1 ${btn.cx + 13} ${btn.cy - 11.5}`}
                fill="none"
                stroke={palette.rimHighlight}
                strokeOpacity={0.42}
                strokeWidth={1}
                strokeLinecap="round"
              />

              {glyphMode === "shapes" ? (
                <>
                  {btn.id === "TRIANGLE" && (
                    <polygon
                      points={`${btn.cx},${btn.cy - 9.5} ${btn.cx + 10},${btn.cy + 7.5} ${btn.cx - 10},${btn.cy + 7.5}`}
                      fill="none"
                      stroke={btn.strokeColor}
                      strokeWidth={1.75}
                      strokeLinejoin="round"
                    />
                  )}
                  {btn.id === "CIRCLE" && (
                    <circle
                      cx={btn.cx}
                      cy={btn.cy}
                      r={9}
                      fill="none"
                      stroke={btn.strokeColor}
                      strokeWidth={1.75}
                    />
                  )}
                  {btn.id === "CROSS" && (
                    <g stroke={btn.strokeColor} strokeWidth={1.75} strokeLinecap="round">
                      <line x1={btn.cx - 7.8} y1={btn.cy - 7.8} x2={btn.cx + 7.8} y2={btn.cy + 7.8} />
                      <line x1={btn.cx + 7.8} y1={btn.cy - 7.8} x2={btn.cx - 7.8} y2={btn.cy + 7.8} />
                    </g>
                  )}
                  {btn.id === "SQUARE" && (
                    <rect
                      x={btn.cx - 7.8}
                      y={btn.cy - 7.8}
                      width={15.6}
                      height={15.6}
                      rx={1.2}
                      fill="none"
                      stroke={btn.strokeColor}
                      strokeWidth={1.75}
                    />
                  )}
                </>
              ) : (
                <text
                  x={btn.cx}
                  y={btn.cy + 5.2}
                  textAnchor="middle"
                  fill={btn.strokeColor}
                  fontSize={15}
                  fontWeight={500}
                  fontFamily="var(--font-mono)"
                >
                  {btn.abxy}
                </text>
              )}

              {showKeyHints && (
                <text
                  x={btn.cx + 19}
                  y={btn.cy - 17}
                  textAnchor="middle"
                  fill={palette.legendMuted}
                  fontSize={8.5}
                  fontFamily="var(--font-mono)"
                >
                  {btn.keyHint}
                </text>
              )}
            </motion.g>
          </g>
        );
      })}
    </g>
  );
}
