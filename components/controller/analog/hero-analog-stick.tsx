"use client";

import * as React from "react";
import { motion, useMotionValue, useSpring, useTransform } from "motion/react";
import {
  type ChassisPalette,
  type StickVector,
} from "@/lib/controller-types";

const STICK_MAX_TRAVEL = 20;

function applyDeadzone(val: number, deadzone: number): number {
  const abs = Math.abs(val);
  if (abs < deadzone) return 0;
  const scaled = (abs - deadzone) / (1 - deadzone);
  return Math.sign(val) * Math.min(1, scaled);
}

export interface HeroAnalogStickProps {
  cx: number;
  cy: number;
  side: "L" | "R";
  vector: StickVector;
  pressed: boolean;
  deadzone: number;
  palette: ChassisPalette;
  accentHex: string;
  showKeyHints: boolean;
  onStickChange: (side: "L" | "R", v: StickVector) => void;
  onClickPress: (pressed: boolean) => void;
}

export function HeroAnalogStick({
  cx,
  cy,
  side,
  vector,
  pressed,
  deadzone,
  palette,
  accentHex,
  showKeyHints,
  onStickChange,
  onClickPress,
}: HeroAnalogStickProps) {
  const groupRef = React.useRef<SVGGElement | null>(null);
  const draggingRef = React.useRef(false);
  const movedRef = React.useRef(false);
  const [dragging, setDragging] = React.useState(false);
  const uid = React.useId();

  const targetX = useMotionValue(0);
  const targetY = useMotionValue(0);
  const springX = useSpring(targetX, { stiffness: 450, damping: 30, mass: 0.46 });
  const springY = useSpring(targetY, { stiffness: 450, damping: 30, mass: 0.46 });

  // 3D perspective barrel offset beneath the rubber head (creates hardware controller depth)
  const stalkX = useTransform(springX, (v) => v * 0.48);
  const stalkY = useTransform(springY, (v) => v * 0.48);
  const barrelX = useTransform(springX, (v) => v * 0.84);
  const barrelY = useTransform(springY, (v) => v * 0.84);

  React.useEffect(() => {
    if (!draggingRef.current) {
      targetX.set(vector.x * STICK_MAX_TRAVEL);
      targetY.set(vector.y * STICK_MAX_TRAVEL);
    }
  }, [vector.x, vector.y, targetX, targetY]);

  const computeFromPointer = (clientX: number, clientY: number) => {
    const svg = groupRef.current?.ownerSVGElement;
    if (!svg) return;
    const ctm = svg.getScreenCTM();
    if (!ctm) return;
    const pt = svg.createSVGPoint();
    pt.x = clientX;
    pt.y = clientY;
    const svgPt = pt.matrixTransform(ctm.inverse());
    const dx = svgPt.x - cx;
    const dy = svgPt.y - cy;
    const dist = Math.hypot(dx, dy);
    const clamped = Math.min(dist, STICK_MAX_TRAVEL);
    const angle = Math.atan2(dy, dx);
    const ox = dist > 0 ? Math.cos(angle) * clamped : 0;
    const oy = dist > 0 ? Math.sin(angle) * clamped : 0;

    targetX.set(ox);
    targetY.set(oy);

    const rawX = ox / STICK_MAX_TRAVEL;
    const rawY = oy / STICK_MAX_TRAVEL;
    onStickChange(side, {
      x: Number(applyDeadzone(rawX, deadzone).toFixed(2)),
      y: Number(applyDeadzone(rawY, deadzone).toFixed(2)),
    });
  };

  const handlePointerDown = (e: React.PointerEvent<SVGGElement>) => {
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    draggingRef.current = true;
    movedRef.current = false;
    setDragging(true);
    computeFromPointer(e.clientX, e.clientY);
  };

  const handlePointerMove = (e: React.PointerEvent<SVGGElement>) => {
    if (!draggingRef.current) return;
    movedRef.current = true;
    computeFromPointer(e.clientX, e.clientY);
  };

  const handlePointerEnd = (e: React.PointerEvent<SVGGElement>) => {
    if (!draggingRef.current) return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    draggingRef.current = false;
    setDragging(false);
    targetX.set(0);
    targetY.set(0);
    onStickChange(side, { x: 0, y: 0 });
    if (!movedRef.current) {
      onClickPress(true);
      window.setTimeout(() => onClickPress(false), 140);
    }
  };

  const isActive = dragging || pressed || Math.hypot(vector.x, vector.y) > 0.02;
  const isLight = palette.id === "alabaster";

  return (
    <g
      ref={groupRef}
      role="slider"
      tabIndex={0}
      aria-label={side === "L" ? "Left analog stick" : "Right analog stick"}
      aria-valuemin={-1}
      aria-valuemax={1}
      aria-valuenow={vector.x}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerEnd}
      onPointerCancel={handlePointerEnd}
      className="cursor-grab active:cursor-grabbing outline-none"
      style={{ touchAction: "none" }}
    >
      <defs>
        {/* Recessed gimbal housing well */}
        <radialGradient id={`${uid}-well`} cx="50%" cy="42%" r="56%">
          <stop offset="0%" stopColor={isLight ? "#AEB5C2" : "#020203"} />
          <stop offset="72%" stopColor={isLight ? "#C8CED9" : "#0B0C0F"} />
          <stop offset="100%" stopColor={isLight ? "#DCE0E8" : "#1D1F25"} />
        </radialGradient>

        {/* 3D cylindrical underside barrel of thumbstick */}
        <linearGradient id={`${uid}-barrel`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor={isLight ? "#BFC6D2" : "#0B0C0F"} />
          <stop offset="55%" stopColor={isLight ? "#D7DCE5" : "#22242B"} />
          <stop offset="100%" stopColor={isLight ? "#9DA5B5" : "#050507"} />
        </linearGradient>

        {/* Thick rounded rubber torus lip */}
        <linearGradient id={`${uid}-rubber`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor={isLight ? "#F6F7FA" : "#343740"} />
          <stop offset="48%" stopColor={palette.stickCap} />
          <stop offset="100%" stopColor={isLight ? "#C1C7D2" : "#090A0C"} />
        </linearGradient>

        {/* Deep concave center thumb dome */}
        <radialGradient id={`${uid}-dish`} cx="50%" cy="68%" r="58%">
          <stop offset="0%" stopColor={isLight ? "#E6E9EF" : "#1E2027"} />
          <stop offset="68%" stopColor={isLight ? "#CFD4DE" : "#090A0D"} />
          <stop offset="100%" stopColor={isLight ? "#B5BCC9" : "#030304"} />
        </radialGradient>
      </defs>

      {/* Outer circular housing boss integrated into chassis */}
      <circle
        cx={cx}
        cy={cy}
        r={55}
        fill={palette.bodyMid}
        stroke={palette.rimHighlight}
        strokeOpacity={0.34}
        strokeWidth={1.1}
      />
      {/* Deep recessed gimbal pit */}
      <circle
        cx={cx}
        cy={cy}
        r={46}
        fill={`url(#${uid}-well)`}
        stroke={isActive ? accentHex : palette.rimHighlight}
        strokeOpacity={isActive ? 0.95 : 0.42}
        strokeWidth={isActive ? 1.45 : 1}
        className="transition-[stroke] duration-150"
      />
      {/* Gimbal inner bevel ring */}
      <circle
        cx={cx}
        cy={cy}
        r={39}
        fill="none"
        stroke={palette.rimBase}
        strokeOpacity={0.5}
        strokeWidth={0.9}
      />

      {/* Inner hemispherical gimbal dome */}
      <motion.g style={{ x: stalkX, y: stalkY }}>
        <circle
          cx={cx}
          cy={cy + 3}
          r={31}
          fill={`url(#${uid}-barrel)`}
          stroke={palette.innerLine}
          strokeWidth={0.85}
        />
      </motion.g>

      {/* 3D Perspective Cylindrical Barrel Skirt (sits slightly below thumb cap for hardware height) */}
      <motion.g style={{ x: barrelX, y: barrelY }}>
        <ellipse
          cx={cx}
          cy={cy + 7}
          rx={35}
          ry={34}
          fill={`url(#${uid}-barrel)`}
          stroke={palette.rimHighlight}
          strokeOpacity={0.44}
          strokeWidth={1}
        />
      </motion.g>

      {/* Draggable Sculpted Concave Rubber Thumbstick Cap */}
      <motion.g
        style={{ x: springX, y: springY }}
        animate={{ scale: pressed ? 0.92 : dragging ? 1.02 : 1 }}
        transition={{ duration: 0.1, ease: [0.22, 1, 0.36, 1] }}
      >
        {/* Outer thick rubber grip torus */}
        <ellipse
          cx={cx}
          cy={cy - 1}
          rx={34.5}
          ry={32.5}
          fill={`url(#${uid}-rubber)`}
          stroke={isActive ? accentHex : palette.rimHighlight}
          strokeOpacity={isActive ? 1 : 0.78}
          strokeWidth={isActive ? 1.5 : 1.2}
        />
        {/* Inner ridge bevel around concave dish */}
        <ellipse
          cx={cx}
          cy={cy - 1}
          rx={25}
          ry={23.5}
          fill={`url(#${uid}-dish)`}
          stroke={isActive ? accentHex : palette.rimHighlight}
          strokeOpacity={isActive ? 0.85 : 0.42}
          strokeWidth={1.05}
        />
        {/* Crisp top studio rim highlight */}
        <path
          d={`M ${cx - 23} ${cy - 22} A 32 30 0 0 1 ${cx + 23} ${cy - 22}`}
          fill="none"
          stroke={palette.rimHighlight}
          strokeOpacity={0.55}
          strokeWidth={1.2}
          strokeLinecap="round"
        />
        {/* Subtle lower dish catchlight */}
        <path
          d={`M ${cx - 14} ${cy + 14} A 20 18 0 0 0 ${cx + 14} ${cy + 14}`}
          fill="none"
          stroke={palette.rimHighlight}
          strokeOpacity={0.28}
          strokeWidth={0.95}
          strokeLinecap="round"
        />

        {showKeyHints && (
          <text
            x={cx}
            y={cy + 2.5}
            textAnchor="middle"
            fill={palette.legendText}
            fontSize={9}
            fontFamily="var(--font-mono)"
          >
            {side === "L" ? "WASD" : "DRAG"}
          </text>
        )}
      </motion.g>
    </g>
  );
}
