"use client";

import * as React from "react";
import { motion, AnimatePresence } from "motion/react";
import { Button } from "@/components/ui/button";
import { Keycap } from "@/components/ui/keycap";
import { MaterialIcon } from "@/components/ui/material-icon";
import { PairingCard } from "@/components/ui/pairing-card";
import { SlotTable } from "@/components/ui/slot-table";
import { RateReadout } from "@/components/ui/rate-readout";
import { TermTooltip } from "@/components/ui/term-tooltip";
import { cn } from "@/lib/utils";
import type { MaterialSymbolName } from "@/lib/material-symbols";

interface WorkflowSectionProps {
  measuredHz: number;
  activeInput: string;
  leftAxis: string;
  totalEvents: number;
}

interface WorkflowStepDef {
  id: "host" | "pair" | "stream" | "feedback";
  label: string;
  icon: MaterialSymbolName;
  eventTag: string;
  eventHint: string;
}

const STEPS: WorkflowStepDef[] = [
  {
    id: "host",
    label: "Host a room",
    icon: "qr-code-2",
    eventTag: "GET /api/pair",
    eventHint: "Publishes a local HTTPS room URL and scannable pairing QR code on your Wi-Fi network.",
  },
  {
    id: "pair",
    label: "Claim slots",
    icon: "devices-outline",
    eventTag: "slot:assign",
    eventHint: "Assigns players P1 to P4 over WebSocket with a five-second reconnect grace timer.",
  },
  {
    id: "stream",
    label: "Stream inputs",
    icon: "speed-outline",
    eventTag: "input:btn / axis",
    eventHint: "Emits discrete button edges immediately and latches analog axes at 60 to 120 Hz.",
  },
  {
    id: "feedback",
    label: "Send feedback",
    icon: "mobile-vibrate-outline",
    eventTag: "fb:haptic / ctrl:profile",
    eventHint: "Pushes custom JSON layouts and targeted vibration pulses back to any phone slot.",
  },
];

const EASE = [0.22, 1, 0.36, 1] as const;

export function WorkflowSection({
  measuredHz,
  activeInput,
  leftAxis,
  totalEvents,
}: WorkflowSectionProps) {
  const [stepIndex, setStepIndex] = React.useState(0);
  const [autoPlay, setAutoPlay] = React.useState(true);
  const [selectedProfile, setSelectedProfile] = React.useState<"gamepad" | "arcade" | "motion">(
    "gamepad"
  );
  const [hapticKick, setHapticKick] = React.useState(0);

  const isLastStep = stepIndex === STEPS.length - 1;
  const activeStep = STEPS[stepIndex];

  // Auto-advance step by step until reaching the end
  React.useEffect(() => {
    if (!autoPlay) return;
    if (isLastStep) {
      setAutoPlay(false);
      return;
    }
    const timer = window.setTimeout(() => {
      setStepIndex((i) => Math.min(STEPS.length - 1, i + 1));
    }, 4200);
    return () => window.clearTimeout(timer);
  }, [autoPlay, stepIndex, isLastStep]);

  const handleSelectStep = (idx: number) => {
    setAutoPlay(false);
    setStepIndex(idx);
  };

  const handlePrev = () => {
    setAutoPlay(false);
    setStepIndex((i) => Math.max(0, i - 1));
  };

  const handleNextOrReplay = () => {
    setAutoPlay(false);
    if (isLastStep) {
      setStepIndex(0);
    } else {
      setStepIndex((i) => Math.min(STEPS.length - 1, i + 1));
    }
  };

  const triggerHapticDemo = () => {
    setHapticKick((k) => k + 1);
    if (typeof navigator !== "undefined" && "vibrate" in navigator) {
      try {
        navigator.vibrate([18, 22, 18]);
      } catch {}
    }
  };

  const progressPct = (stepIndex / (STEPS.length - 1)) * 100;

  return (
    <section id="workflow" className="border-b border-border py-28 sm:py-36 lg:py-40">
      <div className="mx-auto max-w-[1360px] px-6 sm:px-8">
        {/* Section Heading + Minimal Playback Controls */}
        <div className="mb-16 flex flex-wrap items-end justify-between gap-6 border-b border-border pb-10 sm:mb-20">
          <h2 className="max-w-[20ch] text-[32px] font-medium leading-[1.12] tracking-[-0.025em] text-foreground sm:text-[44px]">
            How a phone becomes your controller
          </h2>

          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => {
                if (isLastStep && !autoPlay) {
                  setStepIndex(0);
                  setAutoPlay(true);
                } else {
                  setAutoPlay((p) => !p);
                }
              }}
              aria-label={autoPlay ? "Pause timeline" : "Auto-advance timeline"}
            >
              <MaterialIcon name={autoPlay ? "close" : "play-arrow-outline"} size={16} />
              <span>{autoPlay ? "Pause" : "Auto"}</span>
            </Button>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handlePrev}
              disabled={stepIndex === 0}
            >
              Previous
            </Button>

            <Button type="button" variant="default" size="sm" onClick={handleNextOrReplay}>
              {isLastStep ? (
                <>
                  <MaterialIcon name="restart-alt" size={15} />
                  <span>Replay</span>
                </>
              ) : (
                <span>Next</span>
              )}
            </Button>
          </div>
        </div>

        {/* Open Architectural Timeline Layout (no outer card container) */}
        <div className="grid grid-cols-1 items-start gap-12 lg:grid-cols-12 lg:gap-16">
          {/* Left Vertical Hairline Timeline */}
          <div className="relative lg:col-span-4">
            {/* Static Vertical Hairline Track */}
            <div
              aria-hidden="true"
              className="absolute top-5 bottom-5 left-[15px] w-px bg-border"
            />
            {/* Animated Active Progress Line */}
            <div
              aria-hidden="true"
              className="absolute top-5 bottom-5 left-[15px] w-px overflow-hidden"
            >
              <motion.div
                className="w-full bg-primary"
                animate={{ height: `${progressPct}%` }}
                transition={{ duration: 0.36, ease: EASE }}
              />
            </div>

            <div role="tablist" aria-label="Workflow timeline" className="flex flex-col gap-6">
              {STEPS.map((step, idx) => {
                const active = idx === stepIndex;
                const completed = idx < stepIndex;
                return (
                  <button
                    key={step.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => handleSelectStep(idx)}
                    className="group relative flex cursor-pointer items-center gap-5 py-2 text-left outline-none focus-visible:rounded-[8px] focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    {/* Timeline Node */}
                    <span
                      className={cn(
                        "relative z-10 flex size-8 shrink-0 items-center justify-center rounded-full border transition-[background-color,border-color,color,transform] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)]",
                        active
                          ? "scale-105 border-primary bg-primary text-primary-foreground"
                          : completed
                            ? "border-primary/60 bg-background text-primary"
                            : "border-hairline-strong bg-background text-muted-foreground group-hover:border-foreground/50 group-hover:text-foreground"
                      )}
                    >
                      <MaterialIcon name={step.icon} size={15} />
                    </span>

                    {/* Concise Node Label + Event Code */}
                    <div className="flex flex-col gap-0.5">
                      <span
                        className={cn(
                          "text-[15px] font-medium transition-colors duration-150",
                          active
                            ? "text-foreground"
                            : "text-muted-foreground group-hover:text-foreground"
                        )}
                      >
                        {step.label}
                      </span>
                      <span className="font-mono text-xs text-text-tertiary">
                        {step.eventTag}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right Open Single-Step Stage (shows strictly ONE step at a time, minimal text) */}
          <div className="lg:col-span-8">
            <AnimatePresence mode="wait">
              <motion.div
                key={activeStep.id}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -14 }}
                transition={{ duration: 0.28, ease: EASE }}
                className="flex flex-col gap-8"
              >
                {/* Minimal Single-Line Step Header with Hover Tooltip */}
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <h3 className="text-2xl font-medium tracking-[-0.02em] text-foreground sm:text-[28px]">
                    {activeStep.id === "host" && (
                      <>
                        Open a room over{" "}
                        <TermTooltip
                          title="Local HTTPS relay"
                          description="Runs on your computer with a local OpenSSL certificate for IMU, WakeLock, and fullscreen support."
                        >
                          local Wi-Fi
                        </TermTooltip>
                      </>
                    )}
                    {activeStep.id === "pair" && (
                      <>
                        Assign up to four{" "}
                        <TermTooltip
                          title="Player slots with grace"
                          description="Connected phones claim P1 through P4 automatically with a five-second reconnect grace window."
                        >
                          player slots
                        </TermTooltip>
                      </>
                    )}
                    {activeStep.id === "stream" && (
                      <>
                        Stream latched controls at{" "}
                        <TermTooltip
                          title="60 to 120 Hz latched stream"
                          description="Buttons emit discrete edges immediately while analog sticks and triggers cap smoothly between 60 and 120 Hz."
                        >
                          120 Hz
                        </TermTooltip>
                      </>
                    )}
                    {activeStep.id === "feedback" && (
                      <>
                        Push layouts and{" "}
                        <TermTooltip
                          title="Targeted slot feedback"
                          description="Send custom JSON layouts via ctrl:profile and vibration arrays via fb:haptic to any connected slot."
                        >
                          slot haptics
                        </TermTooltip>{" "}
                        back
                      </>
                    )}
                  </h3>

                  <TermTooltip
                    title={activeStep.eventTag}
                    description={activeStep.eventHint}
                    underline={false}
                  >
                    <Keycap active>{activeStep.eventTag}</Keycap>
                  </TermTooltip>
                </div>

                {/* Single Focused Live Component on Open Recessed Surface */}
                <div className="flex min-h-[320px] items-center justify-center rounded-[16px] border border-border bg-deep p-8 sm:p-12">
                  {activeStep.id === "host" && (
                    <PairingCard room="LOCAL" qrSize={148} className="max-w-[380px]" />
                  )}

                  {activeStep.id === "pair" && (
                    <SlotTable total={4} connected={2} className="max-w-[520px]" />
                  )}

                  {activeStep.id === "stream" && (
                    <RateReadout
                      width={360}
                      interactiveTap
                      externalHz={measuredHz > 0 ? measuredHz : undefined}
                      externalEvent={measuredHz > 0 ? activeInput : undefined}
                      externalAxis={leftAxis}
                      externalCount={totalEvents > 0 ? totalEvents : undefined}
                    />
                  )}

                  {activeStep.id === "feedback" && (
                    <motion.div
                      key={hapticKick}
                      animate={hapticKick > 0 ? { x: [0, -3, 3, -2, 0] } : { x: 0 }}
                      transition={{ duration: 0.2, ease: EASE }}
                      className="flex w-full max-w-[440px] flex-col gap-5 rounded-[12px] border border-border bg-card p-6"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-medium text-foreground">Slot P1</span>
                        <Keycap active>{selectedProfile}</Keycap>
                      </div>

                      <div className="grid grid-cols-3 gap-2">
                        {(["gamepad", "arcade", "motion"] as const).map((prof) => {
                          const active = selectedProfile === prof;
                          return (
                            <button
                              key={prof}
                              type="button"
                              onClick={() => setSelectedProfile(prof)}
                              className={cn(
                                "h-10 cursor-pointer rounded-[8px] border font-mono text-xs transition-colors duration-150",
                                active
                                  ? "border-primary bg-well text-foreground"
                                  : "border-border bg-background text-muted-foreground hover:text-foreground"
                              )}
                            >
                              {prof}
                            </button>
                          );
                        })}
                      </div>

                      <Button
                        type="button"
                        variant="outline"
                        onClick={triggerHapticDemo}
                        className="w-full"
                      >
                        <MaterialIcon name="mobile-vibrate-outline" size={16} />
                        <span>Pulse haptic</span>
                      </Button>
                    </motion.div>
                  )}
                </div>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>
    </section>
  );
}
