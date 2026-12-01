"use client";

import * as React from "react";
import { ControllerSilhouette } from "@/components/controller";
import { Keycap } from "@/components/ui/keycap";
import { MaterialIcon } from "@/components/ui/material-icon";
import { TechLogoTile, type TechLogoId } from "@/components/ui/tech-logo";
import type { ControlButtonId } from "@/lib/controller-types";
import { cn } from "@/lib/utils";

interface ArchitectureModelProps {
  measuredHz: number;
  activeInput: string;
  leftAxis: string;
  pressedButtons?: Set<ControlButtonId>;
}

const MOBILE_PLATFORMS: TechLogoId[] = ["safari", "chrome", "apple", "android"];
const RELAY_CORE: TechLogoId[] = ["nodejs", "socketio"];
const RELAY_PROTOCOL: TechLogoId[] = ["express", "websocket", "openssl"];
const HOST_TARGETS: TechLogoId[] = ["windows", "linux", "nextjs", "react", "typescript", "tailwindcss"];

function SignalBus({
  tag,
  active,
  orientation = "horizontal",
}: {
  tag: string;
  active: boolean;
  orientation?: "horizontal" | "vertical";
}) {
  if (orientation === "vertical") {
    return (
      <div className="flex flex-col items-center justify-center py-3" aria-hidden="true">
        <svg width="88" height="48" viewBox="0 0 88 48" fill="none">
          <line x1="34" y1="0" x2="34" y2="48" stroke="var(--hairline-strong)" strokeWidth="1.25" />
          <line
            x1="54"
            y1="0"
            x2="54"
            y2="48"
            stroke="var(--hairline-strong)"
            strokeWidth="1.25"
            strokeDasharray="3 3"
          />
          <circle
            cx="34"
            cy="24"
            r="3.2"
            fill="#D63F26"
            className={cn("arch-pulse-v-down", active && "arch-pulse-fast")}
          />
          <circle
            cx="54"
            cy="24"
            r="2.4"
            fill="var(--muted-foreground)"
            className="arch-pulse-v-up"
          />
        </svg>
        <Keycap size="sm" active={active} className="-mt-8 bg-card">
          {tag}
        </Keycap>
      </div>
    );
  }

  return (
    <div className="hidden flex-col items-center justify-center gap-3 lg:flex" aria-hidden="true">
      <svg width="84" height="64" viewBox="0 0 84 64" fill="none" className="w-full overflow-visible">
        <line x1="0" y1="18" x2="84" y2="18" stroke="var(--hairline-strong)" strokeWidth="1.35" />
        <line
          x1="0"
          y1="46"
          x2="84"
          y2="46"
          stroke="var(--hairline-strong)"
          strokeWidth="1.35"
          strokeDasharray="4 4"
        />
        <circle
          cx="0"
          cy="18"
          r="3.5"
          fill="#D63F26"
          className={cn("arch-pulse-right", active && "arch-pulse-fast")}
        />
        <circle
          cx="84"
          cy="46"
          r="2.6"
          fill="var(--muted-foreground)"
          className="arch-pulse-left"
        />
      </svg>
      <Keycap size="sm" active={active}>
        {tag}
      </Keycap>
    </div>
  );
}

/** Visual hardware deck model representing P1–P4 mobile phone controllers */
function PhoneArrayModel({ active }: { active: boolean }) {
  return (
    <div className="flex h-full flex-col justify-between gap-7 rounded-[14px] border border-border bg-card p-6 sm:p-7">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          {(["P1", "P2", "P3", "P4"] as const).map((slot, idx) => (
            <Keycap key={slot} size="sm" active={idx === 0 || (idx === 1 && active)}>
              {slot}
            </Keycap>
          ))}
        </div>
        <MaterialIcon name="wifi" size={18} className="text-muted-foreground" />
      </div>

      {/* Enlarged layered physical smartphone controller visual model */}
      <div className="relative mx-auto flex w-full max-w-[292px] flex-col items-center py-2">
        <div
          aria-hidden="true"
          className="h-3 w-[78%] rounded-t-[8px] border border-b-0 border-border bg-well/60"
        />
        <div
          aria-hidden="true"
          className="h-3 w-[89%] rounded-t-[10px] border border-b-0 border-border bg-well"
        />

        <div className="relative flex aspect-[1.92/1] w-full items-center justify-between rounded-[20px] border border-hairline-strong bg-deep p-3">
          <span
            aria-hidden="true"
            className="h-8 w-1.5 shrink-0 rounded-full bg-foreground/25"
          />

          <div className="ml-2.5 flex h-full flex-1 items-center justify-between rounded-[14px] border border-border bg-card px-4 py-3">
            <div className="flex items-center gap-3">
              <svg width="42" height="42" viewBox="0 0 34 34" fill="none" aria-hidden="true">
                <rect x="12" y="3" width="10" height="28" rx="2.5" fill="var(--well)" stroke="var(--hairline-strong)" strokeWidth="1" />
                <rect x="3" y="12" width="28" height="10" rx="2.5" fill="var(--well)" stroke="var(--hairline-strong)" strokeWidth="1" />
                <circle cx="17" cy="17" r="2.2" fill="var(--muted-foreground)" fillOpacity="0.45" />
              </svg>
              <span
                aria-hidden="true"
                className="flex size-9 items-center justify-center rounded-full border border-hairline-strong bg-well"
              >
                <span className="size-4.5 rounded-full border border-hairline-strong bg-card" />
              </span>
            </div>

            <svg width="46" height="46" viewBox="0 0 38 38" fill="none" aria-hidden="true">
              <circle cx="19" cy="7.5" r="4.6" fill="var(--well)" stroke="var(--hairline-strong)" strokeWidth="1" />
              <circle cx="7.5" cy="19" r="4.6" fill="var(--well)" stroke="var(--hairline-strong)" strokeWidth="1" />
              <circle cx="30.5" cy="19" r="4.6" fill="#D63F26" />
              <circle cx="19" cy="30.5" r="4.6" fill="var(--well)" stroke="var(--hairline-strong)" strokeWidth="1" />
            </svg>
          </div>
        </div>
      </div>

      {/* Real downloaded mobile OS and browser marks */}
      <div className="grid grid-cols-4 gap-2.5">
        {MOBILE_PLATFORMS.map((id) => (
          <TechLogoTile key={id} id={id} size="md" className="w-full" />
        ))}
      </div>
    </div>
  );
}

/** Visual hardware relay rack model showing downloaded server & transport logos */
function RelayHubModel({
  measuredHz,
  activeInput,
}: {
  measuredHz: number;
  activeInput: string;
}) {
  const isLive = measuredHz > 0;

  return (
    <div className="flex h-full flex-col justify-between gap-7 rounded-[14px] border border-hairline-strong bg-card p-6 sm:p-7">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-1.5" aria-hidden="true">
          {Array.from({ length: 6 }).map((_, i) => (
            <span key={i} className="h-3.5 w-1.5 rounded-full border border-border bg-well" />
          ))}
        </div>
        <div className="flex items-center gap-2">
          <Keycap size="sm" active={isLive}>
            {measuredHz} Hz
          </Keycap>
          <Keycap size="sm">{activeInput}</Keycap>
        </div>
      </div>

      {/* Enlarged recessed modular circuit bay with official tech stack logos */}
      <div className="rounded-[12px] border border-border bg-well p-4 sm:p-5">
        <div className="grid grid-cols-2 gap-3">
          {RELAY_CORE.map((id) => (
            <TechLogoTile key={id} id={id} size="lg" showName className="w-full justify-center" />
          ))}
        </div>

        <div className="my-4 flex items-center gap-2.5" aria-hidden="true">
          <span className="h-px flex-1 bg-hairline-strong" />
          <span className="size-2 rounded-full bg-primary" />
          <span className="h-px flex-1 bg-hairline-strong" />
        </div>

        <div className="grid grid-cols-3 gap-2.5">
          {RELAY_PROTOCOL.map((id) => (
            <TechLogoTile key={id} id={id} size="md" className="w-full" />
          ))}
        </div>
      </div>

      <div className="flex items-center justify-between gap-2">
        <Keycap size="sm">/c/:room</Keycap>
        <Keycap size="sm">HTTPS</Keycap>
        <Keycap size="sm">5s grace</Keycap>
      </div>
    </div>
  );
}

/** Visual desktop monitor model mirroring live controller inputs + host stack logos */
function HostWorkstationModel({
  leftAxis,
  pressedButtons,
}: {
  leftAxis: string;
  pressedButtons?: Set<ControlButtonId>;
}) {
  const simMap = React.useMemo(() => {
    const map: Record<string, boolean> = {};
    if (pressedButtons) {
      pressedButtons.forEach((btn) => {
        map[btn] = true;
      });
    }
    return map;
  }, [pressedButtons]);

  return (
    <div className="flex h-full flex-col justify-between gap-7 rounded-[14px] border border-border bg-card p-6 sm:p-7">
      <div className="flex items-center justify-between gap-2">
        <Keycap size="sm">HOST</Keycap>
        <span className="font-mono text-xs text-muted-foreground tabular">{leftAxis}</span>
      </div>

      {/* Enlarged physical desktop monitor silhouette with live ControllerSilhouette viewport */}
      <div className="mx-auto flex w-full max-w-[300px] flex-col items-center py-2">
        <div className="flex w-full flex-col items-center justify-center rounded-[14px] border border-hairline-strong bg-deep p-4">
          <div className="flex w-full items-center justify-center rounded-[10px] border border-border bg-card px-4 py-5">
            <ControllerSilhouette buttons={simMap} width={196} />
          </div>
        </div>
        <div aria-hidden="true" className="h-4 w-9 border-x border-hairline-strong bg-well" />
        <div aria-hidden="true" className="h-2 w-28 rounded-full border border-hairline-strong bg-well" />
      </div>

      {/* Real downloaded host OS & web runtime stack marks */}
      <div className="grid grid-cols-6 gap-2">
        {HOST_TARGETS.map((id) => (
          <TechLogoTile key={id} id={id} size="md" className="w-full px-1" />
        ))}
      </div>
    </div>
  );
}

export function ArchitectureModel({
  measuredHz,
  activeInput,
  leftAxis,
  pressedButtons,
}: ArchitectureModelProps) {
  const isActive = measuredHz > 0;

  return (
    <div
      role="region"
      aria-label="Visual hardware and tech stack routing model from mobile controllers through Node.js and Socket.IO relay to host displays"
      className="rounded-[16px] border border-border bg-deep p-6 sm:p-10 lg:p-12"
    >
      <div className="grid grid-cols-1 items-stretch lg:grid-cols-[1.04fr_84px_1.16fr_84px_1.04fr]">
        <PhoneArrayModel active={isActive} />

        <SignalBus tag="WS" active={isActive} orientation="horizontal" />
        <div className="lg:hidden">
          <SignalBus tag="WS" active={isActive} orientation="vertical" />
        </div>

        <RelayHubModel measuredHz={measuredHz} activeInput={activeInput} />

        <SignalBus tag="LAN" active={isActive} orientation="horizontal" />
        <div className="lg:hidden">
          <SignalBus tag="LAN" active={isActive} orientation="vertical" />
        </div>

        <HostWorkstationModel leftAxis={leftAxis} pressedButtons={pressedButtons} />
      </div>
    </div>
  );
}
