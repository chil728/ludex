"use client";

import * as React from "react";
import { motion } from "motion/react";
import { type ChassisPalette, type ControlButtonId } from "@/lib/controller-types";

export interface HeroDpadProps {
  palette: ChassisPalette;
  accentHex: string;
  isPressed: (id: ControlButtonId) => boolean;
  onPress: (id: ControlButtonId, pressed: boolean, cx: number, cy: number) => void;
}

// Wide, bold sculpted DualShock 4 shield-shaped D-pad petals matching reference Angle View sheet
// Centered at (236, 240) inside r = 68 recessed circular dome
const DPAD_KEYS: Array<{
  id: ControlButtonId;
  d: string;
  innerD: string;
  cx: number;
  cy: number;
  dx: number;
  dy: number;
}> = [
  {
    id: "UP",
    d: "M 218 188 C 218 180 225 176 236 176 C 247 176 254 180 254 188 L 254 215 C 254 219 251 222 248 225 L 236 235 L 224 225 C 221 222 218 219 218 215 Z",
    innerD: "M 222 189 C 222 184 227 181 236 181 C 245 181 250 184 250 189 L 250 214 L 236 227 L 222 214 Z",
    cx: 236,
    cy: 205,
    dx: 0,
    dy: 2.2,
  },
  {
    id: "DOWN",
    d: "M 218 292 C 218 300 225 304 236 304 C 247 304 254 300 254 292 L 254 265 C 254 261 251 258 248 255 L 236 245 L 224 255 C 221 258 218 261 218 265 Z",
    innerD: "M 222 291 C 222 296 227 299 236 299 C 245 299 250 296 250 291 L 250 266 L 236 253 L 222 266 Z",
    cx: 236,
    cy: 275,
    dx: 0,
    dy: -2.2,
  },
  {
    id: "LEFT",
    d: "M 184 222 C 176 222 172 229 172 240 C 172 251 176 258 184 258 L 211 258 C 215 258 218 255 221 252 L 231 240 L 221 228 C 218 225 215 222 211 222 Z",
    innerD: "M 185 226 C 180 226 177 231 177 240 C 177 249 180 254 185 254 L 210 254 L 223 240 L 210 226 Z",
    cx: 201,
    cy: 240,
    dx: 2.2,
    dy: 0,
  },
  {
    id: "RIGHT",
    d: "M 288 222 C 296 222 300 229 300 240 C 300 251 296 258 288 258 L 261 258 C 257 258 254 255 251 252 L 241 240 L 251 228 C 254 225 257 222 261 222 Z",
    innerD: "M 287 226 C 292 226 295 231 295 240 C 295 249 292 254 287 254 L 262 254 L 249 240 L 262 226 Z",
    cx: 271,
    cy: 240,
    dx: -2.2,
    dy: 0,
  },
];

export function HeroDpad({ palette, accentHex, isPressed, onPress }: HeroDpadProps) {
  const uid = React.useId();
  const isLight = palette.id === "alabaster";

  return (
    <g>
      <defs>
        <radialGradient id={`${uid}-dish`} cx="48%" cy="42%" r="55%">
          <stop offset="0%" stopColor={isLight ? "#C1C7D2" : "#040406"} />
          <stop offset="78%" stopColor={isLight ? "#D8DDE6" : "#0B0C10"} />
          <stop offset="100%" stopColor={palette.bodyMid} stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${uid}-petal`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor={isLight ? "#F8F9FB" : "#252830"} />
          <stop offset="48%" stopColor={isLight ? "#E6E8EE" : "#111216"} />
          <stop offset="100%" stopColor={isLight ? "#CFD4DE" : "#08090B"} />
        </linearGradient>
      </defs>

      {/* Recessed circular dome matching reference D-pad housing */}
      <circle cx={236} cy={240} r={71} fill={`url(#${uid}-dish)`} />
      <circle
        cx={236}
        cy={240}
        r={70}
        fill="none"
        stroke={palette.rimHighlight}
        strokeOpacity={0.34}
        strokeWidth={1.05}
      />
      {/* Upper-left studio catchlight on circular dome rim */}
      <path
        d="M 184 192 A 70 70 0 0 1 288 192"
        fill="none"
        stroke={palette.rimHighlight}
        strokeOpacity={0.38}
        strokeWidth={1.1}
        strokeLinecap="round"
      />

      {DPAD_KEYS.map((key) => {
        const active = isPressed(key.id);
        return (
          <motion.g
            key={key.id}
            role="button"
            tabIndex={0}
            aria-label={`${key.id} button`}
            aria-pressed={active}
            onPointerDown={(e) => {
              e.stopPropagation();
              e.currentTarget.setPointerCapture(e.pointerId);
              onPress(key.id, true, key.cx, key.cy);
            }}
            onPointerUp={(e) => {
              e.stopPropagation();
              if (e.currentTarget.hasPointerCapture(e.pointerId)) {
                e.currentTarget.releasePointerCapture(e.pointerId);
              }
              onPress(key.id, false, key.cx, key.cy);
            }}
            onPointerCancel={() => onPress(key.id, false, key.cx, key.cy)}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                onPress(key.id, true, key.cx, key.cy);
              }
            }}
            onKeyUp={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                onPress(key.id, false, key.cx, key.cy);
              }
            }}
            animate={{
              x: active ? key.dx : 0,
              y: active ? key.dy : 0,
              scale: active ? 0.94 : 1,
            }}
            style={{ transformOrigin: `${key.cx}px ${key.cy}px`, touchAction: "none" }}
            transition={{ duration: 0.085, ease: [0.22, 1, 0.36, 1] }}
            className="cursor-pointer outline-none"
          >
            {/* Deep recessed base wall */}
            <path
              d={key.d}
              fill="#000000"
              fillOpacity={isLight ? 0.16 : 0.72}
              transform="translate(0, 3)"
            />
            {/* Sculpted shield outer rim */}
            <path
              d={key.d}
              fill={active ? accentHex : `url(#${uid}-petal)`}
              fillOpacity={active ? 0.28 : 1}
              stroke={active ? accentHex : palette.rimHighlight}
              strokeOpacity={active ? 1 : 0.78}
              strokeWidth={active ? 1.55 : 1.2}
              strokeLinejoin="round"
            />
            {/* Concave inner bevel slope */}
            <path
              d={key.innerD}
              fill="none"
              stroke={palette.rimHighlight}
              strokeOpacity={0.22}
              strokeWidth={0.85}
              strokeLinejoin="round"
            />
          </motion.g>
        );
      })}
    </g>
  );
}
