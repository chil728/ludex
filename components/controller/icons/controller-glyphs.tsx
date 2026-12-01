"use client";

import * as React from "react";

export type FaceMarkKey = "N" | "E" | "S" | "W";

export const FACE_MARKS: Record<
  FaceMarkKey,
  { name: string; key: string; tint: string; path: string }
> = {
  N: {
    name: "Peak",
    key: "Y",
    tint: "#B45309",
    path: '<path d="M16 28 24 18 32 28" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>',
  },
  E: {
    name: "Lozenge",
    key: "B",
    tint: "#D63F26",
    path: '<polygon points="24,16 32,24 24,32 16,24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linejoin="round"/>',
  },
  S: {
    name: "Core",
    key: "A",
    tint: "#15803D",
    path: '<circle cx="24" cy="24" r="6.5" fill="none" stroke="currentColor" stroke-width="2.5"/><circle cx="24" cy="24" r="2.2" fill="currentColor"/>',
  },
  W: {
    name: "Twin",
    key: "X",
    tint: "#1D4ED8",
    path: '<path d="M17 20.5h14M17 27.5h14" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/>',
  },
};

export function DpadGlyph({
  active = [],
  size = 44,
}: {
  active?: Array<"u" | "d" | "l" | "r">;
  size?: number;
}) {
  const on = (dir: "u" | "d" | "l" | "r") => active.includes(dir);
  const fill = (dir: "u" | "d" | "l" | "r") =>
    on(dir) ? "var(--primary)" : "currentColor";
  const op = (dir: "u" | "d" | "l" | "r") =>
    active.length === 0 ? 0.88 : on(dir) ? 1 : 0.28;

  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
      <path d="M20 6h8a2 2 0 0 1 2 2v8.5l-6 5.2-6-5.2V8a2 2 0 0 1 2-2Z" fill={fill("u")} fillOpacity={op("u")} />
      <path d="M20 42h8a2 2 0 0 0 2-2v-8.5l-6-5.2-6 5.2V40a2 2 0 0 0 2 2Z" fill={fill("d")} fillOpacity={op("d")} />
      <path d="M6 20v8a2 2 0 0 0 2 2h8.5l5.2-6-5.2-6H8a2 2 0 0 0-2 2Z" fill={fill("l")} fillOpacity={op("l")} />
      <path d="M42 20v8a2 2 0 0 1-2 2h-8.5l-5.2-6 5.2-6H40a2 2 0 0 1 2 2Z" fill={fill("r")} fillOpacity={op("r")} />
      <circle cx="24" cy="24" r="2.4" fill="currentColor" fillOpacity={0.22} />
    </svg>
  );
}

export function StickGlyph({
  side = "L",
  size = 44,
  angle = null,
  pressed = false,
}: {
  side?: "L" | "R";
  size?: number;
  angle?: number | null;
  pressed?: boolean;
}) {
  const arcColor = pressed || angle !== null ? "var(--primary)" : "currentColor";
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
      <circle
        cx="24"
        cy="24"
        r="18.5"
        fill="none"
        stroke="currentColor"
        strokeOpacity="0.22"
        strokeWidth="1.8"
        strokeDasharray="22 7"
      />
      {angle !== null && (
        <g transform={`rotate(${angle} 24 24)`}>
          <path d="M24 2.5 28 7.5H20Z" fill="var(--primary)" />
          <path
            d="M13 8.5A18.5 18.5 0 0 1 35 8.5"
            fill="none"
            stroke="var(--primary)"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
        </g>
      )}
      {pressed && <path d="M24 3 27.5 8H20.5Z" fill="var(--primary)" />}
      <circle
        cx="24"
        cy="24"
        r="12.5"
        fill={pressed ? "var(--primary)" : "var(--card)"}
        stroke={arcColor}
        strokeWidth="2"
      />
      <text
        x="24"
        y="28.5"
        textAnchor="middle"
        fontFamily="var(--font-mono)"
        fontSize="12.5"
        fontWeight="500"
        fill={pressed ? "var(--primary-foreground)" : "currentColor"}
      >
        {side}
      </text>
    </svg>
  );
}

export function StickClickGlyph({
  label = "L3",
  pressed = false,
  size = 44,
}: {
  label?: "L3" | "R3";
  pressed?: boolean;
  size?: number;
}) {
  const stroke = pressed ? "var(--primary)" : "currentColor";
  const fill = pressed ? "var(--primary)" : "var(--card)";
  const textFill = pressed ? "var(--primary-foreground)" : "currentColor";
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
      {pressed && <path d="M24 5 28.5 10.5H19.5Z" fill="var(--primary)" />}
      <path
        d="M9 17a4 4 0 0 1 4-4h22a4 4 0 0 1 4 4v3a3 3 0 0 1-3 3h-5v11a3 3 0 0 1-3 3h-8a3 3 0 0 1-3-3V23h-5a3 3 0 0 1-3-3v-3Z"
        fill={fill}
        stroke={stroke}
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <text
        x="24"
        y="29"
        textAnchor="middle"
        fontFamily="var(--font-mono)"
        fontSize="10.5"
        fontWeight="500"
        fill={textFill}
      >
        {label}
      </text>
    </svg>
  );
}

export function FaceGlyph({
  markKey = "S",
  size = 44,
  mode = "marks",
  tinted = true,
  pressed = false,
}: {
  markKey?: FaceMarkKey;
  size?: number;
  mode?: "marks" | "abxy";
  tinted?: boolean;
  pressed?: boolean;
}) {
  const m = FACE_MARKS[markKey];
  const tone = tinted ? m.tint : "var(--primary)";
  const stroke = pressed || tinted ? tone : "currentColor";
  const fill = pressed ? tone : "var(--card)";
  const glyphColor = pressed ? "#FFFFFF" : tinted ? tone : "currentColor";

  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
      {pressed && <path d="M24 2.5 27.5 7H20.5Z" fill={tone} />}
      <circle
        cx="24"
        cy="24"
        r="18"
        fill="none"
        stroke={stroke}
        strokeOpacity={pressed ? 0.9 : 0.28}
        strokeWidth="1.8"
      />
      <circle cx="24" cy="24" r="14.5" fill={fill} stroke={stroke} strokeWidth="2" />
      {mode === "abxy" ? (
        <text
          x="24"
          y="29"
          textAnchor="middle"
          fontFamily="var(--font-mono)"
          fontSize="14"
          fontWeight="500"
          fill={glyphColor}
        >
          {m.key}
        </text>
      ) : (
        <g style={{ color: glyphColor }} dangerouslySetInnerHTML={{ __html: m.path }} />
      )}
    </svg>
  );
}

export function ShoulderGlyph({
  label = "L1",
  size = 44,
  pressed = false,
}: {
  label?: "L1" | "L2" | "R1" | "R2";
  size?: number;
  pressed?: boolean;
}) {
  const isTrigger = label.endsWith("2");
  const stroke = pressed ? "var(--primary)" : "currentColor";
  const fill = pressed ? "var(--primary)" : "var(--card)";
  const txt = pressed ? "var(--primary-foreground)" : "currentColor";
  const path = isTrigger
    ? label.startsWith("L")
      ? "M11 14c0-3 3-5 8-5h12c4 0 6 2 6 6v19a4 4 0 0 1-4 4H15a4 4 0 0 1-4-4V14Z"
      : "M11 15c0-4 2-6 6-6h12c5 0 8 2 8 5v20a4 4 0 0 1-4 4H15a4 4 0 0 1-4-4V15Z"
    : label.startsWith("L")
      ? "M9 21c0-5 5-8 12-8h14a4 4 0 0 1 4 4v15a3 3 0 0 1-3 3H12a3 3 0 0 1-3-3V21Z"
      : "M9 17a4 4 0 0 1 4-4h14c7 0 12 3 12 8v11a3 3 0 0 1-3 3H12a3 3 0 0 1-3-3V17Z";

  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
      {pressed && <path d="M24 3 28 8H20Z" fill="var(--primary)" />}
      <path d={path} fill={fill} stroke={stroke} strokeWidth="2" strokeLinejoin="round" />
      <text
        x="24"
        y={isTrigger ? "28" : "29"}
        textAnchor="middle"
        fontFamily="var(--font-mono)"
        fontSize="11.5"
        fontWeight="500"
        fill={txt}
      >
        {label}
      </text>
    </svg>
  );
}

export function TouchpadGlyph({
  dir = "none",
  size = 56,
}: {
  dir?: "none" | "up" | "down" | "left" | "right" | "click";
  size?: number;
}) {
  const active = dir !== "none";
  const stroke = active ? "var(--primary)" : "currentColor";
  const paths: Record<string, string> = {
    up: "M25 27V13m0 0-3.5 3.5M25 13l3.5 3.5M35 27V13m0 0-3.5 3.5M35 13l3.5 3.5",
    down: "M25 13v14m0 0-3.5-3.5M25 27l3.5-3.5M35 13v14m0 0-3.5-3.5M35 27l3.5-3.5",
    left: "M37 16H23m0 0 3.5-3.5M23 16l3.5 3.5M37 24H23m0 0 3.5-3.5M23 24l3.5 3.5",
    right: "M23 16h14m0 0-3.5-3.5M37 16l-3.5 3.5M23 24h14m0 0-3.5-3.5M37 24l-3.5 3.5",
  };
  return (
    <svg width={size} height={Math.round(size * 0.68)} viewBox="0 0 60 40" aria-hidden="true">
      <path
        d="M6 7a3 3 0 0 1 3-3h42a3 3 0 0 1 3 3l-3.5 26a4 4 0 0 1-4 3.5h-33a4 4 0 0 1-4-3.5L6 7Z"
        fill="var(--card)"
        stroke={stroke}
        strokeWidth="2"
        strokeLinejoin="round"
      />
      {dir === "click" && <circle cx="30" cy="20" r="4" fill="var(--primary)" />}
      {paths[dir] && (
        <path
          d={paths[dir]}
          fill="none"
          stroke="var(--primary)"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
    </svg>
  );
}

export function ControllerSilhouette({
  buttons = {},
  lx = 0,
  ly = 0,
  rx = 0,
  ry = 0,
  width = 220,
}: {
  buttons?: Record<string, boolean>;
  lx?: number;
  ly?: number;
  rx?: number;
  ry?: number;
  width?: number;
}) {
  const lit = (k: string) => (buttons[k] ? "var(--primary)" : "var(--well)");
  const stroke = (k: string) =>
    buttons[k] ? "var(--primary)" : "var(--hairline-strong)";
  const height = Math.round(width * 0.62);

  return (
    <svg width={width} height={height} viewBox="0 0 240 150" aria-label="Controller monitor silhouette">
      <path d="M38 22c6-6 20-9 32-8l2 10H34l4-2Z" fill={lit("L1")} stroke={stroke("L1")} strokeWidth="1.5" />
      <path d="M202 22c-6-6-20-9-32-8l-2 10h38l-4-2Z" fill={lit("R1")} stroke={stroke("R1")} strokeWidth="1.5" />
      <path
        d="M44 24h152c14 0 24 10 27 26l8 54c2 15-6 28-18 30-11 2-19-4-25-17l-9-19c-4-7-10-10-18-10H79c-8 0-14 3-18 10l-9 19c-6 13-14 19-25 17-12-2-20-15-18-30l8-54c3-16 13-26 27-26Z"
        fill="var(--card)"
        stroke="var(--hairline-strong)"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <path d="M88 26h64l-4 32a4 4 0 0 1-4 3.5H96a4 4 0 0 1-4-3.5l-4-32Z" fill={lit("PAD")} stroke={stroke("PAD")} strokeWidth="1.4" />
      <g transform="translate(56, 56)">
        <rect x="-4" y="-15" width="8" height="10" rx="2" fill={lit("UP")} stroke={stroke("UP")} strokeWidth="1.2" />
        <rect x="-4" y="5" width="8" height="10" rx="2" fill={lit("DOWN")} stroke={stroke("DOWN")} strokeWidth="1.2" />
        <rect x="-15" y="-4" width="10" height="8" rx="2" fill={lit("LEFT")} stroke={stroke("LEFT")} strokeWidth="1.2" />
        <rect x="5" y="-4" width="10" height="8" rx="2" fill={lit("RIGHT")} stroke={stroke("RIGHT")} strokeWidth="1.2" />
      </g>
      <g transform="translate(184, 56)">
        <circle cx="0" cy="-12" r="5.5" fill={lit("Y")} stroke={stroke("Y")} strokeWidth="1.2" />
        <circle cx="-12" cy="0" r="5.5" fill={lit("X")} stroke={stroke("X")} strokeWidth="1.2" />
        <circle cx="12" cy="0" r="5.5" fill={lit("B")} stroke={stroke("B")} strokeWidth="1.2" />
        <circle cx="0" cy="12" r="5.5" fill={lit("A")} stroke={stroke("A")} strokeWidth="1.2" />
      </g>
      <circle cx="88" cy="84" r="14" fill="var(--background)" stroke="var(--hairline-strong)" strokeWidth="1.4" />
      <circle
        cx={88 + lx * 6}
        cy={84 + ly * 6}
        r="8"
        fill={buttons.L3 ? "var(--primary)" : "var(--card)"}
        stroke={Math.hypot(lx, ly) > 0.1 || buttons.L3 ? "var(--primary)" : "var(--muted-foreground)"}
        strokeWidth="1.6"
      />
      <circle cx="152" cy="84" r="14" fill="var(--background)" stroke="var(--hairline-strong)" strokeWidth="1.4" />
      <circle
        cx={152 + rx * 6}
        cy={84 + ry * 6}
        r="8"
        fill={buttons.R3 ? "var(--primary)" : "var(--card)"}
        stroke={Math.hypot(rx, ry) > 0.1 || buttons.R3 ? "var(--primary)" : "var(--muted-foreground)"}
        strokeWidth="1.6"
      />
      <rect x="112" y="78" width="16" height="6" rx="3" fill={lit("HOME")} stroke={stroke("HOME")} strokeWidth="1.2" />
    </svg>
  );
}
