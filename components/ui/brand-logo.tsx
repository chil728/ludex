import * as React from "react";
import logoDark from "@/assets/brand/logos/ludex-logo-dark.svg";
import logoLight from "@/assets/brand/logos/ludex-logo-light.svg";
import { cn } from "@/lib/utils";

type AssetSrc = string | { src: string };

function resolveSrc(asset: AssetSrc): string {
  return typeof asset === "string" ? asset : asset.src;
}

const SIZE_MAP = {
  sm: { width: 42, height: 24, className: "h-6 w-auto" },
  md: { width: 50, height: 28, className: "h-7 w-auto" },
  lg: { width: 64, height: 36, className: "h-9 w-auto" },
} as const;

export type LudexArmId = "tl" | "tr" | "br" | "bl";

export const LUDEX_X_ARMS: Array<{
  id: LudexArmId;
  color: string;
  /** Split-petal D-pad arm path rotated -45deg into crisp lowercase x proportions */
  d: string;
  rx: number;
  ry: number;
}> = [
  {
    id: "tl",
    color: "#D4881F",
    d: "M42 4 h16 a3.5 3.5 0 0 1 3.5 3.5 v29.5 L50 47.5 L38.5 37 V7.5 A3.5 3.5 0 0 1 42 4 Z",
    rx: 14,
    ry: -14,
  },
  {
    id: "tr",
    color: "#D63F26",
    d: "M96 42 v16 a3.5 3.5 0 0 1 -3.5 3.5 h-29.5 L52.5 50 L63 38.5 h29.5 A3.5 3.5 0 0 1 96 42 Z",
    rx: 14,
    ry: 14,
  },
  {
    id: "br",
    color: "#1F9D55",
    d: "M42 96 h16 a3.5 3.5 0 0 0 3.5 -3.5 v-29.5 L50 52.5 L38.5 63 v29.5 A3.5 3.5 0 0 0 42 96 Z",
    rx: -14,
    ry: 14,
  },
  {
    id: "bl",
    color: "#3B82C4",
    d: "M4 42 v16 a3.5 3.5 0 0 0 3.5 3.5 h29.5 L47.5 50 L37 38.5 H7.5 A3.5 3.5 0 0 0 4 42 Z",
    rx: -14,
    ry: -14,
  },
];

export const LUDEX_WORDMARK_FONT_FAMILY =
  'var(--font-google-sans), "Google Sans", var(--font-sans), system-ui, sans-serif';

export interface BrandLogoProps {
  size?: keyof typeof SIZE_MAP;
  className?: string;
}

export function BrandLogo({ size = "md", className }: BrandLogoProps) {
  const dims = SIZE_MAP[size];
  const darkSrc = resolveSrc(logoDark as AssetSrc);
  const lightSrc = resolveSrc(logoLight as AssetSrc);

  return (
    <span className={cn("inline-flex shrink-0 items-center select-none", className)}>
      <img
        src={lightSrc}
        alt=""
        aria-hidden="true"
        width={dims.width}
        height={dims.height}
        decoding="async"
        className={cn(dims.className, "block dark:hidden")}
      />
      <img
        src={darkSrc}
        alt=""
        aria-hidden="true"
        width={dims.width}
        height={dims.height}
        decoding="async"
        className={cn(dims.className, "hidden dark:block")}
      />
    </span>
  );
}

export interface LudexWordmarkProps {
  className?: string;
}

/**
 * Shared Ludex wordmark text matching the Hero design:
 * normal "Lude" typography baseline-aligned with the frameless 4-color
 * rotated split-petal directional pad forming the letter "x".
 */
export function LudexWordmark({ className }: LudexWordmarkProps) {
  return (
    <span
      style={{ fontFamily: LUDEX_WORDMARK_FONT_FAMILY }}
      className={cn(
        "inline-flex shrink-0 items-baseline font-bold leading-none tracking-[-0.045em] text-foreground select-none",
        className
      )}
    >
      <span className="sr-only">Ludex</span>
      <span aria-hidden="true">Lude</span>
      <span
        aria-hidden="true"
        style={{ width: "0.70em", height: "0.70em" }}
        className="-ml-[0.03em] inline-block shrink-0 translate-y-[0.068em] align-baseline"
      >
        <svg
          viewBox="0 0 100 100"
          style={{ transform: "rotate(-45deg)" }}
          className="size-full overflow-visible"
          aria-hidden="true"
        >
          {LUDEX_X_ARMS.map((arm) => (
            <path
              key={arm.id}
              d={arm.d}
              fill={`color-mix(in srgb, ${arm.color} 86%, var(--card))`}
              stroke={arm.color}
              strokeWidth={1.3}
              strokeLinejoin="round"
            />
          ))}
        </svg>
      </span>
    </span>
  );
}
