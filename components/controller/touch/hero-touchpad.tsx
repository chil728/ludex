"use client";

import * as React from "react";
import { motion } from "motion/react";
import { type ChassisPalette, type TouchpadPoint } from "@/lib/controller-types";

// Authentic DualShock 4 micro-dot grid (leaves clean smooth upper lip above dots)
const TOUCHPAD_DOTS: Array<{ x: number; y: number }> = (() => {
  const dots: Array<{ x: number; y: number }> = [];
  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 23; c++) {
      dots.push({ x: 356 + c * 7.65, y: 175 + r * 7.6 });
    }
  }
  return dots;
})();

export interface HeroTouchpadProps {
  palette: ChassisPalette;
  accentHex: string;
  pressed: boolean;
  trackingEnabled: boolean;
  touchpad: TouchpadPoint;
  onPress: (pressed: boolean) => void;
  onTouchpadChange: (point: TouchpadPoint) => void;
}

export function HeroTouchpad({
  palette,
  accentHex,
  pressed,
  trackingEnabled,
  touchpad,
  onPress,
  onTouchpadChange,
}: HeroTouchpadProps) {
  const touchpadRef = React.useRef<SVGPathElement | null>(null);
  const draggingRef = React.useRef(false);
  const uid = React.useId();

  const updateFromEvent = (clientX: number, clientY: number, active: boolean) => {
    const rect = touchpadRef.current?.getBoundingClientRect();
    if (!rect) return;
    const nx = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    const ny = Math.max(0, Math.min(1, (clientY - rect.top) / rect.height));
    onTouchpadChange({
      active,
      x: Number(nx.toFixed(2)),
      y: Number(ny.toFixed(2)),
    });
  };

  // Compact landscape DualShock 4 touchpad matching reference aspect ratio (~196x104)
  const troughD =
    "M 340 144 L 540 144 L 535 236 C 534.5 245 527.5 251 518.5 251 L 361.5 251 C 352.5 251 345.5 245 345 236 Z";
  const plateD =
    "M 344 148 L 536 148 L 531.5 234 C 531 241 525.5 246 518.5 246 L 361.5 246 C 354.5 246 349 241 348.5 234 Z";

  return (
    <motion.g
      animate={{ scale: pressed ? 0.992 : 1 }}
      style={{ transformOrigin: "440px 197px" }}
      transition={{ duration: 0.085, ease: [0.22, 1, 0.36, 1] }}
    >
      <defs>
        <linearGradient id={`${uid}-plate`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor={palette.bodyTop} />
          <stop offset="18%" stopColor={palette.bodyMid} />
          <stop offset="100%" stopColor={palette.wellFill} />
        </linearGradient>
      </defs>

      {/* Recessed bezel trough */}
      <path
        d={troughD}
        fill="#000000"
        fillOpacity={palette.id === "alabaster" ? 0.16 : 0.78}
        stroke={pressed || touchpad.active ? accentHex : palette.rimHighlight}
        strokeOpacity={pressed || touchpad.active ? 1 : 0.72}
        strokeWidth={1.3}
        strokeLinejoin="round"
      />

      {/* Interactive capacitive plate */}
      <path
        ref={touchpadRef}
        d={plateD}
        fill={`url(#${uid}-plate)`}
        stroke={palette.innerLine}
        strokeWidth={0.8}
        role="button"
        tabIndex={0}
        aria-label="Capacitive touchpad surface"
        className="cursor-crosshair outline-none"
        style={{ touchAction: "none" }}
        onPointerDown={(e) => {
          e.stopPropagation();
          e.currentTarget.setPointerCapture(e.pointerId);
          draggingRef.current = true;
          onPress(true);
          if (trackingEnabled) updateFromEvent(e.clientX, e.clientY, true);
        }}
        onPointerMove={(e) => {
          if (!draggingRef.current || !trackingEnabled) return;
          updateFromEvent(e.clientX, e.clientY, true);
        }}
        onPointerUp={(e) => {
          if (e.currentTarget.hasPointerCapture(e.pointerId)) {
            e.currentTarget.releasePointerCapture(e.pointerId);
          }
          draggingRef.current = false;
          onPress(false);
          onTouchpadChange({ ...touchpad, active: false });
        }}
        onPointerCancel={() => {
          draggingRef.current = false;
          onPress(false);
          onTouchpadChange({ ...touchpad, active: false });
        }}
      />

      {/* Smooth glossy upper lightbar divider line */}
      <line
        x1={347}
        y1={165}
        x2={533}
        y2={165}
        stroke={touchpad.active || pressed ? accentHex : palette.rimHighlight}
        strokeOpacity={touchpad.active || pressed ? 1 : 0.5}
        strokeWidth={1.25}
      />

      {/* Fine Micro-Perforation Dot Matrix */}
      <g pointerEvents="none">
        {TOUCHPAD_DOTS.map((dot, idx) => (
          <circle
            key={idx}
            cx={dot.x}
            cy={dot.y}
            r={0.95}
            fill={palette.dotColor}
          />
        ))}
      </g>

      {/* Live Crosshair Reticle when touching */}
      {touchpad.active && trackingEnabled && (
        <g pointerEvents="none">
          <line
            x1={349}
            y1={152 + touchpad.y * 90}
            x2={531}
            y2={152 + touchpad.y * 90}
            stroke={accentHex}
            strokeOpacity={0.5}
            strokeWidth={0.85}
          />
          <line
            x1={349 + touchpad.x * 182}
            y1={150}
            x2={349 + touchpad.x * 182}
            y2={244}
            stroke={accentHex}
            strokeOpacity={0.5}
            strokeWidth={0.85}
          />
          <circle
            cx={349 + touchpad.x * 182}
            cy={152 + touchpad.y * 90}
            r={6.5}
            fill="none"
            stroke={accentHex}
            strokeWidth={1.4}
          />
          <circle
            cx={349 + touchpad.x * 182}
            cy={152 + touchpad.y * 90}
            r={1.8}
            fill={accentHex}
          />
        </g>
      )}
    </motion.g>
  );
}
