"use client";

import * as React from "react";
import { Keycap } from "@/components/ui/keycap";
import ClickSpark from "@/components/reactbits/ClickSpark";
import SpotlightCard from "@/components/reactbits/SpotlightCard";
import {
  AnalogStick,
  AnalogTrigger,
  Dpad,
  FaceCluster,
  ShoulderBumper,
  Touchpad,
} from "@/components/controller";

interface ControlsSectionProps {
  theme: "dark" | "light";
}

export function ControlsSection({ theme }: ControlsSectionProps) {
  const [stickPos, setStickPos] = React.useState("0.00, 0.00");
  const [dpadDir, setDpadDir] = React.useState("—");
  const [faceLabel, setFaceLabel] = React.useState("—");
  const [triggerLabel, setTriggerLabel] = React.useState("0%");
  const [touchLabel, setTouchLabel] = React.useState("—");

  const dpadNames = { u: "UP", d: "DOWN", l: "LEFT", r: "RIGHT" } as const;
  const spotColor = theme === "dark" ? "#EDEDED" : "#171717";
  const cardSurfaceStyle = {
    "--spotlight-card-surface": "var(--card)",
    "--spotlight-card-border": "var(--border)",
    "--spotlight-card-shadow": "none",
  } as React.CSSProperties;

  return (
    <section id="controls" className="border-b border-border py-28 sm:py-36 lg:py-40">
      <div className="mx-auto max-w-[1360px] px-6 sm:px-8">
        <div className="mb-16 border-b border-border pb-10 sm:mb-20">
          <h2 className="max-w-[20ch] text-[32px] font-medium leading-[1.12] tracking-[-0.025em] text-foreground sm:text-[44px]">
            Modular hardware controls ready for touch screens
          </h2>
        </div>

        {/* Open, generously spaced asymmetric layout with React Bits SpotlightCard + ClickSpark */}
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-10">
          {/* Block 1: Analog Stick + D-Pad (7 cols) */}
          <SpotlightCard
            theme={theme}
            spotlightColor={spotColor}
            intensity={0.07}
            borderGlow={0.42}
            spotlightSize={320}
            grain={0}
            style={cardSurfaceStyle}
            className="flex flex-col justify-between gap-8 !rounded-[16px] !p-8 sm:!p-10 lg:col-span-7"
          >
            <div className="flex items-center justify-between gap-4">
              <h3 className="text-xl font-medium tracking-[-0.015em] text-foreground">
                Analog gimbal and 8-way directional pad
              </h3>
              <div className="hidden items-center gap-2 sm:flex">
                <Keycap active={stickPos !== "0.00, 0.00"}>{stickPos}</Keycap>
                <Keycap active={dpadDir !== "—"}>{dpadDir}</Keycap>
              </div>
            </div>

            <ClickSpark
              sparkColor="#D63F26"
              sparkSize={10}
              sparkRadius={22}
              sparkCount={8}
              sparkWidth={1.5}
              duration={320}
              glow={0}
              className="!h-auto"
            >
              <div className="flex min-h-[296px] flex-wrap items-center justify-around gap-10 rounded-[12px] border border-border bg-deep px-8 py-12 sm:min-h-[332px] sm:py-14">
                <AnalogStick
                  side="L"
                  wellSize={176}
                  capSize={74}
                  deadzone={8}
                  onChange={(nx, ny) => setStickPos(`${nx.toFixed(2)}, ${ny.toFixed(2)}`)}
                />
                <Dpad
                  size={176}
                  diagonals
                  onDirectionChange={(dirs) =>
                    setDpadDir(dirs.length ? dirs.map((d) => dpadNames[d]).join("+") : "—")
                  }
                />
              </div>
            </ClickSpark>
          </SpotlightCard>

          {/* Block 2: Machined Face Cluster (5 cols) */}
          <SpotlightCard
            theme={theme}
            spotlightColor={spotColor}
            intensity={0.07}
            borderGlow={0.42}
            spotlightSize={300}
            grain={0}
            style={cardSurfaceStyle}
            className="flex flex-col justify-between gap-8 !rounded-[16px] !p-8 sm:!p-10 lg:col-span-5"
          >
            <div className="flex items-center justify-between gap-4">
              <h3 className="text-xl font-medium tracking-[-0.015em] text-foreground">
                Machined face button clusters
              </h3>
              <Keycap active={faceLabel !== "—"}>{faceLabel}</Keycap>
            </div>

            <ClickSpark
              sparkColor="#D63F26"
              sparkSize={10}
              sparkRadius={22}
              sparkCount={8}
              sparkWidth={1.5}
              duration={320}
              glow={0}
              ring
              className="!h-auto"
            >
              <div className="flex min-h-[296px] items-center justify-center rounded-[12px] border border-border bg-deep px-8 py-12 sm:min-h-[332px] sm:py-14">
                <FaceCluster
                  layout="marks"
                  tinted
                  btnSize={66}
                  spread={196}
                  onButtonToggle={(lbl, down) => setFaceLabel(down ? lbl : "—")}
                />
              </div>
            </ClickSpark>
          </SpotlightCard>

          {/* Block 3: Progressive Triggers + Bumpers (5 cols) */}
          <SpotlightCard
            theme={theme}
            spotlightColor={spotColor}
            intensity={0.07}
            borderGlow={0.42}
            spotlightSize={300}
            grain={0}
            style={cardSurfaceStyle}
            className="flex flex-col justify-between gap-8 !rounded-[16px] !p-8 sm:!p-10 lg:col-span-5"
          >
            <div className="flex items-center justify-between gap-4">
              <h3 className="text-xl font-medium tracking-[-0.015em] text-foreground">
                Progressive analog triggers
              </h3>
              <Keycap active={triggerLabel !== "0%"}>{triggerLabel}</Keycap>
            </div>

            <ClickSpark
              sparkColor="#D63F26"
              sparkSize={10}
              sparkRadius={22}
              sparkCount={8}
              sparkWidth={1.5}
              duration={320}
              glow={0}
              className="!h-auto"
            >
              <div className="flex min-h-[280px] flex-col items-center justify-center gap-6 rounded-[12px] border border-border bg-deep px-8 py-12 sm:min-h-[304px] sm:py-14">
                <div className="flex items-center gap-5">
                  <AnalogTrigger
                    id="L2"
                    width={136}
                    height={66}
                    onPull={(v) => setTriggerLabel(`${Math.round(v * 100)}%`)}
                  />
                  <AnalogTrigger
                    id="R2"
                    width={136}
                    height={66}
                    onPull={(v) => setTriggerLabel(`${Math.round(v * 100)}%`)}
                  />
                </div>
                <div className="flex items-center gap-5">
                  <ShoulderBumper
                    id="L1"
                    contour="left"
                    width={136}
                    height={46}
                    onToggle={(id, down) => setTriggerLabel(down ? id : "0%")}
                  />
                  <ShoulderBumper
                    id="R1"
                    contour="right"
                    width={136}
                    height={46}
                    onToggle={(id, down) => setTriggerLabel(down ? id : "0%")}
                  />
                </div>
              </div>
            </ClickSpark>
          </SpotlightCard>

          {/* Block 4: Capacitive Touchpad (7 cols) */}
          <SpotlightCard
            theme={theme}
            spotlightColor={spotColor}
            intensity={0.07}
            borderGlow={0.42}
            spotlightSize={320}
            grain={0}
            style={cardSurfaceStyle}
            className="flex flex-col justify-between gap-8 !rounded-[16px] !p-8 sm:!p-10 lg:col-span-7"
          >
            <div className="flex items-center justify-between gap-4">
              <h3 className="text-xl font-medium tracking-[-0.015em] text-foreground">
                Capacitive swipe and click touchpad
              </h3>
              <Keycap active={touchLabel !== "—"}>{touchLabel}</Keycap>
            </div>

            <ClickSpark
              sparkColor="#D63F26"
              sparkSize={10}
              sparkRadius={22}
              sparkCount={8}
              sparkWidth={1.5}
              duration={320}
              glow={0}
              ring
              className="!h-auto"
            >
              <div className="flex min-h-[280px] items-center justify-center rounded-[12px] border border-border bg-deep px-8 py-12 sm:min-h-[304px] sm:py-14">
                <Touchpad
                  width={360}
                  height={176}
                  onTouchEvent={(ev) => {
                    if (ev.type === "swipe" && ev.dir) setTouchLabel(`SWIPE ${ev.dir}`);
                    else if (ev.type === "press") setTouchLabel("PRESS");
                    else if (ev.type === "release") setTouchLabel("—");
                  }}
                />
              </div>
            </ClickSpark>
          </SpotlightCard>
        </div>
      </div>
    </section>
  );
}
