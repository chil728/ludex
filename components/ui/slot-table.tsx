"use client";

import * as React from "react";
import { motion } from "motion/react";
import { Button } from "@/components/ui/button";
import { Keycap } from "@/components/ui/keycap";
import { cn } from "@/lib/utils";

export interface SlotTableProps {
  total?: number;
  connected?: number;
  showProfile?: boolean;
  showPulse?: boolean;
  compact?: boolean;
  radius?: number;
  className?: string;
}

const PROFILES = ["gamepad", "arcade", "motion", "gamepad"] as const;

export function SlotTable({
  total = 4,
  connected = 2,
  showProfile = true,
  showPulse = true,
  compact = false,
  radius = 12,
  className,
}: SlotTableProps) {
  const [kickTick, setKickTick] = React.useState<Record<number, number>>({});
  const connCount = Math.min(total, connected);

  const handlePulse = (idx: number) => {
    setKickTick((prev) => ({ ...prev, [idx]: (prev[idx] ?? 0) + 1 }));
    if (typeof navigator !== "undefined" && "vibrate" in navigator) {
      try {
        navigator.vibrate([16, 22, 20]);
      } catch {}
    }
  };

  return (
    <div
      style={{ borderRadius: `${radius}px` }}
      className={cn(
        "w-full max-w-[520px] border border-border bg-card px-4 py-3",
        className
      )}
    >
      <table className="w-full border-collapse">
        <thead>
          <tr className="border-b border-border text-left text-xs font-medium text-text-tertiary">
            <th className="h-8 px-2 font-medium">Slot</th>
            {showProfile && <th className="h-8 px-2 font-medium">Profile</th>}
            <th className="h-8 px-2 font-medium">Status</th>
            {showPulse && <th className="h-8 px-2 text-right font-medium">Feedback</th>}
          </tr>
        </thead>
        <tbody>
          {Array.from({ length: total }, (_, i) => {
            const live = i < connCount;
            const tick = kickTick[i] ?? 0;
            return (
              <motion.tr
                key={`${i}-${tick}`}
                animate={tick > 0 ? { x: [0, -3, 3, -2, 0] } : { x: 0 }}
                transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                className="border-b border-border last:border-b-0"
              >
                <td className={cn(compact ? "h-9" : "h-11", "px-2")}>
                  <Keycap size={compact ? "sm" : "md"} active={live}>P{i + 1}</Keycap>
                </td>
                {showProfile && (
                  <td
                    className={cn(
                      compact ? "h-9" : "h-11",
                      "px-2 font-mono text-[13px]",
                      live ? "text-muted-foreground" : "text-text-tertiary"
                    )}
                  >
                    {live ? PROFILES[i] : "—"}
                  </td>
                )}
                <td
                  className={cn(
                    compact ? "h-9" : "h-11",
                    "px-2 text-[13px]",
                    live ? "text-foreground" : "text-text-tertiary"
                  )}
                >
                  {live ? "Connected" : "Standby"}
                </td>
                {showPulse && (
                  <td className={cn(compact ? "h-9" : "h-11", "px-2 text-right")}>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={!live}
                      onClick={() => handlePulse(i)}
                    >
                      Pulse
                    </Button>
                  </td>
                )}
              </motion.tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
