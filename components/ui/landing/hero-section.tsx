"use client";

import * as React from "react";
import Link from "next/link";
import { motion } from "motion/react";
import { Button } from "@/components/ui/button";
import { BrandLogo as TechBrandLogo } from "@/components/ui/brand-logos";
import { Keycap } from "@/components/ui/keycap";
import { MaterialIcon } from "@/components/ui/material-icon";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { HardwareController } from "@/components/controller";
import { LudexHeroWordmark } from "@/components/ui/landing/ludex-hero-wordmark";
import ShapeGrid from "@/components/reactbits/ShapeGrid";
import ClickSpark from "@/components/reactbits/ClickSpark";
import Magnet from "@/components/reactbits/Magnet";
import Crosshair from "@/components/reactbits/Crosshair";
import {
  DEFAULT_CONTROLLER_CONFIG,
  type ControlButtonId,
  type StickVector,
  type TouchpadPoint,
} from "@/lib/controller-types";
import { cn } from "@/lib/utils";

interface HeroSectionProps {
  theme: "dark" | "light";
  pressedButtons: Set<ControlButtonId>;
  leftStick: StickVector;
  rightStick: StickVector;
  touchpad: TouchpadPoint;
  measuredHz: number;
  showKeyHints: boolean;
  onToggleKeyHints: () => void;
  onButtonChange: (id: ControlButtonId, pressed: boolean) => void;
  onStickChange: (side: "L" | "R", vector: StickVector) => void;
  onTouchpadChange: (point: TouchpadPoint) => void;
}

const EASE = [0.22, 1, 0.36, 1] as const;
const GITHUB_REPO_URL = "https://github.com/chil728/ludex";

function AxisMiniBar({ value }: { value: number }) {
  const pct = Math.min(100, Math.max(0, ((value + 1) / 2) * 100));
  const active = Math.abs(value) > 0.03;

  return (
    <div
      aria-hidden="true"
      className="relative h-[3px] w-full overflow-hidden rounded-full bg-well"
    >
      <span className="absolute top-0 left-1/2 h-full w-px -translate-x-1/2 bg-hairline-strong" />
      <span
        style={{ left: `${pct}%` }}
        className={cn(
          "absolute top-0 h-full w-2.5 -translate-x-1/2 rounded-full transition-[background-color] duration-100",
          active ? "bg-primary" : "bg-muted-foreground/45"
        )}
      />
    </div>
  );
}

function SignalMeter({ hz, activity }: { hz: number; activity: number }) {
  const bars = 10;
  const lit = Math.min(bars, Math.max(activity > 0 ? 2 : 0, Math.round(hz / 5)));

  return (
    <div
      aria-hidden="true"
      className="flex items-end gap-[2.5px]"
      style={{ height: 14 }}
    >
      {Array.from({ length: bars }, (_, idx) => {
        const isLit = idx < lit;
        const heightPct = 36 + ((idx * 19) % 64);
        return (
          <span
            key={idx}
            style={{ height: isLit ? `${heightPct}%` : "28%" }}
            className={cn(
              "w-[2.5px] rounded-[1px] transition-[background-color,height] duration-150",
              isLit ? "bg-primary" : "bg-hairline-strong"
            )}
          />
        );
      })}
    </div>
  );
}

function LegendLabel({ label, tip }: { label: string; tip: string }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span className="cursor-help text-[11px] text-muted-foreground underline decoration-dotted decoration-hairline-strong underline-offset-4">
          {label}
        </span>
      </TooltipTrigger>
      <TooltipContent side="left" className="text-xs">
        {tip}
      </TooltipContent>
    </Tooltip>
  );
}

export function HeroSection({
  theme,
  pressedButtons,
  leftStick,
  rightStick,
  touchpad,
  measuredHz,
  showKeyHints,
  onToggleKeyHints,
  onButtonChange,
  onStickChange,
  onTouchpadChange,
}: HeroSectionProps) {
  const stageRef = React.useRef<HTMLDivElement>(null);
  const [copiedRepo, setCopiedRepo] = React.useState(false);
  const activeList = Array.from(pressedButtons);
  const isDark = theme === "dark";

  const handleCopyRepo = async () => {
    try {
      await navigator.clipboard.writeText(GITHUB_REPO_URL);
      setCopiedRepo(true);
      window.setTimeout(() => setCopiedRepo(false), 1800);
    } catch {
      setCopiedRepo(false);
    }
  };

  const stickEnergy = Math.hypot(leftStick.x, leftStick.y) + Math.hypot(rightStick.x, rightStick.y);
  const activityLevel = activeList.length + (stickEnergy > 0.04 ? 1 : 0) + (touchpad.active ? 1 : 0);

  const shiftX = (leftStick.x + rightStick.x) * 3.5;
  const shiftY = (leftStick.y + rightStick.y) * 3.5;

  return (
    <section
      id="controller"
      className="relative overflow-hidden border-b border-border"
    >
      {/* React Bits Interactive Drafting Grid Backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0"
      >
        <ShapeGrid
          shape="square"
          cellSize={54}
          lineWidth={1}
          direction="diagonal"
          speed={0.12}
          lineColor={isDark ? "rgba(237, 237, 237, 0.055)" : "rgba(23, 23, 23, 0.055)"}
          hoverColor="#D63F26"
          hoverFillColor="rgba(214, 63, 38, 0.06)"
          fillOpacity={0.65}
          radius={2.2}
          trail={0.4}
          glow={0}
          twinkle={0}
          fade={0.55}
          clickCascade
          intro
          opacity={0.95}
          backgroundColor="transparent"
        />
      </div>

      <div className="relative z-10 mx-auto flex w-full max-w-[1360px] flex-col px-6 pb-20 sm:px-8 sm:pb-24">
        {/* Extended Centered Hero CTA Area (~60% viewport so top ~40% of controller peeks at fold) */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.48, ease: EASE }}
          className="flex min-h-[460px] flex-col items-center justify-center py-16 text-center sm:min-h-[540px] sm:py-24 lg:min-h-[590px]"
        >
          <LudexHeroWordmark />

          <p className="mt-5 text-[15px] font-normal tracking-[-0.01em] text-muted-foreground sm:text-[17px]">
            Customizable Game Controller On Your Own
          </p>

          <div className="mt-9 flex flex-wrap items-center justify-center gap-3.5">
            <Magnet
              padding={48}
              magnetStrength={5}
              maxOffset={8}
              spring={{ stiffness: 220, damping: 24, mass: 1 }}
            >
              <Button asChild size="lg" variant="default">
                <a href="#controller-stage">Try Controller</a>
              </Button>
            </Magnet>

            <Magnet
              padding={48}
              magnetStrength={5}
              maxOffset={8}
              spring={{ stiffness: 220, damping: 24, mass: 1 }}
            >
              <Button asChild size="lg" variant="outline">
                <Link href="/console">Go to Console</Link>
              </Button>
            </Magnet>
          </div>

          {/* GitHub Repository URL Field + Copy Icon Button */}
          <div className="mt-7 inline-flex h-10 items-center gap-2.5 rounded-[8px] border border-border bg-well/90 pr-1.5 pl-3.5 text-xs text-muted-foreground backdrop-blur-[2px] transition-colors duration-150 hover:border-hairline-strong">
            <a
              href={GITHUB_REPO_URL}
              target="_blank"
              rel="noreferrer"
              aria-label="Open chil728/ludex repository on GitHub"
              className="group inline-flex items-center gap-2 font-mono text-xs text-muted-foreground transition-colors duration-150 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <TechBrandLogo
                name="github"
                size={15}
                className="text-muted-foreground transition-colors duration-150 group-hover:text-foreground"
              />
              <span>https://github.com/chil728/ludex</span>
            </a>

            <span aria-hidden="true" className="h-4 w-px bg-border" />

            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  type="button"
                  onClick={() => void handleCopyRepo()}
                  aria-label={copiedRepo ? "Repository link copied" : "Copy GitHub repository link"}
                  className="inline-flex size-7 cursor-pointer items-center justify-center rounded-[6px] text-muted-foreground transition-colors duration-150 hover:bg-card hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <MaterialIcon
                    name={copiedRepo ? "check" : "content-copy-outline"}
                    size={15}
                    className={copiedRepo ? "text-primary" : undefined}
                  />
                </button>
              </TooltipTrigger>
              <TooltipContent side="bottom">
                {copiedRepo ? "Copied" : "Copy repository URL"}
              </TooltipContent>
            </Tooltip>
          </div>
        </motion.div>

        {/* Precision Hardware Controller Bench with Keyboard Map Inside + Top-Right Telemetry Legend */}
        <motion.div
          id="controller-stage"
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.56, delay: 0.08, ease: EASE }}
          className="scroll-mt-24 overflow-hidden rounded-[16px] border border-hairline-strong bg-deep"
        >
          <ClickSpark
            sparkColor="#D63F26"
            sparkSize={11}
            sparkRadius={26}
            sparkCount={8}
            sparkWidth={1.6}
            duration={360}
            shape="line"
            glow={0}
            ring
          >
            <div
              ref={stageRef}
              className="relative overflow-hidden px-5 py-8 sm:px-10 sm:py-12 lg:px-12 lg:py-14"
            >
              {/* React Bits Scoped Precision Crosshair */}
              <Crosshair
                containerRef={stageRef}
                color="#D63F26"
                thickness={1}
                opacity={isDark ? 0.32 : 0.26}
                lineStyle="dashed"
                gap={14}
                smoothing={0.28}
                showCoordinates
                targetEffect="lock"
                clickPulse
                hideCursor={false}
                className="z-20"
              />

              {/* Four Industrial Drafting Registration Corner Ticks */}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute top-4 left-4 z-10 h-3.5 w-3.5 border-t border-l border-hairline-strong"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute top-4 right-4 z-10 h-3.5 w-3.5 border-t border-r border-hairline-strong"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute bottom-4 left-4 z-10 h-3.5 w-3.5 border-b border-l border-hairline-strong"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute right-4 bottom-4 z-10 h-3.5 w-3.5 border-r border-b border-hairline-strong"
              />

              {/* Top-Left Slot Indicators + Keyboard Map Toggle inside Controller Container */}
              <div className="mb-4 flex flex-wrap items-center gap-2.5 xl:absolute xl:top-6 xl:left-6 xl:z-20 xl:mb-0 xl:flex-col xl:items-start">
                <div className="flex items-center gap-1">
                  {(["P1", "P2", "P3", "P4"] as const).map((slot, idx) => (
                    <Keycap key={slot} size="sm" active={idx === 0}>
                      {slot}
                    </Keycap>
                  ))}
                </div>

                <Button
                  type="button"
                  size="sm"
                  variant={showKeyHints ? "default" : "outline"}
                  onClick={onToggleKeyHints}
                  aria-pressed={showKeyHints}
                  className="bg-card/90 backdrop-blur-sm"
                >
                  <MaterialIcon name="keyboard-outline" size={16} />
                  <span>{showKeyHints ? "Hide key hints" : "Keyboard map"}</span>
                </Button>
              </div>

              {/* Top-Right Sticky Telemetry Legend */}
              <aside
                aria-label="Live input telemetry legend"
                className="relative z-20 mb-8 ml-auto w-full rounded-[10px] border border-hairline-strong bg-card/90 backdrop-blur-sm sm:w-[300px] xl:absolute xl:top-6 xl:right-6 xl:mb-0 xl:w-[236px]"
              >
                <div className="flex items-center justify-between border-b border-border px-3.5 py-2">
                  <span className="font-mono text-[11px] font-medium text-foreground">
                    Telemetry
                  </span>
                  <SignalMeter hz={measuredHz} activity={activityLevel} />
                </div>

                <div className="divide-y divide-border">
                  <div className="flex min-h-[34px] items-center justify-between gap-2 px-3.5 py-1.5">
                    <LegendLabel
                      label="Active input"
                      tip="Buttons currently held via pointer or keyboard"
                    />
                    <div className="flex flex-wrap items-center justify-end gap-1">
                      {activeList.length > 0 ? (
                        activeList.slice(0, 2).map((btn) => (
                          <Keycap key={btn} size="sm" active className="h-5 min-w-5 px-1.5 text-[10px]">
                            {btn}
                          </Keycap>
                        ))
                      ) : (
                        <span className="font-mono text-xs text-text-tertiary tabular">—</span>
                      )}
                    </div>
                  </div>

                  <div className="space-y-1.5 px-3.5 py-2">
                    <div className="flex items-center justify-between gap-2">
                      <LegendLabel
                        label="Left stick"
                        tip="Normalized X and Y deflection from the left analog gimbal"
                      />
                      <span className="font-mono text-xs text-foreground tabular">
                        {leftStick.x.toFixed(2)}, {leftStick.y.toFixed(2)}
                      </span>
                    </div>
                    <AxisMiniBar value={leftStick.x} />
                  </div>

                  <div className="space-y-1.5 px-3.5 py-2">
                    <div className="flex items-center justify-between gap-2">
                      <LegendLabel
                        label="Right stick"
                        tip="Normalized X and Y deflection from the right analog gimbal"
                      />
                      <span className="font-mono text-xs text-foreground tabular">
                        {rightStick.x.toFixed(2)}, {rightStick.y.toFixed(2)}
                      </span>
                    </div>
                    <AxisMiniBar value={rightStick.x} />
                  </div>

                  <div className="space-y-1.5 px-3.5 py-2">
                    <div className="flex items-center justify-between gap-2">
                      <LegendLabel
                        label="Touchpad"
                        tip="Capacitive surface contact coordinates"
                      />
                      <span className="font-mono text-xs text-foreground tabular">
                        {touchpad.active
                          ? `${touchpad.x.toFixed(2)}, ${touchpad.y.toFixed(2)}`
                          : "0.00, 0.00"}
                      </span>
                    </div>
                    <AxisMiniBar value={touchpad.active ? touchpad.x : 0} />
                  </div>

                  <div className="flex items-center justify-between gap-2 px-3.5 py-2">
                    <LegendLabel
                      label="Measured rate"
                      tip="Live input frames recorded over the last second"
                    />
                    <span
                      className={cn(
                        "font-mono text-xs font-medium tabular",
                        measuredHz > 0 ? "text-primary" : "text-foreground"
                      )}
                    >
                      {measuredHz} Hz
                    </span>
                  </div>
                </div>
              </aside>

              {/* Kinetic Enlarged Interactive Hardware Controller */}
              <motion.div
                animate={{ x: shiftX, y: shiftY }}
                transition={{ duration: 0.16, ease: EASE }}
                className="relative z-10 py-2 xl:py-6"
              >
                <div className="mx-auto max-w-[820px]">
                  <HardwareController
                    config={{ ...DEFAULT_CONTROLLER_CONFIG, showKeyHints }}
                    pressedButtons={pressedButtons}
                    leftStick={leftStick}
                    rightStick={rightStick}
                    touchpad={touchpad}
                    onButtonChange={onButtonChange}
                    onStickChange={onStickChange}
                    onTouchpadChange={onTouchpadChange}
                  />
                </div>
              </motion.div>
            </div>
          </ClickSpark>
        </motion.div>
      </div>
    </section>
  );
}
