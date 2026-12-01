"use client";

import * as React from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  CHASSIS_FINISHES,
  SIGNAL_TRIMS,
  type ControlButtonId,
  type ControllerConfig,
  type StickVector,
  type TouchpadPoint,
} from "@/lib/controller-types";
import { HeroAnalogStick } from "@/components/controller/analog/hero-analog-stick";
import { HeroDpad } from "@/components/controller/buttons/hero-dpad";
import { HeroFaceButtons } from "@/components/controller/buttons/hero-face-buttons";
import { HeroShoulders } from "@/components/controller/buttons/hero-shoulders";
import { HeroSystemButtons } from "@/components/controller/buttons/hero-system-buttons";
import { HeroTouchpad } from "@/components/controller/touch/hero-touchpad";

export interface HardwareControllerProps {
  config: ControllerConfig;
  pressedButtons: Set<ControlButtonId>;
  leftStick: StickVector;
  rightStick: StickVector;
  touchpad: TouchpadPoint;
  hapticPulseKey?: number;
  onButtonChange: (id: ControlButtonId, pressed: boolean) => void;
  onStickChange: (side: "L" | "R", vector: StickVector) => void;
  onTouchpadChange: (point: TouchpadPoint) => void;
}

// Accurate DualShock 4 Angle-View silhouette (symmetrical around x = 440):
// Vertical-tapered ergonomic grips with curved heel caps, tight inner turret arches, raised center bridge
const CHASSIS_PATH =
  "M 332 144 L 548 144 " +
  "C 574 144 598 128 638 130 " +
  "C 686 132 720 166 728 228 " +
  "C 735 288 738 368 728 416 " +
  "C 720 450 694 470 664 464 " +
  "C 632 458 614 420 598 370 " +
  "C 594 356 590 350 580 352 " +
  "C 562 374 528 380 502 362 " +
  "C 486 351 470 344 440 344 " +
  "C 410 344 394 351 378 362 " +
  "C 352 380 318 374 300 352 " +
  "C 290 350 286 356 282 370 " +
  "C 266 420 248 458 216 464 " +
  "C 186 470 160 450 152 416 " +
  "C 142 368 145 288 152 228 " +
  "C 160 166 194 132 242 130 " +
  "C 282 128 306 144 332 144 Z";

const INNER_CONTOUR_PATH =
  "M 335 150 L 545 150 " +
  "C 572 150 596 134 636 136 " +
  "C 680 138 712 170 720 230 " +
  "C 727 288 730 365 720 412 " +
  "C 713 442 690 460 664 455 " +
  "C 636 450 620 414 604 364 " +
  "C 599 348 592 342 580 344 " +
  "C 561 366 528 372 503 354 " +
  "C 487 343 470 337 440 337 " +
  "C 410 337 393 343 377 354 " +
  "C 352 372 319 366 300 344 " +
  "C 288 342 281 348 276 364 " +
  "C 260 414 244 450 216 455 " +
  "C 190 460 167 442 160 412 " +
  "C 150 365 153 288 160 230 " +
  "C 168 170 200 138 244 136 " +
  "C 284 134 308 150 335 150 Z";

export function HardwareController({
  config,
  pressedButtons,
  leftStick,
  rightStick,
  touchpad,
  hapticPulseKey = 0,
  onButtonChange,
  onStickChange,
  onTouchpadChange,
}: HardwareControllerProps) {
  const palette = CHASSIS_FINISHES[config.finish];
  const accentHex = SIGNAL_TRIMS[config.trim].hex;
  const gradientId = React.useId();
  const isLight = config.finish === "alabaster";

  const [ripples, setRipples] = React.useState<
    Array<{ id: number; x: number; y: number; color: string }>
  >([]);
  const rippleSeqRef = React.useRef(0);

  const spawnRipple = React.useCallback((x: number, y: number, color: string) => {
    const id = ++rippleSeqRef.current;
    setRipples((prev) => [...prev.slice(-5), { id, x, y, color }]);
    window.setTimeout(() => {
      setRipples((prev) => prev.filter((item) => item.id !== id));
    }, 360);
  }, []);

  const isPressed = (id: ControlButtonId) => pressedButtons.has(id);

  const handlePress = (
    id: ControlButtonId,
    pressed: boolean,
    cx: number,
    cy: number,
    color = accentHex
  ) => {
    onButtonChange(id, pressed);
    if (pressed) spawnRipple(cx, cy, color);
  };

  return (
    <motion.div
      key={hapticPulseKey > 0 ? `haptic-${hapticPulseKey}` : "idle"}
      animate={
        hapticPulseKey > 0 && config.haptics
          ? { x: [0, -2, 2, -1, 0], y: [0, 1, -1, 0] }
          : { x: 0, y: 0 }
      }
      transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
      className="relative mx-auto w-full max-w-[780px] select-none"
    >
      <svg
        viewBox="110 72 660 416"
        className="h-auto w-full overflow-visible"
        role="group"
        aria-label="Interactive Ludex hardware game controller"
      >
        <defs>
          {/* Matte obsidian / studio-lit chassis surface */}
          <linearGradient id={`${gradientId}-body`} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor={isLight ? "#FAFBFD" : "#1C1E24"} />
            <stop offset="28%" stopColor={palette.bodyMid} />
            <stop offset="72%" stopColor={palette.bodyBottom} />
            <stop offset="100%" stopColor={isLight ? "#D2D6DF" : "#060608"} />
          </linearGradient>

          {/* Studio key-light rim contour */}
          <linearGradient id={`${gradientId}-rim`} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor={palette.rimHighlight} stopOpacity="0.96" />
            <stop offset="28%" stopColor={palette.rimHighlight} stopOpacity="0.58" />
            <stop offset="65%" stopColor={palette.rimBase} stopOpacity="0.88" />
            <stop offset="100%" stopColor={palette.rimHighlight} stopOpacity="0.76" />
          </linearGradient>

          {/* Front L1/R1 shoulder bumper gradient */}
          <linearGradient id={`${gradientId}-shoulder`} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor={isLight ? "#FFFFFF" : "#262932"} />
            <stop offset="52%" stopColor={palette.bodyTop} />
            <stop offset="100%" stopColor={palette.wellFill} />
          </linearGradient>

          {/* Rear L2/R2 recessed trigger gradient */}
          <linearGradient id={`${gradientId}-shoulder-rear`} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor={isLight ? "#ECEEF2" : "#1E2027"} />
            <stop offset="65%" stopColor={palette.bodyBottom} />
            <stop offset="100%" stopColor={palette.wellFill} />
          </linearGradient>

          {/* Sculpted 3D grip roll-off */}
          <radialGradient id={`${gradientId}-grip-l`} cx="24%" cy="62%" r="40%">
            <stop offset="0%" stopColor={palette.rimHighlight} stopOpacity={isLight ? 0.35 : 0.13} />
            <stop offset="100%" stopColor={palette.bodyBottom} stopOpacity="0" />
          </radialGradient>
          <radialGradient id={`${gradientId}-grip-r`} cx="76%" cy="62%" r="40%">
            <stop offset="0%" stopColor={palette.rimHighlight} stopOpacity={isLight ? 0.35 : 0.13} />
            <stop offset="100%" stopColor={palette.bodyBottom} stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Two-Plane Sculpted Shoulder Triggers (L2 / L1 / R2 / R1) */}
        <HeroShoulders
          gradientId={gradientId}
          palette={palette}
          accentHex={accentHex}
          showKeyHints={config.showKeyHints}
          isPressed={isPressed}
          onPress={(id, pressed, cx, cy) => handlePress(id, pressed, cx, cy)}
        />

        {/* Grounded silhouette drop shadow */}
        <path
          d={CHASSIS_PATH}
          fill="#000000"
          fillOpacity={isLight ? 0.14 : 0.38}
          transform="translate(0, 7)"
          pointerEvents="none"
        />

        {/* Main Sculpted Chassis Body */}
        <path
          d={CHASSIS_PATH}
          fill={`url(#${gradientId}-body)`}
          stroke={`url(#${gradientId}-rim)`}
          strokeWidth={1.65}
          strokeLinejoin="round"
        />

        {/* Grip Volume Highlights */}
        <path d={CHASSIS_PATH} fill={`url(#${gradientId}-grip-l)`} pointerEvents="none" />
        <path d={CHASSIS_PATH} fill={`url(#${gradientId}-grip-r)`} pointerEvents="none" />

        {/* Inner Machined Chamfer */}
        <path
          d={INNER_CONTOUR_PATH}
          fill="none"
          stroke={palette.innerLine}
          strokeWidth={0.85}
        />

        {/* DualShock 4 Front-Shell to Rear-Grip Parting Seams */}
        <path
          d="M 152 316 C 190 326 236 334 278 364"
          fill="none"
          stroke={palette.rimBase}
          strokeOpacity={0.5}
          strokeWidth={1}
        />
        <path
          d="M 728 316 C 690 326 644 334 602 364"
          fill="none"
          stroke={palette.rimBase}
          strokeOpacity={0.5}
          strokeWidth={1}
        />

        {/* Curved Lower Grip Heel Seam & Specular Crescent (matching reference Angle View sheet) */}
        <path
          d="M 164 434 C 180 448 206 452 232 442"
          fill="none"
          stroke={palette.rimHighlight}
          strokeOpacity={0.38}
          strokeWidth={1}
          strokeLinecap="round"
        />
        <path
          d="M 162 442 C 178 460 206 465 232 455"
          fill="none"
          stroke={palette.rimHighlight}
          strokeOpacity={0.54}
          strokeWidth={1.35}
          strokeLinecap="round"
        />
        <path
          d="M 716 434 C 700 448 674 452 648 442"
          fill="none"
          stroke={palette.rimHighlight}
          strokeOpacity={0.38}
          strokeWidth={1}
          strokeLinecap="round"
        />
        <path
          d="M 718 442 C 702 460 674 465 648 455"
          fill="none"
          stroke={palette.rimHighlight}
          strokeOpacity={0.54}
          strokeWidth={1.35}
          strokeLinecap="round"
        />

        {/* Tapered Dot-Matrix Capacitive Touchpad */}
        <HeroTouchpad
          palette={palette}
          accentHex={accentHex}
          pressed={isPressed("TOUCHPAD")}
          trackingEnabled={config.touchpadTracking}
          touchpad={touchpad}
          onPress={(pressed) => handlePress("TOUCHPAD", pressed, 440, 197)}
          onTouchpadChange={onTouchpadChange}
        />

        {/* Share/Options Pills, Speaker Grille, and Home Button */}
        <HeroSystemButtons
          palette={palette}
          accentHex={accentHex}
          isPressed={isPressed}
          onPress={(id, pressed, cx, cy) => handlePress(id, pressed, cx, cy)}
        />

        {/* Bold Sculpted Shield D-Pad */}
        <HeroDpad
          palette={palette}
          accentHex={accentHex}
          isPressed={isPressed}
          onPress={(id, pressed, cx, cy) => handlePress(id, pressed, cx, cy)}
        />

        {/* Domed Face Action Buttons */}
        <HeroFaceButtons
          finish={config.finish}
          glyphMode={config.glyphMode}
          palette={palette}
          accentHex={accentHex}
          showKeyHints={config.showKeyHints}
          isPressed={isPressed}
          onPress={handlePress}
        />

        {/* Dual 3D-Barrel Rubberized Analog Joysticks */}
        <HeroAnalogStick
          cx={336}
          cy={326}
          side="L"
          vector={leftStick}
          pressed={isPressed("L3")}
          deadzone={config.deadzone}
          palette={palette}
          accentHex={accentHex}
          showKeyHints={config.showKeyHints}
          onStickChange={onStickChange}
          onClickPress={(p) => handlePress("L3", p, 336, 326)}
        />

        <HeroAnalogStick
          cx={544}
          cy={326}
          side="R"
          vector={rightStick}
          pressed={isPressed("R3")}
          deadzone={config.deadzone}
          palette={palette}
          accentHex={accentHex}
          showKeyHints={config.showKeyHints}
          onStickChange={onStickChange}
          onClickPress={(p) => handlePress("R3", p, 544, 326)}
        />

        {/* Crisp 1px Mechanical Press Ripples */}
        <AnimatePresence>
          {ripples.map((r) => (
            <motion.circle
              key={r.id}
              cx={r.x}
              cy={r.y}
              r={14}
              fill="none"
              stroke={r.color}
              strokeWidth={1.3}
              pointerEvents="none"
              initial={{ r: 14, opacity: 0.85 }}
              animate={{ r: 42, opacity: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
            />
          ))}
        </AnimatePresence>
      </svg>
    </motion.div>
  );
}
