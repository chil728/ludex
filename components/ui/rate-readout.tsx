"use client";

import * as React from "react";
import { Button } from "@/components/ui/button";
import { Keycap } from "@/components/ui/keycap";
import { cn } from "@/lib/utils";

export interface RateReadoutProps {
  showMeter?: boolean;
  ledCount?: number;
  showAxis?: boolean;
  showCount?: boolean;
  width?: number;
  radius?: number;
  interactiveTap?: boolean;
  externalHz?: number;
  externalEvent?: string;
  externalAxis?: string;
  externalCount?: number;
  className?: string;
}

export function RateReadout({
  showMeter = true,
  ledCount = 12,
  showAxis = true,
  showCount = true,
  width = 296,
  radius = 12,
  interactiveTap = true,
  externalHz,
  externalEvent,
  externalAxis,
  externalCount,
  className,
}: RateReadoutProps) {
  const [stamps, setStamps] = React.useState<number[]>([]);
  const [count, setCount] = React.useState(0);
  const [eventLabel, setEventLabel] = React.useState("Idle");

  React.useEffect(() => {
    if (externalHz !== undefined) return;
    const timer = window.setInterval(() => {
      const cutoff = performance.now() - 1000;
      setStamps((prev) => {
        const next = prev.filter((t) => t >= cutoff);
        if (next.length === 0) setEventLabel("Idle");
        return next;
      });
    }, 120);
    return () => window.clearInterval(timer);
  }, [externalHz]);

  const hz = externalHz ?? stamps.length;
  const activeEvent = externalEvent ?? eventLabel;
  const totalCount = externalCount ?? count;
  const litSegments = Math.min(ledCount, hz);

  const handleTap = () => {
    const now = performance.now();
    setStamps((prev) => [...prev.filter((t) => t >= now - 1000), now]);
    setCount((c) => c + 1);
    setEventLabel("BTN S");
    if (typeof navigator !== "undefined" && "vibrate" in navigator) {
      try {
        navigator.vibrate(8);
      } catch {}
    }
  };

  return (
    <div className={cn("flex flex-col items-center gap-4", className)}>
      <div
        style={{ width: `min(${width}px, 100%)`, borderRadius: `${radius}px` }}
        className="flex flex-col gap-4 border border-border bg-card p-5"
      >
        <div className="flex items-center justify-between gap-2">
          <span className="text-sm font-medium text-foreground">Input rate</span>
          <Keycap active={activeEvent !== "Idle"}>{activeEvent}</Keycap>
        </div>

        <div className="font-mono text-[32px] font-medium leading-none text-foreground tabular">
          <span>{hz}</span>{" "}
          <span className="text-sm font-normal text-muted-foreground">Hz</span>
        </div>

        {showMeter && (
          <div
            style={{ gridTemplateColumns: `repeat(${ledCount}, minmax(0, 1fr))` }}
            className="grid h-2 gap-1"
            aria-label={`Rate meter at ${hz} Hz`}
          >
            {Array.from({ length: ledCount }, (_, idx) => (
              <span
                key={idx}
                className={cn(
                  "rounded-[2px] border transition-[background-color,border-color] duration-100",
                  idx < litSegments
                    ? "border-primary bg-primary"
                    : "border-border bg-well"
                )}
              />
            ))}
          </div>
        )}

        {(showAxis || showCount) && (
          <div>
            {showAxis && (
              <div className="flex h-9 items-center justify-between border-t border-border text-[13px]">
                <span className="text-muted-foreground">Axis L</span>
                <span className="font-mono text-foreground tabular">
                  {externalAxis ?? "0.00, 0.00"}
                </span>
              </div>
            )}
            {showCount && (
              <div className="flex h-9 items-center justify-between border-t border-border text-[13px]">
                <span className="text-muted-foreground">Events</span>
                <span className="font-mono text-foreground tabular">{totalCount}</span>
              </div>
            )}
          </div>
        )}
      </div>

      {interactiveTap && (
        <Button type="button" variant="outline" size="sm" onPointerDown={handleTap}>
          Tap input
        </Button>
      )}
    </div>
  );
}
