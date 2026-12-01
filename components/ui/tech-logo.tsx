"use client";

import * as React from "react";
import nodejsLogo from "@/assets/logos/technologies/nodejs.svg";
import expressLogo from "@/assets/logos/technologies/express.svg";
import socketioLogo from "@/assets/logos/technologies/socketdotio.svg";
import websocketLogo from "@/assets/logos/technologies/websocket.svg";
import opensslLogo from "@/assets/logos/technologies/openssl.svg";
import pythonLogo from "@/assets/logos/technologies/python.svg";
import nextjsLogo from "@/assets/logos/technologies/nextjs.svg";
import reactLogo from "@/assets/logos/technologies/react.svg";
import typescriptLogo from "@/assets/logos/technologies/typescript.svg";
import tailwindcssLogo from "@/assets/logos/technologies/tailwindcss.svg";
import playwrightLogo from "@/assets/logos/technologies/playwright.svg";
import safariLogo from "@/assets/logos/platforms/safari.svg";
import chromeLogo from "@/assets/logos/platforms/chrome.svg";
import appleLogo from "@/assets/logos/platforms/apple.svg";
import androidLogo from "@/assets/logos/platforms/android.svg";
import windowsLogo from "@/assets/logos/platforms/windows.svg";
import linuxLogo from "@/assets/logos/platforms/linux-tux.svg";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

type AssetSrc = string | { src: string };

function resolveSrc(asset: AssetSrc): string {
  return typeof asset === "string" ? asset : asset.src;
}

export interface TechLogoDef {
  name: string;
  role: string;
  src: string;
  /** Monochrome black marks that invert to off-white in dark mode */
  ink?: boolean;
  /** Dark-tinted brand wordmarks placed on a compact neutral ceramic plate */
  lightPlate?: boolean;
  /** Wordmark-only logo that already displays the brand name */
  wordmark?: boolean;
}

export const TECH_LOGOS = {
  nodejs: {
    name: "Node.js",
    role: "Runs the local LAN relay server and room router.",
    src: resolveSrc(nodejsLogo as AssetSrc),
  },
  socketio: {
    name: "Socket.IO",
    role: "Routes slot-tagged controller inputs and host haptics over rooms.",
    src: resolveSrc(socketioLogo as AssetSrc),
    ink: true,
  },
  express: {
    name: "Express",
    role: "Serves the host console, phone routes, and QR pairing endpoints.",
    src: resolveSrc(expressLogo as AssetSrc),
    ink: true,
    wordmark: true,
  },
  websocket: {
    name: "WebSocket",
    role: "Full-duplex transport carrying low-latency button and axis frames.",
    src: resolveSrc(websocketLogo as AssetSrc),
    ink: true,
  },
  openssl: {
    name: "OpenSSL",
    role: "Generates local HTTPS certificates required for IMU and WakeLock.",
    src: resolveSrc(opensslLogo as AssetSrc),
    lightPlate: true,
    wordmark: true,
  },
  python: {
    name: "Python",
    role: "Runs the Windows OS input bridge for virtual Xbox 360 (ViGEmBus) and Win32 SendInput.",
    src: resolveSrc(pythonLogo as AssetSrc),
  },
  nextjs: {
    name: "Next.js",
    role: "Powers the application shell and component library routes.",
    src: resolveSrc(nextjsLogo as AssetSrc),
  },
  react: {
    name: "React",
    role: "Drives modular controller hardware components and live state.",
    src: resolveSrc(reactLogo as AssetSrc),
  },
  typescript: {
    name: "TypeScript",
    role: "Enforces strict event contracts across inputs, axes, and profiles.",
    src: resolveSrc(typescriptLogo as AssetSrc),
  },
  tailwindcss: {
    name: "Tailwind CSS",
    role: "Styles graphite tokens, hairlines, and responsive control grids.",
    src: resolveSrc(tailwindcssLogo as AssetSrc),
  },
  playwright: {
    name: "Playwright",
    role: "Verifies multi-touch pointer capture and protocol flows automatically.",
    src: resolveSrc(playwrightLogo as AssetSrc),
  },
  safari: {
    name: "Safari",
    role: "Supports mobile browser controllers directly on iPhone and iPad.",
    src: resolveSrc(safariLogo as AssetSrc),
  },
  chrome: {
    name: "Chrome",
    role: "Runs mobile touch decks and desktop host consoles with vibration support.",
    src: resolveSrc(chromeLogo as AssetSrc),
  },
  apple: {
    name: "Apple iOS and macOS",
    role: "Compatible with iPhone controllers and macOS host setups over Wi-Fi.",
    src: resolveSrc(appleLogo as AssetSrc),
    ink: true,
  },
  android: {
    name: "Android",
    role: "Supports multi-touch PointerEvents and hardware haptic vibration APIs.",
    src: resolveSrc(androidLogo as AssetSrc),
  },
  windows: {
    name: "Windows",
    role: "Runs the host console, virtual Xbox 360 (ViGEmBus) controllers, and Win32 SendInput bridge.",
    src: resolveSrc(windowsLogo as AssetSrc),
  },
  linux: {
    name: "Linux",
    role: "Supports local Node.js relay hosting and direct desktop input bridging.",
    src: resolveSrc(linuxLogo as AssetSrc),
  },
} satisfies Record<string, TechLogoDef>;

export type TechLogoId = keyof typeof TECH_LOGOS;

interface TechLogoTileProps {
  id: TechLogoId;
  size?: "sm" | "md" | "lg";
  showName?: boolean;
  className?: string;
}

const TILE_SIZES = {
  sm: { box: "h-10 min-w-10 px-2.5", img: "h-[18px] w-[18px]", wideImg: "h-3.5 w-auto max-w-[54px]" },
  md: { box: "h-11 min-w-11 px-3", img: "h-5 w-5", wideImg: "h-4 w-auto max-w-[64px]" },
  lg: { box: "h-14 min-w-14 px-4", img: "h-7 w-7", wideImg: "h-[18px] w-auto max-w-[76px]" },
} as const;

export function TechLogoTile({
  id,
  size = "sm",
  showName = false,
  className,
}: TechLogoTileProps) {
  const logo: TechLogoDef = TECH_LOGOS[id];
  const dims = TILE_SIZES[size];
  const renderLabel = showName && !logo.wordmark;

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          type="button"
          aria-label={`${logo.name}: ${logo.role}`}
          className={cn(
            "inline-flex cursor-default items-center justify-center gap-2 rounded-[8px] border border-border bg-card transition-[border-color,background-color,transform] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:border-hairline-strong hover:bg-well focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
            dims.box,
            className
          )}
        >
          <span
            className={cn(
              "inline-flex items-center justify-center",
              logo.lightPlate && "rounded-[4px] bg-[#E8E9EC] px-2 py-1"
            )}
          >
            <img
              src={logo.src}
              alt={logo.name}
              decoding="async"
              className={cn(
                "shrink-0 object-contain",
                logo.wordmark ? dims.wideImg : dims.img,
                logo.ink && "dark:invert dark:opacity-95",
                id === "nextjs" && "rounded-full dark:ring-1 dark:ring-white/25"
              )}
            />
          </span>
          {renderLabel && (
            <span className="text-[13px] font-medium whitespace-nowrap text-foreground">
              {logo.name}
            </span>
          )}
        </button>
      </TooltipTrigger>
      <TooltipContent side="top" align="center">
        <div className="mb-0.5 font-medium text-foreground">{logo.name}</div>
        <p className="text-muted-foreground">{logo.role}</p>
      </TooltipContent>
    </Tooltip>
  );
}
